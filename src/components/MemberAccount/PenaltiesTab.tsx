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
  expectedPenaltyCount: number
  penaltyBreakdown: PenaltyBreakdownItem[]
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

interface PenaltiesTabProps {
  penalties: PenaltySummary
}

export default function PenaltiesTab({ penalties }: PenaltiesTabProps) {
  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">Penalties Breakdown</h3>
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-semibold">{penalties.expectedPenaltyCount || penalties.count}</span> penalty periods ({penalties.expectedPenaltyCount || penalties.unpaidCount} unpaid)
        </div>
      </div>

      {/* Penalty Formula Info */}
      <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-400 rounded-lg">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-900 mb-1">Cumulative Penalty Calculation</p>
            <p className="text-xs text-blue-800">
              Penalties accumulate for each missing week: <code className="bg-blue-100 px-1.5 py-0.5 rounded text-xs">penalty += (currentWeek - weekMissed) × rate × shares</code>
            </p>
            <p className="text-xs text-blue-700 mt-1">
              Weeks missed earlier accumulate more penalties. Current week: <strong>{penalties.weeksOrMonthsElapsed}</strong>, Rate: <strong>{penalties.penaltyRate.toLocaleString()} RWF</strong>, Your shares: <strong>{penalties.shareCount}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl shadow-md border border-purple-200">
          <p className="text-sm text-purple-700 font-medium mb-2">Total Expected Penalties</p>
          <p className="text-2xl font-bold text-purple-900">{penalties.expectedUnpaidPenalties.toLocaleString()} RWF</p>
          <p className="text-xs text-purple-600 mt-1">{penalties.expectedPenaltyCount || penalties.count} penalty periods</p>
        </div>
        <div className="p-6 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl shadow-md border border-blue-200">
          <p className="text-sm text-blue-700 font-medium mb-2">Calculation Details</p>
          <p className="text-2xl font-bold text-blue-900">{penalties.penaltyBreakdown.length} Missed</p>
          <p className="text-xs text-blue-600 mt-1">Week {penalties.weeksOrMonthsElapsed} • Rate: {penalties.penaltyRate.toLocaleString()} RWF • {penalties.shareCount} shares</p>
        </div>
      </div>

      {/* Expected vs Actual Penalties Warning */}
      {penalties.expectedUnpaidPenalties > penalties.unpaid && (
        <div className="mb-8 p-4 bg-orange-50 border border-orange-300 rounded-xl">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-orange-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1">
              <p className="font-semibold text-orange-900 mb-2">Automatic Penalties May Apply</p>
              <p className="text-sm text-orange-700 mb-3">
                <span className="font-bold">⚠️ Penalty of {(penalties.expectedUnpaidPenalties - penalties.unpaid).toLocaleString()} RWF will be applied</span>
              </p>
              <p className="text-xs text-orange-700 mb-2">
                <strong>Cumulative Penalty Formula:</strong> For each missing week <em>i</em>: penalty += (currentWeek - <em>i</em>) × {penalties.penaltyRate.toLocaleString()} RWF × {penalties.shareCount} {penalties.shareCount === 1 ? 'share' : 'shares'}
              </p>
              <p className="text-xs text-orange-600 mb-1">
                Current Week: {penalties.weeksOrMonthsElapsed} | Expected Total: {penalties.expectedUnpaidPenalties.toLocaleString()} RWF
              </p>
              <p className="text-xs text-orange-600">
                Recorded unpaid: {penalties.unpaid.toLocaleString()} RWF | Gap to apply: {(penalties.expectedUnpaidPenalties - penalties.unpaid).toLocaleString()} RWF
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Penalty Calculation Breakdown */}
      {penalties.penaltyBreakdown.length > 0 && (
        <div className="mb-8">
          <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Penalties Breakdown (Formula Applied)
          </h4>
          <div className="overflow-x-auto rounded-xl border border-purple-200 shadow-md">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-purple-50 to-indigo-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Week/Month #</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Periods Late</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Penalty/Share</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Your Shares</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Total Penalty</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {penalties.penaltyBreakdown.map((item, idx) => (
                  <tr key={idx} className={`${idx % 2 === 0 ? "bg-white" : "bg-purple-50/30"} hover:bg-purple-100/30 transition-colors`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-bold text-purple-700">Period {item.period}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1.5 text-sm font-semibold bg-orange-100 text-orange-800 rounded-full">
                        {item.periodsLate} {item.periodsLate === 1 ? 'period' : 'periods'} late
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-gray-900 font-semibold">
                        {item.penaltyPerShare.toLocaleString()} RWF
                      </span>
                      <span className="text-xs text-gray-500 ml-2">
                        ({item.periodsLate} × {penalties.penaltyRate.toLocaleString()})
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-bold text-indigo-600">{item.shares}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-lg font-bold text-red-600">
                        {item.totalPenalty.toLocaleString()} RWF
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-gradient-to-r from-purple-100 to-indigo-100 font-bold">
                  <td colSpan={4} className="px-6 py-4 text-right text-gray-900 uppercase text-sm">
                    Total Expected Penalties:
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-xl font-bold text-red-700">
                      {penalties.expectedUnpaidPenalties.toLocaleString()} RWF
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed Penalties Table */}
      {penalties.details.length > 0 ? (
        <div>
          <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
            Detailed Penalty Records
          </h4>
          <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-md">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Reason</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Paid Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {penalties.details.map((penalty, idx) => {
                  const typeLabels: Record<string, { label: string; color: string }> = {
                    LATE_CONTRIBUTION: { label: 'Late Contribution', color: 'bg-orange-100 text-orange-800 border-orange-300' },
                    MISSED_CONTRIBUTION: { label: 'Missed Contribution', color: 'bg-red-100 text-red-800 border-red-300' },
                    LATE_LOAN_REPAYMENT: { label: 'Late Loan', color: 'bg-purple-100 text-purple-800 border-purple-300' },
                    MANUAL: { label: 'Manual', color: 'bg-gray-100 text-gray-800 border-gray-300' },
                  }
                  
                  const typeLabel = typeLabels[penalty.penaltyType] || { 
                    label: penalty.penaltyType.replace(/_/g, ' '), 
                    color: 'bg-amber-100 text-amber-800 border-amber-300' 
                  }

                  return (
                    <tr key={penalty.id} className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"} hover:bg-amber-50/30 transition-colors`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${typeLabel.color}`}>
                          {typeLabel.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <p className="text-sm text-gray-700 font-medium line-clamp-2" title={penalty.reason}>
                            {penalty.reason}
                          </p>
                          {penalty.isAutoCalculated && (
                            <span className="inline-flex items-center gap-1 mt-1 text-xs text-gray-500">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                              </svg>
                              Auto-calculated
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-bold text-gray-900 text-base">
                          {penalty.amount.toLocaleString()} RWF
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {penalty.isPaid ? (
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 rounded-full border border-green-300">
                              ✓ Paid
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-red-100 to-rose-100 text-red-700 rounded-full border border-red-300">
                              ✗ Unpaid
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">
                          <div className="text-gray-900 font-medium">
                            {new Date(penalty.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                          <div className="text-gray-500 text-xs">
                            {new Date(penalty.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {penalty.paidAt ? (
                          <div className="text-sm">
                            <div className="text-green-700 font-medium">
                              {new Date(penalty.paidAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </div>
                            <div className="text-green-600 text-xs">
                              {new Date(penalty.paidAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-12">
          <svg className="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 text-lg font-medium">No penalties recorded.</p>
          <p className="text-gray-400 text-sm mt-2">Great job! Keep it up!</p>
        </div>
      )}
    </div>
  )
}
