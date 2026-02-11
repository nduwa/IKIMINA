"use client"

import DashboardLayout from "@/components/DashboardLayout"
import { useSession } from "next-auth/react"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { useEffect, useState } from "react"

interface DashboardStats {
  members: {
    total: number
    active: number
  }
  shares: {
    total: number
    assigned: number
    unassigned: number
  }
  financial: {
    totalContributions: number
    totalPayouts: number
    totalArrears: number
    bankBalance: number
  }
  cycles: {
    total: number
    active: number | null
    completed: number
  }
  currentWeek?: {
    cycleNumber: number
    weekNumber: number
    startDate: string
    endDate: string
    contributionsReceived: number
    expectedContributions: number
  }
  upcomingPayouts: Array<{
    shareNumber: number
    memberName: string
    amount: number
    cycleNumber: number
  }>
  recentContributions: Array<{
    id: string
    memberName: string
    shareNumber: number
    amount: number
    paidAt: string
    isLate: boolean
  }>
  notifications: Array<{
    type: "warning" | "info" | "success"
    message: string
    date: string
  }>
}

export default function IkiminaDashboardClient() {
  const { data: session } = useSession()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [session])

  const fetchDashboardData = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      setLoading(true)
      const [membersRes, sharesRes, contributionsRes, payoutsRes, cyclesRes, ikiminaRes] = await Promise.all([
        fetch(`/api/members?ikiminaId=${session.user.ikiminaId}`),
        fetch(`/api/shares?ikiminaId=${session.user.ikiminaId}`),
        fetch("/api/contributions"),
        fetch("/api/payouts"),
        fetch("/api/cycles"),
        fetch(`/api/ikimina/${session.user.ikiminaId}`),
      ])

      const members = membersRes.ok ? await membersRes.json() : []
      const shares = sharesRes.ok ? await sharesRes.json() : []
      const contributions = contributionsRes.ok ? await contributionsRes.json() : []
      const payouts = payoutsRes.ok ? await payoutsRes.json() : []
      const cyclesData = cyclesRes.ok ? await cyclesRes.json() : []
      const cycles = Array.isArray(cyclesData) ? cyclesData : []
      const ikimina = ikiminaRes.ok ? await ikiminaRes.json() : null

      // Calculate statistics
      const activeMembers = Array.isArray(members) ? members.filter((m: any) => m.isActive).length : 0
      const assignedShares = Array.isArray(shares) ? shares.filter((s: any) => s.member).length : 0
      const totalContributions = Array.isArray(contributions) ? contributions.reduce((sum: number, c: any) => sum + (c.amount || 0), 0) : 0
      const totalPayouts = Array.isArray(payouts) ? payouts.reduce((sum: number, p: any) => sum + (p.amount || 0), 0) : 0
      const totalArrears = Array.isArray(contributions) ? contributions.reduce((sum: number, c: any) => sum + (c.arrears || 0), 0) : 0
      const activeCycle = Array.isArray(cycles) ? cycles.find((c: any) => c.isActive) : null
      const completedCycles = Array.isArray(cycles) ? cycles.filter((c: any) => c.isCompleted).length : 0
      const bankBalance = activeCycle?.bankBalance || 0

      // Get current week info
      let currentWeek = undefined
      if (activeCycle) {
        const cycleContributions = Array.isArray(contributions) ? contributions.filter((c: any) => c.cycle?.id === activeCycle.id) : []
        const expectedContributions = Array.isArray(shares) ? shares.filter((s: any) => s.member).length : 0
        
        currentWeek = {
          cycleNumber: activeCycle.cycleNumber,
          weekNumber: activeCycle.cycleNumber,
          startDate: activeCycle.startDate,
          endDate: activeCycle.endDate,
          contributionsReceived: cycleContributions.length,
          expectedContributions,
        }
      }

      // Get upcoming payouts (next 3)
      const upcomingPayouts = Array.isArray(shares) && Array.isArray(payouts)
        ? shares
            .filter((s: any) => s.member && !payouts.some((p: any) => p.share?.id === s.id))
            .slice(0, 3)
            .map((s: any) => ({
              shareNumber: s.shareNumber,
              memberName: s.member?.fullName || "Unknown",
              amount: ikimina?.contributionAmount ? ikimina.contributionAmount * shares.length : 0,
              cycleNumber: activeCycle?.cycleNumber || 0,
            }))
        : []

      // Get recent contributions (last 5)
      const recentContributions = Array.isArray(contributions)
        ? contributions
            .sort((a: any, b: any) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
            .slice(0, 5)
            .map((c: any) => ({
              id: c.id,
              memberName: c.share?.member?.fullName || "Unknown",
              shareNumber: c.share?.shareNumber || 0,
              amount: c.amount,
              paidAt: c.paidAt,
              isLate: c.isLate,
            }))
        : []

      // Generate notifications
      const notifications: Array<{ type: "warning" | "info" | "success"; message: string; date: string }> = []
      
      if (totalArrears > 0) {
        notifications.push({
          type: "warning",
          message: `Total arrears: ${totalArrears.toLocaleString()} RWF needs attention`,
          date: new Date().toISOString(),
        })
      }
      
      if (!activeCycle) {
        notifications.push({
          type: "info",
          message: "No active cycle. Consider starting a new cycle.",
          date: new Date().toISOString(),
        })
      }

      if (currentWeek && currentWeek.contributionsReceived === currentWeek.expectedContributions) {
        notifications.push({
          type: "success",
          message: `All contributions received for Cycle ${currentWeek.cycleNumber}!`,
          date: new Date().toISOString(),
        })
      }

      setStats({
        members: {
          total: Array.isArray(members) ? members.length : 0,
          active: activeMembers,
        },
        shares: {
          total: Array.isArray(shares) ? shares.length : 0,
          assigned: assignedShares,
          unassigned: (Array.isArray(shares) ? shares.length : 0) - assignedShares,
        },
        financial: {
          totalContributions,
          totalPayouts,
          totalArrears,
          bankBalance,
        },
        cycles: {
          total: Array.isArray(cycles) ? cycles.length : 0,
          active: activeCycle?.cycleNumber || null,
          completed: completedCycles,
        },
        currentWeek,
        upcomingPayouts,
        recentContributions,
        notifications,
      })
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-RW", {
      style: "currency",
      currency: "RWF",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Header with integrated Cycle/Week Banner */}
        <div className="bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded-2xl shadow-xl p-4 sm:p-6 mb-6 text-white">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Left Side - Title and Welcome */}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-1 sm:mb-2">IKIMINA Dashboard</h1>
              <p className="text-gray-300 text-sm sm:text-base">
                Welcome, {session?.user?.name}! Here's an overview of your IKIMINA operations.
              </p>
            </div>
            
            {/* Right Side - Cycle and Week Banner */}
            <div className="flex flex-row gap-2 sm:gap-3 flex-shrink-0">
              {/* Current Cycle */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 sm:p-3 md:p-4 border border-white/20 flex-1 md:flex-initial">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 bg-blue-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs text-gray-400 font-medium">Current Cycle</p>
                    <p className="text-sm sm:text-base md:text-lg font-bold text-white">Cycle #2</p>
                    <p className="text-[10px] sm:text-xs text-gray-300 truncate">Dec 13 - Dec 12, 2026</p>
                  </div>
                </div>
              </div>

              {/* Current Week */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 sm:p-3 md:p-4 border border-white/20 flex-1 md:flex-initial">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs text-gray-400 font-medium">Current Week</p>
                    <p className="text-sm sm:text-base md:text-lg font-bold text-white">Week 9</p>
                    <p className="text-[10px] sm:text-xs text-gray-300 truncate">Feb 3 - Feb 9</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <svg className="animate-spin h-12 w-12 text-blue-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        ) : (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {/* Total Members */}
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Members</p>
                    <p className="text-3xl font-bold text-blue-600">{stats?.members.total || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">{stats?.members.active || 0} active</p>
                  </div>
                  <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Total Shares */}
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Shares</p>
                    <p className="text-3xl font-bold text-purple-600">{stats?.shares.total || 0}</p>
                    <p className="text-xs text-gray-500 mt-1">{stats?.shares.assigned || 0} assigned</p>
                  </div>
                  <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center">
                    <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Contributions Collected */}
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Contributions</p>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(stats?.financial.totalContributions || 0)}</p>
                    <p className="text-xs text-gray-500 mt-1">Total collected</p>
                  </div>
                  <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-7 h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Bank Balance */}
              <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-emerald-500 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Bank Balance</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(stats?.financial.bankBalance || 0)}</p>
                    <p className="text-xs text-gray-500 mt-1">Current cycle</p>
                  </div>
                  <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center">
                    <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Secondary Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {/* Total Payouts */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow p-5 border border-blue-200">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-blue-700 uppercase font-semibold mb-1">Total Payouts</p>
                    <p className="text-xl font-bold text-blue-900">{formatCurrency(stats?.financial.totalPayouts || 0)}</p>
                  </div>
                  <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
              </div>

              {/* Outstanding Arrears */}
              <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl shadow p-5 border border-red-200">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-red-700 uppercase font-semibold mb-1">Outstanding Arrears</p>
                    <p className="text-xl font-bold text-red-900">{formatCurrency(stats?.financial.totalArrears || 0)}</p>
                  </div>
                  <svg className="w-10 h-10 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              </div>

              {/* Active Cycles */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl shadow p-5 border border-purple-200">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-purple-700 uppercase font-semibold mb-1">Cycles</p>
                    <p className="text-xl font-bold text-purple-900">
                      {stats?.cycles.active ? `Cycle ${stats.cycles.active}` : "No active cycle"}
                    </p>
                    <p className="text-xs text-purple-600 mt-1">{stats?.cycles.completed || 0} completed</p>
                  </div>
                  <svg className="w-10 h-10 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Current Week & Upcoming */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
              {/* Current Week/Cycle */}
              <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 border-t-4 border-indigo-500">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <h3 className="text-base sm:text-lg font-bold text-gray-800">Current Cycle</h3>
                  {stats?.cycles.active && (
                    <span className="px-2 sm:px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-full">
                      Active
                    </span>
                  )}
                </div>
                {stats?.currentWeek ? (
                  <div className="space-y-3 sm:space-y-4">
                    <div className="bg-indigo-50 rounded-lg p-3 sm:p-4">
                      <div className="grid grid-cols-2 gap-2 sm:gap-4">
                        <div>
                          <p className="text-[10px] sm:text-xs text-indigo-600 uppercase font-semibold mb-1">Cycle Number</p>
                          <p className="text-xl sm:text-2xl font-bold text-indigo-900">{stats.currentWeek.cycleNumber}</p>
                        </div>
                        <div>
                          <p className="text-[10px] sm:text-xs text-indigo-600 uppercase font-semibold mb-1">Week Number</p>
                          <p className="text-xl sm:text-2xl font-bold text-indigo-900">{stats.currentWeek.weekNumber}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-2.5 sm:p-3 md:p-4">
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5 sm:mb-2">
                        <span className="text-[10px] sm:text-xs md:text-sm text-gray-600 font-medium">Contributions Progress</span>
                        <span className="text-[10px] sm:text-xs md:text-sm font-bold text-indigo-700 bg-indigo-100 px-1.5 sm:px-2 py-0.5 rounded">
                          {stats.currentWeek.contributionsReceived} / {stats.currentWeek.expectedContributions}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5 sm:h-2 md:h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${(stats.currentWeek.contributionsReceived / stats.currentWeek.expectedContributions) * 100}%`,
                          }}
                        ></div>
                      </div>
                      <p className="text-[9px] sm:text-[10px] md:text-xs text-gray-500 mt-1 sm:mt-1.5">
                        {Math.round((stats.currentWeek.contributionsReceived / stats.currentWeek.expectedContributions) * 100)}% collected
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                        <p className="text-[10px] sm:text-xs text-gray-600 mb-1">Start Date</p>
                        <p className="text-xs sm:text-sm font-semibold text-gray-900">
                          {new Date(stats.currentWeek.startDate).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                        <p className="text-[10px] sm:text-xs text-gray-600 mb-1">End Date</p>
                        <p className="text-xs sm:text-sm font-semibold text-gray-900">
                          {new Date(stats.currentWeek.endDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 sm:py-12">
                    <svg className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-2 sm:mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-gray-500 font-medium">No active cycle</p>
                    <p className="text-sm text-gray-400 mt-1">Start a new cycle to begin tracking</p>
                  </div>
                )}
              </div>

              {/* Upcoming Payouts */}
              <div className="bg-white rounded-xl shadow-lg p-6 border-t-4 border-green-500">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-800">Upcoming Payouts</h3>
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                    Next {stats?.upcomingPayouts.length || 0}
                  </span>
                </div>
                {stats?.upcomingPayouts && stats.upcomingPayouts.length > 0 ? (
                  <div className="space-y-3">
                    {stats.upcomingPayouts.map((payout, index) => (
                      <div key={index} className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">{payout.memberName}</p>
                            <p className="text-xs text-gray-600">Share #{payout.shareNumber}</p>
                          </div>
                          <span className="px-2 py-1 bg-green-200 text-green-800 text-xs font-bold rounded">
                            #{index + 1}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Expected Amount</span>
                          <span className="text-lg font-bold text-green-700">{formatCurrency(payout.amount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <p className="text-gray-500 font-medium">No upcoming payouts</p>
                    <p className="text-sm text-gray-400 mt-1">Payouts will appear here when scheduled</p>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Contributions */}
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border-t-4 border-purple-500">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Recent Contributions</h3>
              {stats?.recentContributions && stats.recentContributions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left text-xs font-semibold text-gray-600 uppercase py-3 px-2">Date</th>
                        <th className="text-left text-xs font-semibold text-gray-600 uppercase py-3 px-2">Share</th>
                        <th className="text-left text-xs font-semibold text-gray-600 uppercase py-3 px-2">Member</th>
                        <th className="text-right text-xs font-semibold text-gray-600 uppercase py-3 px-2">Amount</th>
                        <th className="text-center text-xs font-semibold text-gray-600 uppercase py-3 px-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {stats.recentContributions.map((contribution) => (
                        <tr key={contribution.id} className="hover:bg-gray-50">
                          <td className="py-3 px-2 text-sm text-gray-900">
                            {new Date(contribution.paidAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-2 text-sm font-semibold text-purple-600">
                            #{contribution.shareNumber}
                          </td>
                          <td className="py-3 px-2 text-sm text-gray-900">
                            {contribution.memberName}
                          </td>
                          <td className="py-3 px-2 text-sm font-bold text-gray-900 text-right">
                            {formatCurrency(contribution.amount)}
                          </td>
                          <td className="py-3 px-2 text-center">
                            {contribution.isLate ? (
                              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                                Late
                              </span>
                            ) : (
                              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                                On Time
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <svg className="w-12 h-12 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="font-medium">No contributions yet</p>
                  <p className="text-sm mt-1">Contributions will appear here once recorded</p>
                </div>
              )}
            </div>

            {/* Alerts & Notifications */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-t-4 border-yellow-500">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Alerts & Notifications</h3>
              {stats?.notifications && stats.notifications.length > 0 ? (
                <div className="space-y-3">
                  {stats.notifications.map((notification, index) => (
                    <div
                      key={index}
                      className={`rounded-lg p-4 border-l-4 ${
                        notification.type === "warning"
                          ? "bg-yellow-50 border-yellow-500"
                          : notification.type === "success"
                          ? "bg-green-50 border-green-500"
                          : "bg-blue-50 border-blue-500"
                      }`}
                    >
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          {notification.type === "warning" && (
                            <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                          )}
                          {notification.type === "success" && (
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          )}
                          {notification.type === "info" && (
                            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          )}
                        </div>
                        <div className="ml-3 flex-1">
                          <p
                            className={`text-sm font-medium ${
                              notification.type === "warning"
                                ? "text-yellow-800"
                                : notification.type === "success"
                                ? "text-green-800"
                                : "text-blue-800"
                            }`}
                          >
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(notification.date).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <p className="text-gray-500 font-medium">No alerts at this time</p>
                  <p className="text-sm text-gray-400 mt-1">All systems operational</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
