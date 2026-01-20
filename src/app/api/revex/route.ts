import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch all revex entries for an IKIMINA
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

    const entries = await prisma.revexEntry.findMany({
      where: { ikiminaId },
      orderBy: { date: "desc" },
    })

    return NextResponse.json(entries)
  } catch (error) {
    console.error("Error fetching revex entries:", error)
    return NextResponse.json({ error: "Failed to fetch revex entries" }, { status: 500 })
  }
}

// POST - Create a new revex entry
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { type, amount, category, description, date, ikiminaId } = await request.json()

    if (!ikiminaId || !type || amount === undefined || !category || !date) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // IKIMINA users can only create for their own IKIMINA
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const entry = await prisma.revexEntry.create({
      data: {
        type,
        amount,
        category,
        description,
        date: new Date(date),
        createdBy: session.user.id,
        ikiminaId,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: `CREATE_REVEX_${type}`,
        entityType: "RevexEntry",
        entityId: entry.id,
        newValue: JSON.stringify({ type, amount, category, description, date }),
      },
    })

    return NextResponse.json(entry)
  } catch (error) {
    console.error("Error creating revex entry:", error)
    return NextResponse.json({ error: "Failed to create revex entry" }, { status: 500 })
  }
}
