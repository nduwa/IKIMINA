import PayoutStatusCard from "./PayoutStatusCard"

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

interface PayoutSummary {
  totalShares: number
  totalProjected: number
  totalPaid: number
  totalPending: number
  sharesWithDouble: number
}

interface PayoutsTabProps {
  payoutSchedule: PayoutScheduleItem[]
  payoutSummary: PayoutSummary
}

export default function PayoutsTab({ payoutSchedule, payoutSummary }: PayoutsTabProps) {
  return (
    <div>
      {/* Payout Status Card */}
      <PayoutStatusCard payoutSummary={payoutSummary} />

      {/* Payout Schedule Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">Payout Schedule</h3>
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-semibold">{payoutSummary.totalShares}</span> shares ({payoutSummary.sharesWithDouble} with double)
        </div>
      </div>

      {/* Summary Cards */}
      {payoutSchedule.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-md border border-blue-200">
            <p className="text-sm text-blue-700 font-medium mb-2">Total Projected</p>
            <p className="text-2xl font-bold text-blue-600">{payoutSummary.totalProjected.toLocaleString()} RWF</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl shadow-md border border-green-200">
            <p className="text-sm text-green-700 font-medium mb-2">Paid Out</p>
            <p className="text-2xl font-bold text-green-600">{payoutSummary.totalPaid.toLocaleString()} RWF</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-xl shadow-md border border-yellow-200">
            <p className="text-sm text-yellow-700 font-medium mb-2">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{payoutSummary.totalPending.toLocaleString()} RWF</p>
          </div>
        </div>
      )}

      {payoutSchedule.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-500 text-lg font-medium">No shares assigned.</p>
          <p className="text-gray-400 text-sm mt-2">Your shares will appear here when assigned.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Share #</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Week</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Base Amount</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Double Amount</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Total Amount</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {payoutSchedule.map((item, idx) => (
                <tr key={item.shareId} className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"} hover:bg-indigo-50/30 transition-colors`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-bold text-indigo-600">#{item.shareNumber}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-700">Week {item.payoutWeek}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">{item.payoutDate}</td>
                  <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-900">
                    {item.baseAmount.toLocaleString()} RWF
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-semibold text-purple-600">
                    {item.hasDouble ? `+${item.doubleAmount.toLocaleString()} RWF` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-bold text-blue-600">
                    {item.projectedAmount.toLocaleString()} RWF
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.status === "PAID" ? (
                      <span className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 rounded-full border border-green-300">
                        Paid {item.paidAt && `(${item.paidAt})`}
                      </span>
                    ) : (
                      <span className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-700 rounded-full border border-yellow-300">Pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </div>
  )
}
