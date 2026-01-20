import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// IKIMINA-specific reports function
async function getIKIMINAReports(ikiminaId: string) {
  try {
    // Financial Summary
    const contributions = await prisma.contribution.aggregate({
      where: { ikiminaId },
      _sum: { amount: true, arrears: true },
    })

    const regularPayouts = await prisma.payout.aggregate({
      where: { 
        ikiminaId,
        payoutType: "REGULAR"
      },
      _sum: { amount: true },
    })

    const doublePurchasePayouts = await prisma.payout.aggregate({
      where: { 
        ikiminaId,
        payoutType: "DOUBLE_PURCHASE"
      },
      _sum: { amount: true },
    })

    const totalPayouts = (regularPayouts._sum.amount || 0) + (doublePurchasePayouts._sum.amount || 0)

    // Member Statistics
    const totalMembers = await prisma.member.count({
      where: { ikiminaId },
    })

    const activeMembers = await prisma.member.count({
      where: { ikiminaId, isActive: true },
    })

    const totalShares = await prisma.share.count({
      where: { 
        member: { ikiminaId }
      },
    })

    const paidShares = await prisma.share.count({
      where: { 
        member: { ikiminaId },
        isPaid: true
      },
    })

    // Cycle Statistics
    const totalCycles = await prisma.cycle.count({
      where: { ikiminaId },
    })

    const completedCycles = await prisma.cycle.count({
      where: { ikiminaId, isCompleted: true },
    })

    const activeCycle = await prisma.cycle.findFirst({
      where: { ikiminaId, isActive: true },
      select: { cycleNumber: true },
    })

    // Contributions by Period (Cycle)
    const contributionsByPeriod = await prisma.contribution.groupBy({
      by: ['cycleId'],
      where: { ikiminaId },
      _sum: { amount: true },
      _count: true,
    })

    const cycleIds = contributionsByPeriod.map(c => c.cycleId)
    const cycles = await prisma.cycle.findMany({
      where: { id: { in: cycleIds } },
      select: { id: true, cycleNumber: true },
    })

    const cycleMap = Object.fromEntries(cycles.map(c => [c.id, c.cycleNumber]))

    const contributionsByPeriodFormatted = contributionsByPeriod.map(item => ({
      period: `Cycle ${cycleMap[item.cycleId] || 'Unknown'}`,
      amount: item._sum.amount || 0,
      count: item._count,
    }))

    // Payouts by Type
    const payoutsByType = await prisma.payout.groupBy({
      by: ['payoutType'],
      where: { ikiminaId },
      _sum: { amount: true },
      _count: true,
    })

    const payoutsByTypeFormatted = payoutsByType.map(item => ({
      type: item.payoutType,
      amount: item._sum.amount || 0,
      count: item._count,
    }))

    // Top Contributors
    const topContributors = await prisma.contribution.groupBy({
      by: ['shareId'],
      where: { ikiminaId },
      _sum: { amount: true },
      _count: true,
      orderBy: { _sum: { amount: 'desc' } },
      take: 10,
    })

    const shareIds = topContributors.map(c => c.shareId)
    const shares = await prisma.share.findMany({
      where: { id: { in: shareIds } },
      select: { 
        id: true,
        member: {
          select: { fullName: true }
        }
      },
    })

    const shareMap = Object.fromEntries(shares.map(s => [s.id, s.member?.fullName || 'Unknown']))

    const topContributorsFormatted = topContributors.map(item => ({
      memberName: shareMap[item.shareId] || 'Unknown',
      totalAmount: item._sum.amount || 0,
      contributionCount: item._count,
    }))

    // Arrears Breakdown
    const arrearsData = await prisma.contribution.findMany({
      where: { 
        ikiminaId,
        arrears: { gt: 0 }
      },
      select: {
        arrears: true,
        share: {
          select: {
            shareNumber: true,
            member: {
              select: { fullName: true }
            }
          }
        }
      },
      orderBy: { arrears: 'desc' },
    })

    const arrearsBreakdown = arrearsData.map(item => ({
      memberName: item.share.member?.fullName || 'Unknown',
      shareNumber: item.share.shareNumber,
      arrears: item.arrears,
    }))

    const reportData = {
      financialSummary: {
        totalContributions: contributions._sum.amount || 0,
        totalPayouts: totalPayouts,
        totalDoublePurchasePayouts: doublePurchasePayouts._sum.amount || 0,
        totalArrears: contributions._sum.arrears || 0,
        netBalance: (contributions._sum.amount || 0) - totalPayouts,
      },
      memberStatistics: {
        totalMembers,
        activeMembers,
        totalShares,
        paidShares,
      },
      cycleStatistics: {
        totalCycles,
        completedCycles,
        activeCycle: activeCycle?.cycleNumber || null,
      },
      contributionsByPeriod: contributionsByPeriodFormatted,
      payoutsByType: payoutsByTypeFormatted,
      topContributors: topContributorsFormatted,
      arrearsBreakdown,
    }

    return NextResponse.json(reportData)
  } catch (error) {
    console.error("Error fetching IKIMINA reports:", error)
    return NextResponse.json(
      { error: "Failed to fetch IKIMINA reports" },
      { status: 500 }
    )
  }
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const scope = searchParams.get("scope") || "pace"
    const days = parseInt(searchParams.get("days") || "7")

    // Handle IKIMINA-specific reports
    if (scope === "ikimina" && session.user.scope === "IKIMINA") {
      return await getIKIMINAReports(session.user.ikiminaId!)
    }

    // PACE admin reports
    if (session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Calculate date range
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Fetch IKIMINA statistics
    const totalIkimina = await prisma.iKIMINA.count()
    const activeIkimina = await prisma.iKIMINA.count({
      where: { isActive: true },
    })
    const inactiveIkimina = totalIkimina - activeIkimina

    // Fetch User statistics
    const totalUsers = await prisma.user.count()
    const activeUsers = await prisma.user.count({
      where: { isActive: true },
    })

    const usersByRole = await prisma.user.groupBy({
      by: ["role"],
      _count: true,
    })

    const usersByScope = await prisma.user.groupBy({
      by: ["scope"],
      _count: true,
    })

    const roleCount: Record<string, number> = {}
    usersByRole.forEach((item) => {
      roleCount[item.role] = item._count
    })

    const scopeCount: Record<string, number> = {}
    usersByScope.forEach((item) => {
      scopeCount[item.scope] = item._count
    })

    // Fetch Financial statistics
    const contributions = await prisma.contribution.aggregate({
      _sum: {
        amount: true,
      },
    })

    const loans = await prisma.loan.aggregate({
      _sum: {
        totalAmount: true,
      },
    })

    const payouts = await prisma.payout.aggregate({
      _sum: {
        amount: true,
      },
    })

    const penalties = await prisma.penalty.aggregate({
      _sum: {
        amount: true,
      },
    })

    // Fetch Activity statistics
    const recentLogins = await prisma.user.count({
      where: {
        lastLogin: {
          gte: startDate,
        },
      },
    })

    const recentCreations = await prisma.auditLog.count({
      where: {
        action: {
          contains: "CREATE",
        },
        createdAt: {
          gte: startDate,
        },
      },
    })

    const recentUpdates = await prisma.auditLog.count({
      where: {
        action: {
          contains: "UPDATE",
        },
        createdAt: {
          gte: startDate,
        },
      },
    })

    const analytics = {
      ikimina: {
        total: totalIkimina,
        active: activeIkimina,
        inactive: inactiveIkimina,
      },
      users: {
        total: totalUsers,
        active: activeUsers,
        byRole: roleCount,
        byScope: scopeCount,
      },
      financial: {
        totalContributions: contributions._sum.amount || 0,
        totalLoans: loans._sum.totalAmount || 0,
        totalPayouts: payouts._sum.amount || 0,
        totalPenalties: penalties._sum.amount || 0,
      },
      activities: {
        recentLogins,
        recentCreations,
        recentUpdates,
      },
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error("Error fetching analytics:", error)
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    )
  }
}
