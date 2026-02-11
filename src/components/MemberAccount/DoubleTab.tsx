import Link from "next/link"

interface DoubleRequest {
  id: string
  shareNumber: number
  status: string
  rateName: string
  rateAmount: number
  cost: number
  requestedAt: string
}

interface DoubleTabProps {
  doubleRequests: DoubleRequest[]
  canRequestDouble: boolean
}

export default function DoubleTab({ doubleRequests, canRequestDouble }: DoubleTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-200">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">Double Purchase Requests</h3>
          </div>
          {canRequestDouble && (
            <Link
              href="/member-account/request-double"
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:from-indigo-600 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all transform hover:scale-105 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Request
            </Link>
          )}
        </div>

        {doubleRequests.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-20 h-20 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <p className="text-gray-500 text-lg font-medium">No double purchase requests.</p>
            <p className="text-gray-400 text-sm mt-2">Make your first request to see it appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Share #</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Requested Amount</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Rate</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Requested</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {doubleRequests.map((req, idx) => (
                  <tr key={req.id} className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"} hover:bg-purple-50/30 transition-colors`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-bold text-purple-600">#{req.shareNumber}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-indigo-700">{req.cost.toLocaleString()} RWF</td>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-700">{req.rateName || 'Pending'}</td>
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-900">{req.rateAmount > 0 ? req.rateAmount.toLocaleString() + ' RWF' : '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${req.status === "APPROVED" ? "bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 border-green-300" :
                          req.status === "PENDING" ? "bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-700 border-yellow-300" :
                            req.status === "REJECTED" ? "bg-gradient-to-r from-red-100 to-rose-100 text-red-700 border-red-300" :
                              "bg-gray-100 text-gray-600 border-gray-200"
                        }`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(req.requestedAt).toLocaleDateString()}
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
