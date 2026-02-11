"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import OverviewTab from "@/components/MemberAccount/OverviewTab"
import ContributionsTab from "@/components/MemberAccount/ContributionsTab"
import PayoutsTab from "@/components/MemberAccount/PayoutsTab"
import DoubleTab from "@/components/MemberAccount/DoubleTab"
import PenaltiesTab from "@/components/MemberAccount/PenaltiesTab"

interface ContributionBreakdown {
  id: string
  shareNumber: number
  amount: number
  arrears: number
  isLate: boolean
  paidAt: string
  weekNumber: number | null
  cycleName: string
  totalPenalties?: number
  paidPenalties?: number
  totalPenaltiesCount?: number
  paidPenaltiesCount?: number
  shareArrearsAmount?: number
  shareArrearsCount?: number
}

interface ContributionSummary {
  total: number
  paid: number
  arrears: number
  arrearsCount: number
  expectedPerContribution: number
  totalShares: number
  breakdown: ContributionBreakdown[]
}

interface PenaltyDetail {
  id: string
  amount: number
  reason: string
  penaltyType: string
  isPaid: boolean
  paidAt: string | null
  isAutoCalculated: boolean
  createdAt: string
}

interface PenaltyBreakdownItem {
  period: number
  periodsLate: number
  penaltyPerShare: number
  totalPenalty: number
  shares: number
}

interface PenaltySummary {
  total: number
  paid: number
  unpaid: number
  paidCount: number
  unpaidCount: number
  count: number
  expectedUnpaidPenalties: number
  expectedPenaltyCount: number // Count of missed periods with penalties
  penaltyBreakdown: PenaltyBreakdownItem[] // Detailed breakdown
  weeksOrMonthsElapsed: number
  shareCount: number
  penaltyRate: number
  paidOutSharesCount: number
  notPaidOutSharesCount: number
  lateFeeBeforePayout: number
  lateFeeAfterPayout: number
  details: PenaltyDetail[]
  byType: Record<string, { count: number; total: number; paid: number; unpaid: number }>
}

interface PayoutScheduleItem {
  shareNumber: number
  shareId: string
  payoutWeek: number
  payoutDate: string
  projectedAmount: number
  baseAmount: number
  doubleAmount: number
  hasDouble: boolean
  status: "PAID" | "PENDING"
  paidAt: string | null
}

interface DoubleRequest {
  id: string
  shareNumber: number
  status: string
  rateName: string
  rateAmount: number
  cost: number
  requestedAt: string
}

interface MemberProfile {
  id: string
  fullName: string
  email: string | null
  phone: string
  nid: string | null
  pid: string | null
  address: string | null
  isActive: boolean
  joinedAt: string
  ikiminaName: string
}

interface CurrentCycleInfo {
  cycleName: string | null
  cycleNumber: number | null
  weekNumber: number | null
  weekStartDate: string | null
  weekEndDate: string | null
  totalWeeks: number | null
}

export default function MemberDashboardPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<"overview" | "contributions" | "payouts" | "double" | "penalties">("overview")

  const [memberProfile, setMemberProfile] = useState<MemberProfile | null>(null)
  const [memberName, setMemberName] = useState("")
  const [ikiminaName, setIkiminaName] = useState("")
  const [currentCycle, setCurrentCycle] = useState<CurrentCycleInfo>({
    cycleName: null,
    cycleNumber: null,
    weekNumber: null,
    weekStartDate: null,
    weekEndDate: null,
    totalWeeks: null,
  })

  const [contributions, setContributions] = useState<ContributionSummary>({
    total: 0,
    paid: 0,
    arrears: 0,
    arrearsCount: 0,
    expectedPerContribution: 0,
    totalShares: 0,
    breakdown: []
  })
  const [penalties, setPenalties] = useState<PenaltySummary>({
    total: 0,
    paid: 0,
    unpaid: 0,
    paidCount: 0,
    unpaidCount: 0,
    count: 0,
    expectedUnpaidPenalties: 0,
    expectedPenaltyCount: 0,
    penaltyBreakdown: [],
    weeksOrMonthsElapsed: 0,
    shareCount: 0,
    penaltyRate: 0,
    paidOutSharesCount: 0,
    notPaidOutSharesCount: 0,
    lateFeeBeforePayout: 0,
    lateFeeAfterPayout: 0,
    details: [],
    byType: {}
  })
  const [payoutSchedule, setPayoutSchedule] = useState<PayoutScheduleItem[]>([])
  const [payoutSummary, setPayoutSummary] = useState({
    totalShares: 0,
    totalProjected: 0,
    totalPaid: 0,
    totalPending: 0,
    sharesWithDouble: 0,
  })
  const [doubleRequests, setDoubleRequests] = useState<DoubleRequest[]>([])

  useEffect(() => {
    const token = localStorage.getItem("memberToken")
    const storedMemberName = localStorage.getItem("memberName")
    const storedIkiminaName = localStorage.getItem("ikiminaName")

    if (!token) {
      router.push("/login")
      return
    }

    if (storedMemberName) setMemberName(storedMemberName)
    if (storedIkiminaName) setIkiminaName(storedIkiminaName)

    fetchDashboardData(token)
  }, [router])

  const fetchDashboardData = async (token: string) => {
    try {
      const memberId = localStorage.getItem("memberId")

      // Fetch all data in parallel
      const [profileRes, contribRes, penaltyRes, payoutRes, doubleRes, cycleRes] = await Promise.all([
        fetch(`/api/member-portal/profile?memberId=${memberId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/member-portal/contributions?memberId=${memberId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/member-portal/penalties?memberId=${memberId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/member-portal/payout-schedule?memberId=${memberId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/member-portal/double-purchases?memberId=${memberId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/member-portal/current-cycle`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])

      if (profileRes.ok) {
        const profile = await profileRes.json()
        setMemberProfile(profile)
        setMemberName(profile.fullName)
        setIkiminaName(profile.ikiminaName)
        // Update localStorage with latest info
        localStorage.setItem("memberName", profile.fullName)
        localStorage.setItem("ikiminaName", profile.ikiminaName)
      }

      if (contribRes.ok) {
        const data = await contribRes.json()
        setContributions(data)
      }

      if (penaltyRes.ok) {
        const data = await penaltyRes.json()
        setPenalties(data)
      }

      if (payoutRes.ok) {
        const data = await payoutRes.json()
        setPayoutSchedule(data.schedule || [])
        setPayoutSummary(data.summary || {
          totalShares: 0,
          totalProjected: 0,
          totalPaid: 0,
          totalPending: 0,
          sharesWithDouble: 0,
        })
      }

      if (doubleRes.ok) {
        const data = await doubleRes.json()
        setDoubleRequests(data.requests || [])
      }

      if (cycleRes.ok) {
        const data = await cycleRes.json()
        setCurrentCycle(data)
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("memberToken")
    localStorage.removeItem("memberId")
    localStorage.removeItem("memberName")
    localStorage.removeItem("memberPhone")
    localStorage.removeItem("ikiminaId")
    localStorage.removeItem("ikiminaName")
    router.push("/login")
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    const token = localStorage.getItem("memberToken")
    if (token) {
      await fetchDashboardData(token)
    }
    setRefreshing(false)
  }

  const canRequestDouble = contributions.arrears === 0 && penalties.unpaid === 0

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-lg border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Member Portal
                </h1>
                <p className="text-sm text-gray-600 font-medium">{ikiminaName}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-100">
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-gray-800 font-semibold">{memberName}</span>
              </div>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all disabled:opacity-50"
                title="Refresh data"
              >
                <svg className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all shadow-md hover:shadow-lg font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Banner */}
        <div className="mb-8 relative overflow-hidden bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 rounded-3xl shadow-2xl">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/10 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>

          <div className="relative px-8 py-10 md:px-12 md:py-12">
            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Icon */}
              <div className="flex-shrink-0">
                <div className="p-5 bg-white/20 backdrop-blur-sm rounded-2xl shadow-xl border border-white/30">
                  <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                  </svg>
                </div>
              </div>

              {/* Text Content */}
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  Welcome, {memberName}! 🎉
                </h2>
                <p className="text-white/90 text-lg md:text-xl font-medium mb-1">
                  Welcome to Your Account
                </p>
                <p className="text-white/75 text-sm md:text-base mb-3">
                  You're doing great. View your activities, shares, and everything else here.
                </p>
                {/* Current Cycle and Week Info */}
                {currentCycle.cycleName && (
                  <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                    <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg border border-white/30">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-sm text-white font-medium mb-1">My Shares</p>
                        <p className="text-2xl font-bold bg-gradient-to-r from-white to-white bg-clip-text text-transparent">
                          {payoutSchedule.length}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg border border-white/30">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-white text-sm font-semibold">
                          {currentCycle.cycleName}
                        </span>
                      </div>
                    </div>
                    {currentCycle.weekNumber && (
                      <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg border border-white/30">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="text-white text-sm font-semibold">
                            Week {currentCycle.weekNumber} / {currentCycle.totalWeeks}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Decorative Element */}
              <div className="hidden lg:flex items-center gap-4">
                <div className="flex -space-x-2">
                  <div className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-3 mb-8">
          {[
            { id: "overview", label: "Overview", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
            { id: "contributions", label: "Contributions", icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
            { id: "payouts", label: "Payout Schedule", icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" },
            { id: "double", label: "Double Purchase", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
            { id: "penalties", label: "Penalties", icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all transform hover:scale-105 ${activeTab === tab.id
                  ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/50"
                  : "bg-white text-gray-700 hover:bg-gray-50 shadow-sm border border-gray-200"
                }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
              </svg>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <OverviewTab 
            contributions={contributions}
            penalties={penalties}
            memberProfile={memberProfile}
            payoutSummary={payoutSummary}
            canRequestDouble={canRequestDouble}
          />
        )}

        {/* Contributions Tab */}
        {activeTab === "contributions" && (
          <ContributionsTab 
            contributions={contributions}
            penalties={penalties}
          />
        )}

        {/* Payout Schedule Tab */}
        {activeTab === "payouts" && (
          <PayoutsTab 
            payoutSchedule={payoutSchedule}
            payoutSummary={payoutSummary}
          />
        )}

        {/* Double Purchase Tab */}
        {activeTab === "double" && (
          <DoubleTab 
            doubleRequests={doubleRequests}
            canRequestDouble={canRequestDouble}
          />
        )}

        {/* Penalties Tab */}
        {activeTab === "penalties" && (
          <PenaltiesTab 
            penalties={penalties}
          />
        )}
      </main>
    </div>
  )
}
