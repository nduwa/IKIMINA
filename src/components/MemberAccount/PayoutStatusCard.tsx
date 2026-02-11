interface PayoutSummary {
  totalShares: number
  totalProjected: number
  totalPaid: number
  totalPending: number
  sharesWithDouble: number
}

interface PayoutStatusCardProps {
  payoutSummary: PayoutSummary
}

export default function PayoutStatusCard({ payoutSummary }: PayoutStatusCardProps) {
  const allPaid = payoutSummary.totalPending === 0 && payoutSummary.totalPaid > 0
  const partiallyPaid = payoutSummary.totalPaid > 0 && payoutSummary.totalPending > 0
  const noPayout = payoutSummary.totalPaid === 0

  return (
    <div className="bg-white rounded-xl shadow-md p-4 border border-gray-200 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${
            allPaid ? 'bg-green-500' :
            partiallyPaid ? 'bg-blue-500' :
            'bg-gray-400'
          }`}>
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-gray-900">Payout Status</h3>
        </div>
        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
          allPaid ? 'bg-green-100 text-green-700' :
          partiallyPaid ? 'bg-blue-100 text-blue-700' :
          'bg-gray-100 text-gray-600'
        }`}>
          {allPaid ? '✓ Fully Paid' :
           partiallyPaid ? '⊕ Partially Paid' :
           '○ Pending'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {/* Amount Received */}
        <div className="p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
          <p className="text-xs text-green-700 font-medium mb-1">Received</p>
          <p className="text-lg font-bold text-green-600">
            {payoutSummary.totalPaid.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">RWF</p>
        </div>

        {/* Amount Pending */}
        <div className="p-3 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-lg border border-yellow-200">
          <p className="text-xs text-yellow-700 font-medium mb-1">Pending</p>
          <p className="text-lg font-bold text-yellow-600">
            {payoutSummary.totalPending.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">RWF</p>
        </div>

        {/* Total Expected */}
        <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <p className="text-xs text-blue-700 font-medium mb-1">Total</p>
          <p className="text-lg font-bold text-blue-600">
            {payoutSummary.totalProjected.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">RWF</p>
        </div>
      </div>

      {/* Progress Bar */}
      {payoutSummary.totalProjected > 0 && (
        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-medium text-gray-600">Progress</span>
            <span className="text-xs font-semibold text-gray-900">
              {((payoutSummary.totalPaid / payoutSummary.totalProjected) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                allPaid ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
                'bg-gradient-to-r from-blue-500 to-indigo-600'
              }`}
              style={{ width: `${(payoutSummary.totalPaid / payoutSummary.totalProjected) * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
