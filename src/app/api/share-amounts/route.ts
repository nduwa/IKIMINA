import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch all share amounts for an IKIMINA
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const ikiminaId = searchParams.get("ikiminaId")

    if (!ikiminaId) {
      return NextResponse.json({ error: "ikiminaId is required" }, { status: 400 })
    }

    // IKIMINA users can only access their own data
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const shareAmounts = await prisma.shareAmount.findMany({
      where: { ikiminaId },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(shareAmounts)
  } catch (error) {
    console.error("Error fetching share amounts:", error)
    return NextResponse.json({ error: "Failed to fetch share amounts" }, { status: 500 })
  }
}

// POST - Create a new share amount
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { amount, description, ikiminaId, isDefault, isActive } = await request.json()

    if (!ikiminaId || amount === undefined) {
      return NextResponse.json({ error: "ikiminaId and amount are required" }, { status: 400 })
    }

    // IKIMINA users can only create for their own IKIMINA
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If setting as default, remove default flag from all other share amounts for this IKIMINA
    if (isDefault) {
      await prisma.shareAmount.updateMany({
        where: { ikiminaId, isDefault: true },
        data: { isDefault: false },
      })
    }

    const shareAmount = await prisma.shareAmount.create({
      data: {
        amount,
        description,
        ikiminaId,
        isDefault: isDefault || false,
        isActive: isActive !== undefined ? isActive : true,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CREATE_SHARE_AMOUNT",
        entityType: "ShareAmount",
        entityId: shareAmount.id,
        newValue: JSON.stringify({ amount, description, isDefault, isActive }),
      },
    })

    return NextResponse.json(shareAmount)
  } catch (error) {
    console.error("Error creating share amount:", error)
    return NextResponse.json({ error: "Failed to create share amount" }, { status: 500 })
  }
}
