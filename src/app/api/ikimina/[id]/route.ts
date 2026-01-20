import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch single IKIMINA by ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // PACE users can access any IKIMINA, IKIMINA users can only access their own
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            members: true,
            contributions: true,
          },
        },
      },
    })

    if (!ikimina) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    return NextResponse.json(ikimina)
  } catch (error) {
    console.error("Error fetching IKIMINA:", error)
    return NextResponse.json({ error: "Failed to fetch IKIMINA" }, { status: 500 })
  }
}

// PUT - Update IKIMINA
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { name, location } = await request.json()
    const { id } = await params

    const updatedIkimina = await prisma.iKIMINA.update({
      where: { id },
      data: {
        name,
        location,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "UPDATE_IKIMINA",
        entityType: "IKIMINA",
        entityId: id,
        newValue: JSON.stringify({ name, location }),
      },
    })

    return NextResponse.json({ ikimina: updatedIkimina })
  } catch (error) {
    console.error("Error updating IKIMINA:", error)
    return NextResponse.json({ error: "Failed to update IKIMINA" }, { status: 500 })
  }
}

// PATCH - Update IKIMINA settings or status
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    // IKIMINA users can only update their own IKIMINA settings
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // PACE users can update any IKIMINA (including status)
    // IKIMINA users can only update settings (not status)
    const allowedFields = session.user.scope === "PACE" 
      ? body // PACE can update everything
      : {
          // IKIMINA users can only update these settings
          contributionAmount: body.contributionAmount,
          shareAmountPerContribution: body.shareAmountPerContribution,
          cycleFrequency: body.cycleFrequency,
          payoutAmount: body.payoutAmount,
          gracePeriodDays: body.gracePeriodDays,
          lateFeeBeforePayout: body.lateFeeBeforePayout,
          lateFeeAfterPayout: body.lateFeeAfterPayout,
          payoutRules: body.payoutRules,
          penaltyRules: body.penaltyRules,
          absenceFee: body.absenceFee,
          penaltyGraceDays: body.penaltyGraceDays,
          doublePurchaseRules: body.doublePurchaseRules,
          doublePurchaseEnabled: body.doublePurchaseEnabled,
          maxSharesPerMember: body.maxSharesPerMember,
          doublePurchaseRates: body.doublePurchaseRates,
          loanRules: body.loanRules,
          maxLoanAmount: body.maxLoanAmount,
          loanInterestRate: body.loanInterestRate,
          cycleDate: body.cycleDate ? new Date(body.cycleDate) : undefined,
        }

    // Remove undefined values
    const updateData = Object.fromEntries(
      Object.entries(allowedFields).filter(([_, value]) => value !== undefined)
    )

    const updatedIkimina = await prisma.iKIMINA.update({
      where: { id },
      data: updateData,
    })

    // If cycleDate is being set, create a cycle if none exists
    if (body.cycleDate) {
      const cycleStartDate = new Date(body.cycleDate)
      
      // Get IKIMINA to check cycle frequency
      const ikimina = await prisma.iKIMINA.findUnique({
        where: { id },
        select: { cycleFrequency: true }
      })
      
      // Get the last cycle number
      const lastCycle = await prisma.cycle.findFirst({
        where: { ikiminaId: id },
        orderBy: { cycleNumber: "desc" },
      })

      const nextCycleNumber = (lastCycle?.cycleNumber || 0) + 1

      // End date is always 365 days from start date (ordinary year rule)
      const endDate = new Date(cycleStartDate)
      endDate.setDate(endDate.getDate() + 364) // +364 to make it 365 days inclusive

      const today = new Date()

      // Create cycle and weeks in a transaction
      await prisma.$transaction(async (tx) => {
        // Mark all existing cycles as inactive
        await tx.cycle.updateMany({
          where: { ikiminaId: id, isActive: true },
          data: { isActive: false },
        })

        // Create new active cycle
        const newCycle = await tx.cycle.create({
          data: {
            ikiminaId: id,
            cycleNumber: nextCycleNumber,
            startDate: cycleStartDate,
            endDate: endDate,
            isActive: true,
            isCompleted: false,
            isLocked: false,
          },
        })

        // Generate weeks if frequency is WEEKLY
        if (ikimina?.cycleFrequency === "WEEKLY") {
          const weeks = []
          let currentWeekStart = new Date(cycleStartDate)
          
          for (let weekNum = 1; weekNum <= 52; weekNum++) {
            // Find the next Tuesday for week end (or current day if it's Tuesday)
            let weekEnd = new Date(currentWeekStart)
            const dayOfWeek = weekEnd.getDay()
            const daysUntilNextMonday = dayOfWeek === 1 ? 0 : (8 - dayOfWeek) % 7
            weekEnd.setDate(weekEnd.getDate() + daysUntilNextMonday)
            
            // Don't exceed cycle end date
            if (weekEnd > endDate) {
              weekEnd = new Date(endDate)
            }
            
            // Check if this week is current
            const isCurrent = today >= currentWeekStart && today <= weekEnd
            
            weeks.push({
              cycleId: newCycle.id,
              weekNumber: weekNum,
              startDate: new Date(currentWeekStart),
              endDate: new Date(weekEnd),
              isCurrent: isCurrent,
            })
            
            // Stop if we've reached the end date
            if (weekEnd >= endDate) break
            
            // Next week starts on Tuesday
            currentWeekStart = new Date(weekEnd)
            currentWeekStart.setDate(currentWeekStart.getDate() + 1)
          }
          
          // Create all weeks
          await tx.week.createMany({
            data: weeks,
          })
        }
      })
    }

    // Create audit log
    const action = body.isActive !== undefined 
      ? (body.isActive ? "ACTIVATE_IKIMINA" : "SUSPEND_IKIMINA")
      : "UPDATE_IKIMINA_SETTINGS"

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action,
        entityType: "IKIMINA",
        entityId: id,
        newValue: JSON.stringify(updateData),
      },
    })

    return NextResponse.json({ ikimina: updatedIkimina })
  } catch (error) {
    console.error("Error updating IKIMINA:", error)
    return NextResponse.json({ error: "Failed to update IKIMINA" }, { status: 500 })
  }
}
