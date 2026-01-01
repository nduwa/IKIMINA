import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get("days") || "7")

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
