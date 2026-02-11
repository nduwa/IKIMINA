interface ContributionBreakdown {
  id: string
  shareNumber: number
  amount: number
  arrears: number
  isLate: boolean
  paidAt: string
  weekNumber: number | null
  cycleName: string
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

interface PenaltySummary {
  expectedUnpaidPenalties: number
}

interface ContributionsTabProps {
  contributions: ContributionSummary
  penalties: PenaltySummary
}

export default function ContributionsTab({ contributions, penalties }: ContributionsTabProps) {
  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">Contribution Breakdown</h3>
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-semibold">{contributions.totalShares}</span> shares × <span className="font-semibold">{contributions.expectedPerContribution.toLocaleString()}</span> RWF
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl shadow-md border border-gray-200">
          <p className="text-sm text-gray-600 font-medium mb-2">Total Expected (RWF)</p>
          <p className="text-2xl font-bold text-gray-900">{contributions.total.toLocaleString()} </p>
        </div>
        <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl shadow-md border border-green-200">
          <p className="text-sm text-green-700 font-medium mb-2">Paid (RWF)</p>
          <p className="text-2xl font-bold text-green-600">{contributions.paid.toLocaleString()} </p>
        </div>
        <div className="p-6 bg-gradient-to-br from-red-50 to-rose-50 rounded-xl shadow-md border border-red-200">
          <p className="text-sm text-red-700 font-medium mb-2">Arrears (RWF)</p>
          <p className="text-2xl font-bold text-red-600">{contributions.arrears.toLocaleString()} </p>
          <span className="text-xs text-red-500 block">{contributions.arrearsCount} missed</span>
        </div>
        <div className="p-6 bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl shadow-md border border-amber-200">
          <p className="text-sm text-amber-700 font-medium mb-2">Expected Penalty (RWF)</p>
          <p className="text-2xl font-bold text-amber-600">{penalties.expectedUnpaidPenalties.toLocaleString()} </p>
          <span className="text-xs text-amber-600 block">Cumulative: Each missed week accumulates penalties</span>
        </div>
      </div>

      {/* Detailed Breakdown Table */}
      {contributions.breakdown.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Member / Share</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Week</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Total Amount (RWF)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {contributions.breakdown.map((item, idx) => (
                <tr key={item.id} className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"} hover:bg-green-50/30 transition-colors`}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {new Date(item.paidAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-indigo-600">Share #{item.shareNumber}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {item.weekNumber ? `Week ${item.weekNumber}` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-900">
                    {item.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-12">
          <svg className="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 text-lg font-medium">No contributions recorded yet.</p>
          <p className="text-gray-400 text-sm mt-2">Your payment history will appear here.</p>
        </div>
      )}
    </div>
  )
}
