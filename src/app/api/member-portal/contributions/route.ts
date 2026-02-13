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

// GET /api/member-portal/contributions - Get member's contribution summary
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

    // Get member's shares
    const member = await prisma.member.findUnique({
      where: { id: memberId },
      include: {
        shares: {
          select: { 
            id: true,
            shareNumber: true,
          },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    const shareIds = member.shares.map((s) => s.id)

    // Get contributions for member's shares with week/cycle info
    const contributions = await prisma.contribution.findMany({
      where: {
        shareId: { in: shareIds },
      },
      include: {
        share: {
          select: {
            shareNumber: true,
          },
        },
        week: {
          select: {
            weekNumber: true,
          },
        },
        cycle: {
          select: {
            name: true,
            cycleNumber: true,
          },
        },
      },
      orderBy: {
        paidAt: 'desc',
      },
    })

    // Get IKIMINA settings for expected contribution amount
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: payload.ikiminaId },
      select: { 
        contributionAmount: true,
        cycleFrequency: true,
        lateFeeBeforePayout: true,
      },
    })

    const expectedPerContribution = ikimina?.contributionAmount || 0

    // Calculate current cycle's expected contributions
    const activeCycle = await prisma.cycle.findFirst({
      where: {
        ikiminaId: payload.ikiminaId,
        isActive: true,
      },
      include: {
        weeks: {
          orderBy: { weekNumber: 'asc' },
        },
      },
    })

    // Calculate totals
    const paid = contributions.reduce((sum, c) => sum + c.amount, 0)
    
    // Calculate expected total based on active cycle
    let expectedTotal = 0
    let weeksOrMonthsElapsed = 0
    if (activeCycle && ikimina?.cycleFrequency === 'WEEKLY') {
      const now = new Date()
      const currentWeekNumber = getWeekNumberInCycle(now, activeCycle.startDate)
      weeksOrMonthsElapsed = Math.min(currentWeekNumber, activeCycle.totalWeeks || 52)
      expectedTotal = member.shares.length * expectedPerContribution * weeksOrMonthsElapsed
    } else if (activeCycle && ikimina?.cycleFrequency === 'MONTHLY') {
      // Calculate months elapsed
      const now = new Date()
      const monthsElapsed = calculateMonthsBetweenDates(activeCycle.startDate, now)
      weeksOrMonthsElapsed = Math.min(monthsElapsed, activeCycle.totalMonths || 12)
      expectedTotal = member.shares.length * expectedPerContribution * weeksOrMonthsElapsed
    }

    // Calculate arrears - exclude current week/month (only count past periods as arrears)
    const pastPeriodsCount = Math.max(0, weeksOrMonthsElapsed - 1)
    const expectedForArrears = member.shares.length * expectedPerContribution * pastPeriodsCount
    const calculatedArrears = expectedForArrears > 0 ? Math.max(0, expectedForArrears - paid) : 0
    const storedArrears = contributions.reduce((sum, c) => sum + c.arrears, 0)
    const totalArrears = expectedForArrears > 0 ? calculatedArrears : storedArrears
    
    // Calculate total arrears count (missed contributions across all shares) - exclude current week/month
    const activeCycleId = activeCycle?.id
    const arrearsCount = member.shares.reduce((count, share) => {
      const contributionsForShare = contributions.filter(c => c.shareId === share.id)
      const contributionsInActiveCycle = activeCycleId
        ? contributionsForShare.filter(c => c.cycleId === activeCycleId)
        : contributionsForShare
      const missedCount = Math.max(0, pastPeriodsCount - contributionsInActiveCycle.length)
      return count + missedCount
    }, 0)
    
    const total = expectedTotal || (paid + totalArrears)

    // Fetch penalties for member to attach to contributions
    const penalties = await prisma.penalty.findMany({
      where: {
        memberId,
        ikiminaId: payload.ikiminaId,
      },
    })

    // Get IKIMINA penalty rate
    const penaltyRate = ikimina?.lateFeeBeforePayout || 0

    // Calculate expected penalties using cumulative formula (exclude current week/month)
    // For each missing week i: penalty += (lastCompletedWeek - i + 1) × lateFee × shares
    const shareCount = member.shares.length
    let expectedTotalPenalties = 0
    
    if (ikimina?.cycleFrequency === 'WEEKLY' && weeksOrMonthsElapsed > 0) {
      // Get which weeks have contributions for this member
      const contributedWeeks = new Set(
        contributions
          .filter(c => c.week?.weekNumber)
          .map(c => c.week!.weekNumber)
      )
      
      // Calculate cumulative penalty for each missing week
      for (let i = 1; i < weeksOrMonthsElapsed; i++) {
        if (!contributedWeeks.has(i)) {
          const weeksLate = weeksOrMonthsElapsed - i
          // For each share, add penalty
          for (let s = 0; s < shareCount; s++) {
            expectedTotalPenalties += weeksLate * penaltyRate
          }
        }
      }
    } else {
      // For monthly or other frequencies
      for (let i = 1; i < weeksOrMonthsElapsed; i++) {
        const monthsLate = weeksOrMonthsElapsed - i
        for (let s = 0; s < shareCount; s++) {
          expectedTotalPenalties += monthsLate * penaltyRate
        }
      }
    }
    
    // Get actual penalties recorded
    const totalMemberPenalties = penalties.reduce((sum, p) => sum + p.amount, 0)
    const paidMemberPenalties = penalties.filter(p => p.isPaid).reduce((sum, p) => sum + p.amount, 0)
    const totalMemberPenaltyCount = penalties.length
    const paidMemberPenaltyCount = penalties.filter(p => p.isPaid).length
    
    // Calculate penalties per share using cumulative formula
    const sharesPenaltyData = new Map<string, { totalPenalties: number; paidPenalties: number; totalCount: number; paidCount: number; expectedPenalties: number }>()
    
    for (const share of member.shares) {
      // Expected penalties for this share using cumulative formula (exclude current week/month)
      let expectedPenaltiesForShare = 0
      
      if (ikimina?.cycleFrequency === 'WEEKLY' && weeksOrMonthsElapsed > 0) {
        const shareContributedWeeks = new Set(
          contributions
            .filter(c => c.shareId === share.id && c.week?.weekNumber)
            .map(c => c.week!.weekNumber)
        )
        
        for (let i = 1; i < weeksOrMonthsElapsed; i++) {
          if (!shareContributedWeeks.has(i)) {
            const weeksLate = weeksOrMonthsElapsed - i
            expectedPenaltiesForShare += weeksLate * penaltyRate
          }
        }
      } else {
        for (let i = 1; i < weeksOrMonthsElapsed; i++) {
          const monthsLate = weeksOrMonthsElapsed - i
          expectedPenaltiesForShare += monthsLate * penaltyRate
        }
      }
      
      // Distribute actual recorded penalties proportionally by share count
      const shareTotalPenalties = shareCount > 0 ? totalMemberPenalties / shareCount : 0
      const sharePaidPenalties = shareCount > 0 ? paidMemberPenalties / shareCount : 0
      const shareTotalPenaltyCount = shareCount > 0 ? Math.round(totalMemberPenaltyCount / shareCount) : 0
      const sharePaidPenaltyCount = shareCount > 0 ? Math.round(paidMemberPenaltyCount / shareCount) : 0
      
      sharesPenaltyData.set(share.id, {
        totalPenalties: shareTotalPenalties,
        paidPenalties: sharePaidPenalties,
        totalCount: shareTotalPenaltyCount,
        paidCount: sharePaidPenaltyCount,
        expectedPenalties: expectedPenaltiesForShare,
      })
    }

    // Format detailed contributions for breakdown with penalty data
    const breakdown = contributions.map((c, index) => {
      const activeCycleId = activeCycle?.id || null
      const contributionsForShare = contributions.filter(contribution => contribution.shareId === c.shareId)
      const contributionsInActiveCycle = activeCycleId
        ? contributionsForShare.filter(contribution => contribution.cycleId === activeCycleId)
        : contributionsForShare
      const sharePaidCount = contributionsInActiveCycle.length
      // Exclude current week/month from arrears calculation
      const pastPeriodsCount = Math.max(0, weeksOrMonthsElapsed - 1)
      const shareArrearsCount = Math.max(0, pastPeriodsCount - sharePaidCount)
      const shareArrearsAmount = shareArrearsCount * expectedPerContribution

      // Get penalty data for this share - only show on the first occurrence of each share
      const isFirstOccurrenceOfShare = contributions.findIndex(contrib => contrib.shareId === c.shareId) === index
      const penaltyData = sharesPenaltyData.get(c.shareId) || { totalPenalties: 0, paidPenalties: 0, totalCount: 0, paidCount: 0, expectedPenalties: 0 }
      const totalPenalties = isFirstOccurrenceOfShare ? penaltyData.totalPenalties : 0
      const paidPenalties = isFirstOccurrenceOfShare ? penaltyData.paidPenalties : 0
      const totalPenaltiesCount = isFirstOccurrenceOfShare ? penaltyData.totalCount : 0
      const paidPenaltiesCount = isFirstOccurrenceOfShare ? penaltyData.paidCount : 0
      const expectedPenalties = isFirstOccurrenceOfShare ? penaltyData.expectedPenalties : 0

      return {
        id: c.id,
        shareNumber: c.share.shareNumber,
        amount: c.amount,
        arrears: c.arrears,
        isLate: c.isLate,
        paidAt: c.paidAt.toISOString(),
        weekNumber: c.week?.weekNumber || null,
        cycleName: c.cycle?.name || `Cycle ${c.cycle?.cycleNumber}`,
        totalPenalties,
        paidPenalties,
        totalPenaltiesCount,
        paidPenaltiesCount,
        expectedPenalties,
        shareArrearsAmount,
        shareArrearsCount,
      }
    })

    return NextResponse.json({ 
      total, 
      paid, 
      arrears: totalArrears,
      arrearsCount,
      expectedPerContribution,
      totalShares: member.shares.length,
      breakdown,
    })
  } catch (error) {
    console.error("Error fetching contributions:", error)
    return NextResponse.json(
      { error: "Failed to fetch contributions" },
      { status: 500 }
    )
  }
}
