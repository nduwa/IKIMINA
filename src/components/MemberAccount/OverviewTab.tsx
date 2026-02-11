import Link from "next/link"
import MemberProfileCard from "./MemberProfileCard"
import PayoutStatusCard from "./PayoutStatusCard"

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
  expectedPenaltyCount: number
  penaltyBreakdown: PenaltyBreakdownItem[]
  weeksOrMonthsElapsed: number
  shareCount: number
  penaltyRate: number
  paidOutSharesCount: number
  notPaidOutSharesCount: number
  lateFeeBeforePayout: number
  lateFeeAfterPayout: number
  details: any[]
  byType: Record<string, { count: number; total: number; paid: number; unpaid: number }>
}



interface OverviewTabProps {
  contributions: ContributionSummary
  penalties: PenaltySummary
  memberProfile: any
  payoutSummary: any
  canRequestDouble: boolean
}

export default function OverviewTab({ contributions, penalties, memberProfile, payoutSummary, canRequestDouble }: OverviewTabProps) {
  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="group bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl shadow-lg group-hover:shadow-xl transition-shadow">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 font-medium mb-1">Total Paid (RWF)</p>
              <p className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                {(contributions.paid + penalties.paid).toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">Contributions + penalties</p>
            </div>
          </div>
        </div>

        <div className="group bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl shadow-lg group-hover:shadow-xl transition-shadow">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 font-medium mb-1">Contributions (RWF)</p>
              <p className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                {contributions.paid.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">{contributions.breakdown.length} contributions made</p>
            </div>
          </div>
        </div>

        <div className="group bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-red-400 to-rose-500 rounded-2xl shadow-lg group-hover:shadow-xl transition-shadow">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 font-medium mb-1">Arrears (RWF)</p>
              <p className="text-2xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
                {contributions.arrears.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">{contributions.arrearsCount || 0} missed contributions</p>
            </div>
          </div>
        </div>

        <div className="group bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-amber-400 to-yellow-500 rounded-2xl shadow-lg group-hover:shadow-xl transition-shadow">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600 font-medium mb-1">Penalties (RWF)</p>
              <p className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-yellow-600 bg-clip-text text-transparent">
                {penalties.expectedUnpaidPenalties.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">{penalties.expectedPenaltyCount || penalties.unpaidCount} penalty periods</p>
            </div>
          </div>
        </div>
      </div>

      {/* Member Information Card */}
      <MemberProfileCard memberProfile={memberProfile} />

      {/* Payout Status Card */}
      <PayoutStatusCard payoutSummary={payoutSummary} />

      {/* Financial Overview Summary */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Financial Overview</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contributions Summary */}
          <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200">
            <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Contributions Summary
            </h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Total Expected</span>
                <span className="font-bold text-gray-900">{contributions.total.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Paid</span>
                <span className="font-bold text-green-600">{contributions.paid.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Arrears</span>
                <span className="font-bold text-red-600">{contributions.arrears.toLocaleString()} RWF</span>
              </div>
              <div className="pt-3 border-t border-green-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Payment Status</span>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full ${contributions.arrears === 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-orange-100 text-orange-700'
                    }`}>
                    {contributions.arrears === 0 ? 'Up to Date' : `${contributions.arrearsCount} Missed`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Penalties Summary */}
          <div className="p-6 bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl border border-amber-200">
            <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Penalties Summary
            </h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Expected Penalties (Calculated)</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-red-600">{penalties.expectedUnpaidPenalties.toLocaleString()} RWF</span>
                  <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full">{penalties.expectedPenaltyCount || penalties.count} periods</span>
                </div>
              </div>
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Paid Penalties (Database Records)</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-green-600">{penalties.paid.toLocaleString()} RWF</span>
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">{penalties.paidCount} payments</span>
                </div>
              </div>
              {/* {penalties.paid > 0 && (
                <div className="p-3 bg-blue-50 border-l-4 border-blue-400 rounded-lg">
                  <p className="text-xs text-blue-800">
                    <strong>Note:</strong> This shows penalty payments recorded in the database. If you haven't made any payments, this may be test data or historical records.
                  </p>
                </div>
              )} */}
              <div className="flex justify-between items-center p-3 bg-amber-100 rounded-lg border border-amber-300">
                <span className="text-sm text-amber-900 font-bold">Outstanding Balance</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-900">{Math.max(0, penalties.expectedUnpaidPenalties - penalties.paid).toLocaleString()} RWF</span>
                  <span className="text-xs px-2 py-1 bg-amber-200 text-amber-800 rounded-full">To Pay</span>
                </div>
              </div>
              <div className="pt-3 border-t border-amber-200 space-y-2">
                {/* Penalty Rates by Payout Status */}
                {(penalties.paidOutSharesCount > 0 || penalties.notPaidOutSharesCount > 0) && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Total Shares</span>
                      <span className="font-semibold text-gray-900">{penalties.shareCount}</span>
                    </div>
                    {penalties.notPaidOutSharesCount > 0 && (
                      <div className="flex justify-between items-center text-sm p-2 bg-blue-50 rounded">
                        <span className="text-gray-600">Not Paid Out ({penalties.notPaidOutSharesCount} shares)</span>
                        <span className="font-semibold text-blue-700">{penalties.lateFeeBeforePayout.toLocaleString()} RWF/period</span>
                      </div>
                    )}
                    {penalties.paidOutSharesCount > 0 && (
                      <div className="flex justify-between items-center text-sm p-2 bg-green-50 rounded">
                        <span className="text-gray-600">Paid Out ({penalties.paidOutSharesCount} shares)</span>
                        <span className="font-semibold text-green-700">{penalties.lateFeeAfterPayout.toLocaleString()} RWF/period</span>
                      </div>
                    )}
                  </>
                )}
                {penalties.penaltyBreakdown.length > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Missed Periods</span>
                    <span className="font-semibold text-red-600">{penalties.penaltyBreakdown.length} {penalties.penaltyBreakdown.length === 1 ? 'period' : 'periods'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Shares & Performance */}
          <div className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-200">
            <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Performance Overview
            </h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Contribution Rate</span>
                <span className="font-bold text-gray-900">{contributions.expectedPerContribution.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Total Records</span>
                <span className="font-bold text-gray-900">{contributions.breakdown.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-white rounded-lg">
                <span className="text-sm text-gray-700 font-medium">Late Payments</span>
                <span className="font-bold text-orange-600">{contributions.breakdown.filter(b => b.isLate).length}</span>
              </div>
              <div className="pt-3 border-t border-purple-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Overall Status</span>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full ${contributions.arrears === 0 && penalties.unpaid === 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-orange-100 text-orange-700'
                    }`}>
                    {contributions.arrears === 0 && penalties.unpaid === 0 ? 'Excellent' : 'Needs Attention'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Quick Actions</h3>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link
            href={canRequestDouble ? "/member-account/request-double" : "#"}
            className={`group flex items-center gap-3 px-8 py-4 rounded-xl font-semibold transition-all transform ${canRequestDouble
                ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:from-indigo-600 hover:to-purple-700 shadow-lg hover:shadow-2xl hover:scale-105"
                : "bg-gray-200 text-gray-500 cursor-not-allowed"
              }`}
            onClick={(e) => !canRequestDouble && e.preventDefault()}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Request Double Purchase
            {canRequestDouble && (
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )}
          </Link>
        </div>
        {!canRequestDouble && (
          <div className="mt-4 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
            <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-sm text-red-700 font-medium">
              You must pay all arrears and penalties before requesting a double purchase.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
