import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/weeks - Get weeks for a cycle
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const current = searchParams.get('current') === 'true'
    const cycleId = searchParams.get('cycleId')

    // Determine which IKIMINA's data to fetch
    let ikiminaId = null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId
    }

    if (current) {
      // Get the current active cycle
      const activeCycle = await prisma.cycle.findFirst({
        where: {
          ...(ikiminaId ? { ikiminaId } : {}),
          isActive: true,
        },
      })

      if (!activeCycle) {
        return NextResponse.json({ week: null })
      }

      // Get the current week
      const today = new Date()
      const currentWeek = await prisma.week.findFirst({
        where: {
          cycleId: activeCycle.id,
          startDate: { lte: today },
          endDate: { gte: today },
        },
      })

      return NextResponse.json({ week: currentWeek })
    }

    if (cycleId) {
      // Get all weeks for a specific cycle
      const weeks = await prisma.week.findMany({
        where: { cycleId },
        orderBy: { weekNumber: 'asc' },
      })

      return NextResponse.json({ weeks })
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  } catch (error) {
    console.error("Error fetching weeks:", error)
    return NextResponse.json(
      { error: "Failed to fetch weeks" },
      { status: 500 }
    )
  }
}
