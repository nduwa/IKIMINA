interface PayoutSummary {
  totalShares: number
  totalProjected: number
  totalPaid: number
  totalPending: number
  sharesWithDouble: number
}

interface PayoutSummaryCardProps {
  payoutSummary: PayoutSummary
}

export default function PayoutSummaryCard({ payoutSummary }: PayoutSummaryCardProps) {
  return (
    <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
      <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        Payout Summary
      </h4>
      <div className="space-y-3">
        <div className="flex justify-between items-center p-3 bg-white rounded-lg">
          <span className="text-sm text-gray-700 font-medium">Total Shares</span>
          <span className="font-bold text-gray-900">{payoutSummary.totalShares}</span>
        </div>
        <div className="flex justify-between items-center p-3 bg-white rounded-lg">
          <span className="text-sm text-gray-700 font-medium">With Double</span>
          <span className="font-bold text-purple-600">{payoutSummary.sharesWithDouble}</span>
        </div>
        <div className="flex justify-between items-center p-3 bg-white rounded-lg">
          <span className="text-sm text-gray-700 font-medium">Total Projected</span>
          <span className="font-bold text-blue-600">{payoutSummary.totalProjected.toLocaleString()} RWF</span>
        </div>
        <div className="pt-3 border-t border-blue-200 space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600">Paid Out</span>
            <span className="font-semibold text-green-600">{payoutSummary.totalPaid.toLocaleString()} RWF</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600">Pending</span>
            <span className="font-semibold text-yellow-600">{payoutSummary.totalPending.toLocaleString()} RWF</span>
          </div>
        </div>
      </div>
    </div>
  )
}
