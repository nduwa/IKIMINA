import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import jwt from "jsonwebtoken"
import { getWeekNumberInCycle, calculateMonthsBetweenDates } from "@/lib/week-utils"

const JWT_SECRET = process.env.JWT_SECRET || "member-portal-secret-key"

// Verify member token
function verifyMemberToken(request: Request) {
  const authHeader = request.headers.get("Authorization")
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }

  const token = authHeader.split(" ")[1]
  try {
    return jwt.verify(token, JWT_SECRET) as { memberId: string; ikiminaId: string }
  } catch {
    return null
  }
}

// GET /api/member-portal/penalties - Get member's penalty summary
export async function GET(request: Request) {
  try {
    const payload = verifyMemberToken(request)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const memberId = searchParams.get("memberId")

    if (memberId !== payload.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Get member's penalties with details
    const penalties = await prisma.penalty.findMany({
      where: { 
        memberId,
        ikiminaId: payload.ikiminaId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Separate paid and unpaid penalties
    const paidPenalties = penalties.filter(p => p.isPaid)
    const unpaidPenalties = penalties.filter(p => !p.isPaid)

    const paidAmount = paidPenalties.reduce((sum, p) => sum + p.amount, 0)
    const unpaidAmount = unpaidPenalties.reduce((sum, p) => sum + p.amount, 0)
    const total = paidAmount + unpaidAmount

    // Get IKIMINA settings for penalty calculation
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: payload.ikiminaId },
      select: {
        lateFeeBeforePayout: true,
        lateFeeAfterPayout: true,
        absenceFee: true,
        penaltyGraceDays: true,
        cycleFrequency: true,
      },
    })

    // Get active cycle to determine what week we're in
    const activeCycle = await prisma.cycle.findFirst({
      where: {
        ikiminaId: payload.ikiminaId,
        isActive: true,
      },
      select: {
        id: true,
        startDate: true,
        totalWeeks: true,
        totalMonths: true,
      },
    })

    // Calculate expected penalties based on current week/month and settings
    let expectedUnpaidPenalties = 0
    let weeksOrMonthsElapsed = 0
    let shareCount = 0
    let penaltyRate = 0
    let expectedPenaltyCount = 0 // Count of missed periods with penalties
    let paidOutSharesCount = 0
    let notPaidOutSharesCount = 0
    const penaltyBreakdown: Array<{ period: number; periodsLate: number; penaltyPerShare: number; totalPenalty: number; shares: number }> = []
    
    if (activeCycle && ikimina) {
      const now = new Date()
      
      if (ikimina.cycleFrequency === 'WEEKLY') {
        weeksOrMonthsElapsed = getWeekNumberInCycle(now, activeCycle.startDate)
      } else {
        weeksOrMonthsElapsed = calculateMonthsBetweenDates(activeCycle.startDate, now)
      }

      // Get member's shares to check for missed contributions and payout status
      const memberShares = await prisma.share.findMany({
        where: { memberId },
        include: {
          contributions: {
            where: {
              cycleId: activeCycle.id,
            },
          },
          payouts: {
            orderBy: { paidAt: "desc" },
          },
        },
      })

      shareCount = memberShares.length
      
      // Count shares by payout status for proper penalty calculation
      const paidOutShares = memberShares.filter(share => 
        (share.payouts && share.payouts.length > 0) || (share.isPaidOut && share.paidOutAt)
      )
      const notPaidOutShares = memberShares.filter(share => 
        !(share.payouts && share.payouts.length > 0) && !(share.isPaidOut && share.paidOutAt)
      )
      
      paidOutSharesCount = paidOutShares.length
      notPaidOutSharesCount = notPaidOutShares.length
      
      // Default penalty rate (shown in UI, blended rate)
      penaltyRate = ikimina.lateFeeBeforePayout || 0

      // Calculate expected penalties using cumulative formula
      // For each missing week i: penalty += (currentWeek - i) × lateFee × shares
      // Apply different rates for paid out vs not paid out shares
      if ((ikimina.lateFeeBeforePayout || ikimina.lateFeeAfterPayout) && weeksOrMonthsElapsed > 0) {
        // Get which weeks have contributions
        const contributedWeeks = new Set<number>()
        memberShares.forEach(share => {
          share.contributions.forEach(contrib => {
            // Get week number from contribution
            if (contrib.weekId) {
              // We need to fetch the week to get week number
              // For now, we'll use a simpler approach
            }
          })
        })
        
        // For weekly cycles, calculate cumulative penalties
        if (ikimina.cycleFrequency === 'WEEKLY') {
          // Get all contributions with week numbers
          const contribsWithWeeks = await prisma.contribution.findMany({
            where: {
              shareId: { in: memberShares.map(s => s.id) },
              cycleId: activeCycle.id,
              weekId: { not: null }
            },
            include: {
              week: {
                select: { weekNumber: true }
              }
            }
          })
          
          const contributedWeeks = new Set(
            contribsWithWeeks.map(c => c.week?.weekNumber).filter((w): w is number => w !== null)
          )
          
          // Calculate cumulative penalty for each missing week (exclude current week)
          // Loop through weeks 1 to (currentWeek - 1)
          for (let i = 1; i < weeksOrMonthsElapsed; i++) {
            if (!contributedWeeks.has(i)) {
              const weeksLate = weeksOrMonthsElapsed - i
              
              // Calculate penalty for shares NOT paid out (use lateFeeBeforePayout)
              const lateFeeBeforePayout = ikimina.lateFeeBeforePayout || 0
              const penaltyPerShareBeforePayout = weeksLate * lateFeeBeforePayout
              const totalForNotPaidOut = penaltyPerShareBeforePayout * notPaidOutSharesCount
              
              // Calculate penalty for shares PAID OUT (use lateFeeAfterPayout)
              const lateFeeAfterPayout = ikimina.lateFeeAfterPayout || 0
              const penaltyPerShareAfterPayout = weeksLate * lateFeeAfterPayout
              const totalForPaidOut = penaltyPerShareAfterPayout * paidOutSharesCount
              
              const totalForPeriod = totalForNotPaidOut + totalForPaidOut
              
              // Add to breakdown (use weighted average for display)
              const avgPenaltyPerShare = shareCount > 0 
                ? (totalForNotPaidOut + totalForPaidOut) / shareCount 
                : 0
              
              penaltyBreakdown.push({
                period: i,
                periodsLate: weeksLate,
                penaltyPerShare: avgPenaltyPerShare,
                totalPenalty: totalForPeriod,
                shares: shareCount
              })
              
              // Add to expected penalties
              expectedUnpaidPenalties += totalForPeriod
              expectedPenaltyCount += shareCount // Count each missed week per share
            }
          }
        } else {
          // For monthly cycles, exclude current month from penalty calculation
          for (let i = 1; i < weeksOrMonthsElapsed; i++) {
            const monthsLate = weeksOrMonthsElapsed - i
            
            // Calculate penalty for shares NOT paid out (use lateFeeBeforePayout)
            const lateFeeBeforePayout = ikimina.lateFeeBeforePayout || 0
            const penaltyPerShareBeforePayout = monthsLate * lateFeeBeforePayout
            const totalForNotPaidOut = penaltyPerShareBeforePayout * notPaidOutSharesCount
            
            // Calculate penalty for shares PAID OUT (use lateFeeAfterPayout)
            const lateFeeAfterPayout = ikimina.lateFeeAfterPayout || 0
            const penaltyPerShareAfterPayout = monthsLate * lateFeeAfterPayout
            const totalForPaidOut = penaltyPerShareAfterPayout * paidOutSharesCount
            
            const totalForPeriod = totalForNotPaidOut + totalForPaidOut
            
            // Add to breakdown (use weighted average for display)
            const avgPenaltyPerShare = shareCount > 0 
              ? (totalForNotPaidOut + totalForPaidOut) / shareCount 
              : 0
            
            penaltyBreakdown.push({
              period: i,
              periodsLate: monthsLate,
              penaltyPerShare: avgPenaltyPerShare,
              totalPenalty: totalForPeriod,
              shares: shareCount
            })
            
            // Add to expected penalties
            expectedUnpaidPenalties += totalForPeriod
            expectedPenaltyCount += shareCount
          }
        }
      }
    }

    // Format detailed penalties
    const details = penalties.map(p => ({
      id: p.id,
      amount: p.amount,
      reason: p.reason,
      penaltyType: p.penaltyType,
      isPaid: p.isPaid,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      isAutoCalculated: p.isAutoCalculated,
      createdAt: p.createdAt.toISOString(),
    }))

    // Group by type
    const byType = penalties.reduce((acc, p) => {
      if (!acc[p.penaltyType]) {
        acc[p.penaltyType] = { count: 0, total: 0, paid: 0, unpaid: 0 }
      }
      acc[p.penaltyType].count++
      acc[p.penaltyType].total += p.amount
      if (p.isPaid) {
        acc[p.penaltyType].paid += p.amount
      } else {
        acc[p.penaltyType].unpaid += p.amount
      }
      return acc
    }, {} as Record<string, { count: number; total: number; paid: number; unpaid: number }>)

    return NextResponse.json({ 
      total, 
      paid: paidAmount, 
      unpaid: unpaidAmount,
      paidCount: paidPenalties.length,
      unpaidCount: unpaidPenalties.length,
      count: penalties.length,
      expectedUnpaidPenalties,
      expectedPenaltyCount, // Count of missed periods with penalties
      penaltyBreakdown, // Detailed breakdown of penalty calculation
      weeksOrMonthsElapsed,
      shareCount,
      penaltyRate,
      paidOutSharesCount,
      notPaidOutSharesCount,
      lateFeeBeforePayout: ikimina?.lateFeeBeforePayout || 0,
      lateFeeAfterPayout: ikimina?.lateFeeAfterPayout || 0,
      details,
      byType,
    })
  } catch (error) {
    console.error("Error fetching penalties:", error)
    return NextResponse.json(
      { error: "Failed to fetch penalties" },
      { status: 500 }
    )
  }
}
