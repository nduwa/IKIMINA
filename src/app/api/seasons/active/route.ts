import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/seasons/active - Get active season for IKIMINA
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Determine which IKIMINA's active season to fetch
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

    const activeSeason = await prisma.season.findFirst({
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

    if (!activeSeason) {
      return NextResponse.json(
        { error: "No active season found" },
        { status: 404 }
      )
    }

    return NextResponse.json(activeSeason)
  } catch (error) {
    console.error("Error fetching active season:", error)
    return NextResponse.json(
      { error: "Failed to fetch active season" },
      { status: 500 }
    )
  }
}
