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
        console.log('No active cycle found for current week query')
        return NextResponse.json({ week: null })
      }

      // Get all weeks for the active cycle
      const allWeeks = await prisma.week.findMany({
        where: {
          cycleId: activeCycle.id,
        },
        orderBy: {
          weekNumber: 'asc'
        }
      })

      console.log(`Found ${allWeeks.length} weeks in active cycle ${activeCycle.id}`)

      // Find the current week by checking if today falls within the date range
      const today = new Date()
      today.setHours(0, 0, 0, 0) // Normalize to start of day
      
      console.log(`Looking for current week. Today is: ${today.toISOString()}`)
      
      const currentWeek = allWeeks.find(week => {
        const startDate = new Date(week.startDate)
        const endDate = new Date(week.endDate)
        
        // Normalize dates to start of day for comparison
        startDate.setHours(0, 0, 0, 0)
        endDate.setHours(23, 59, 59, 999) // End of day
        
        const isCurrentWeek = today >= startDate && today <= endDate
        
        if (isCurrentWeek) {
          console.log(`Found current week ${week.weekNumber}: ${startDate.toISOString()} to ${endDate.toISOString()}`)
        }
        
        return isCurrentWeek
      })

      if (!currentWeek && allWeeks.length > 0) {
        console.log('No current week found. Week ranges:')
        allWeeks.forEach(w => {
          console.log(`  Week ${w.weekNumber}: ${new Date(w.startDate).toISOString()} to ${new Date(w.endDate).toISOString()}`)
        })
      }

      return NextResponse.json({ week: currentWeek || null })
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
