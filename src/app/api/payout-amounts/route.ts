import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch all payout amounts for an IKIMINA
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

    const payoutAmounts = await prisma.payoutAmount.findMany({
      where: { ikiminaId },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(payoutAmounts)
  } catch (error) {
    console.error("Error fetching payout amounts:", error)
    return NextResponse.json({ error: "Failed to fetch payout amounts" }, { status: 500 })
  }
}

// POST - Create a new payout amount
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { amount, description, ikiminaId, isActive } = await request.json()

    if (!ikiminaId || amount === undefined) {
      return NextResponse.json({ error: "ikiminaId and amount are required" }, { status: 400 })
    }

    // IKIMINA users can only create for their own IKIMINA
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If setting as active, deactivate all other payout amounts for this IKIMINA
    if (isActive) {
      await prisma.payoutAmount.updateMany({
        where: { ikiminaId, isActive: true },
        data: { isActive: false },
      })
    }

    const payoutAmount = await prisma.payoutAmount.create({
      data: {
        amount,
        description,
        ikiminaId,
        isActive: isActive || false,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CREATE_PAYOUT_AMOUNT",
        entityType: "PayoutAmount",
        entityId: payoutAmount.id,
        newValue: JSON.stringify({ amount, description, isActive }),
      },
    })

    return NextResponse.json(payoutAmount)
  } catch (error) {
    console.error("Error creating payout amount:", error)
    return NextResponse.json({ error: "Failed to create payout amount" }, { status: 500 })
  }
}
