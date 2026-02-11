import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import jwt from "jsonwebtoken"
import { getPayoutScheduleForShare } from "@/lib/week-utils"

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

// GET /api/member-portal/payout-schedule - Get member's payout schedule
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

    // Get member with shares and their payouts
    const member = await prisma.member.findUnique({
      where: { id: memberId },
      include: {
        shares: {
          orderBy: { shareNumber: "asc" },
          include: {
            payouts: {
              orderBy: { paidAt: "desc" },
            },
          },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    // Get current active cycle
    const activeCycle = await prisma.cycle.findFirst({
      where: {
        ikiminaId: payload.ikiminaId,
        isActive: true,
      },
    })

    if (!activeCycle) {
      return NextResponse.json({
        schedule: [],
        message: "No active cycle found",
      })
    }

    // Get IKIMINA settings for share amount
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: payload.ikiminaId },
      select: { 
        contributionAmount: true,
        cycleFrequency: true,
      },
    })

    const baseShareAmount = ikimina?.contributionAmount || 0

    // Get active payout amount for accurate calculation
    const activePayoutAmount = await prisma.payoutAmount.findFirst({
      where: {
        ikiminaId: payload.ikiminaId,
        isActive: true,
      },
      select: {
        amount: true,
      },
    })

    const basePayoutAmount = activePayoutAmount?.amount || baseShareAmount

    // Get double purchases for accurate calculations
    const doublePurchases = await prisma.doublePurchase.findMany({
      where: {
        share: {
          memberId: memberId,
        },
        status: 'APPROVED',
      },
      include: {
        share: true,
      },
    })

    const shareDoubleMap = new Map(
      doublePurchases.map(dp => [dp.shareId, dp.doubleRateAmount || 0])
    )

    // Calculate payout schedule for each share
    const schedule = member.shares.map((share) => {
      const payoutInfo = getPayoutScheduleForShare(
        share.shareNumber,
        activeCycle.startDate,
        activeCycle.totalWeeks || 52
      )

      // Check if share has approved and paid double purchase
      const hasDouble = shareDoubleMap.has(share.id)
      const doubleAmount = shareDoubleMap.get(share.id) || 0

      // Calculate projected payout amount
      let projectedAmount = basePayoutAmount
      if (hasDouble) {
        projectedAmount = basePayoutAmount + doubleAmount
      }

      // Check if share has actual payout records in payouts table
      const hasPayoutRecord = share.payouts && share.payouts.length > 0
      const latestPayout = hasPayoutRecord ? share.payouts[0] : null
      const isPaidOut = hasPayoutRecord || (share.isPaidOut && share.paidOutAt)

      return {
        shareNumber: share.shareNumber,
        shareId: share.id,
        payoutWeek: payoutInfo.payoutWeek,
        payoutDate: payoutInfo.payoutDate.toISOString().split("T")[0],
        projectedAmount,
        baseAmount: basePayoutAmount,
        doubleAmount: hasDouble ? doubleAmount : 0,
        hasDouble,
        status: isPaidOut ? "PAID" : "PENDING",
        paidAt: latestPayout?.paidAt 
          ? latestPayout.paidAt.toISOString().split("T")[0] 
          : (share.paidOutAt ? share.paidOutAt.toISOString().split("T")[0] : null),
        payoutAmount: latestPayout?.amount || null,
      }
    })

    // Calculate totals
    const totalProjected = schedule.reduce((sum, s) => sum + s.projectedAmount, 0)
    const totalPaid = schedule
      .filter(s => s.status === 'PAID')
      .reduce((sum, s) => sum + s.projectedAmount, 0)
    const totalPending = totalProjected - totalPaid

    return NextResponse.json({ 
      schedule,
      summary: {
        totalShares: member.shares.length,
        totalProjected,
        totalPaid,
        totalPending,
        sharesWithDouble: schedule.filter(s => s.hasDouble).length,
      },
    })
  } catch (error) {
    console.error("Error fetching payout schedule:", error)
    return NextResponse.json(
      { error: "Failed to fetch payout schedule" },
      { status: 500 }
    )
  }
}
