import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getWeeksForCycle } from "@/lib/week-utils"

// GET /api/cycles - Get all cycles
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if requesting current cycle
    const { searchParams } = new URL(request.url)
    const currentOnly = searchParams.get('current') === 'true'
    const ikiminaIdParam = searchParams.get('ikiminaId')

    // Determine which IKIMINA's cycles to fetch
    let ikiminaId = ikiminaIdParam || null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId || null
    }

    if (currentOnly) {
      // Fetch current active cycle
      const today = new Date()
      const currentCycle = await prisma.cycle.findFirst({
        where: {
          ...(ikiminaId ? { ikiminaId } : {}),
          isActive: true,
        },
        orderBy: {
          cycleNumber: "desc",
        },
      })

      return NextResponse.json(currentCycle ? [currentCycle] : [])
    }

    const cycles = await prisma.cycle.findMany({
      where: ikiminaId ? { ikiminaId } : {},
      include: {
        _count: {
          select: {
            weeks: true,
            contributions: true,
            payouts: true,
          },
        },
      },
      orderBy: {
        cycleNumber: "desc",
      },
    })

    return NextResponse.json(cycles)
  } catch (error) {
    console.error("Error fetching cycles:", error)
    return NextResponse.json(
      { error: "Failed to fetch cycles" },
      { status: 500 }
    )
  }
}

// POST /api/cycles - Create a new cycle
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { ikiminaId, startDate, endDate, name, totalWeeks, totalMonths, isActive, frequency, weekStartDay, weekEndDay, monthStartDate, monthEndDate } = body

    // Validate required fields
    if (!ikiminaId || !startDate || !endDate) {
      return NextResponse.json(
        { error: "IKIMINA ID, Start Date, and End Date are required" },
        { status: 400 }
      )
    }

    // Check permission
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Verify IKIMINA exists
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: ikiminaId },
    })

    if (!ikimina) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    // Get the next cycle number
    const lastCycle = await prisma.cycle.findFirst({
      where: { ikiminaId },
      orderBy: { cycleNumber: "desc" },
    })

    const nextCycleNumber = (lastCycle?.cycleNumber || 0) + 1

    // Create cycle
    const cycle = await prisma.$transaction(async (tx) => {
      // If isActive is true, deactivate all other cycles first
      if (isActive) {
        await tx.cycle.updateMany({
          where: { ikiminaId, isActive: true },
          data: { isActive: false },
        })
      }

      const newCycle = await tx.cycle.create({
        data: {
          ikiminaId,
          cycleNumber: nextCycleNumber,
          name: name || null,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          totalWeeks: totalWeeks || null,
          totalMonths: totalMonths || null,
          isActive: isActive ?? true, // New cycles are active by default
          isCompleted: false,
          isLocked: false,
        },
        include: {
          _count: {
            select: {
              contributions: true,
              payouts: true,
            },
          },
        },
      })

      // Generate weeks for the cycle
      console.log('Generating weeks for cycle:', newCycle.id)
      const weeks = getWeeksForCycle(new Date(startDate), new Date(endDate))
      console.log(`Creating ${weeks.length} weeks for cycle`)
      
      // Create Week records in database
      const weekRecords = await Promise.all(
        weeks.map(week => 
          tx.week.create({
            data: {
              cycleId: newCycle.id,
              weekNumber: week.weekNumber,
              startDate: week.startDate,
              endDate: week.endDate,
              isCurrent: week.isCurrent,
            }
          })
        )
      )
      
      console.log(`Created ${weekRecords.length} week records`)

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "CREATE",
          entityType: "Cycle",
          entityId: newCycle.id,
          newValue: JSON.stringify({
            cycleNumber: nextCycleNumber,
            startDate,
            endDate,
            ikiminaId,
            frequency: frequency || 'WEEKLY',
            weekStartDay,
            weekEndDay,
            monthStartDate,
            monthEndDate,
            weeksGenerated: weekRecords.length,
          }),
        },
      })

      return newCycle
    })

    return NextResponse.json(cycle, { status: 201 })
  } catch (error) {
    console.error("Error creating cycle:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to create cycle"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
