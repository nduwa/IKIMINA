import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/cycles/active - Get active cycle for IKIMINA
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Determine which IKIMINA's active cycle to fetch
    let ikiminaId = null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId
    }

    if (!ikiminaId) {
      return NextResponse.json(
        { error: "IKIMINA ID is required" },
        { status: 400 }
      )
    }

    const activeCycle = await prisma.cycle.findFirst({
      where: {
        ikiminaId,
        isActive: true,
      },
      include: {
        _count: {
          select: {
            shares: true,
          },
        },
      },
    })

    if (!activeCycle) {
      return NextResponse.json(
        { error: "No active cycle found" },
        { status: 404 }
      )
    }

    return NextResponse.json(activeCycle)
  } catch (error) {
    console.error("Error fetching active cycle:", error)
    return NextResponse.json(
      { error: "Failed to fetch active cycle" },
      { status: 500 }
    )
  }
}
