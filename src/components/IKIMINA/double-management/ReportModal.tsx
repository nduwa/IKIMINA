"use client"

interface Member {
  id: string
  fullName: string
  phone: string
  email?: string
}

interface MemberStat {
  member: Member
  totalRequests: number
  pending: number
  approved: number
  rejected: number
  paidOut: number
  totalCost: number
  paidAmount: number
  doubleRateAmount: number
  shares: number[]
}

interface ReportSummary {
  totalRequests: number
  pendingRequests: number
  approvedRequests: number
  rejectedRequests: number
  totalCost: number
  approvedCost: number
  pendingCost: number
  rejectedCost: number
  paidAmount: number
  unpaidApprovedAmount: number
  totalDoubleRateAmount: number
  paidDoubleRateAmount: number
  paidRequestsCount: number
  unpaidApprovedRequestsCount: number
}

interface ReportData {
  summary: ReportSummary
  memberStats: MemberStat[]
  requests: any[]
}

interface ReportModalProps {
  isOpen: boolean
  onClose: () => void
  report: ReportData | null
  activeCycle: { id: string; cycleNumber: number } | null
  onPrint: () => void
  onExportCSV: () => void
}

export default function ReportModal({
  isOpen,
  onClose,
  report,
  activeCycle,
  onPrint,
  onExportCSV
}: ReportModalProps) {
  if (!isOpen || !report) return null

  const todayDate = new Date().toLocaleDateString('en-RW', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-start justify-center p-4 sm:p-6">
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-2xl w-full max-w-6xl mx-auto my-8 relative">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-4 rounded-t-2xl border-b border-gray-800 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">Double Purchase Report</h2>
            <p className="text-gray-100 text-sm mt-1">{todayDate}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 shadow-lg border-2 border-blue-300">
              <div className="text-2xl font-extrabold text-blue-900">{report.summary.totalRequests}</div>
              <div className="text-blue-800 text-sm font-bold mt-1">Total Requests</div>
            </div>
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-4 shadow-lg border-2 border-indigo-300">
              <div className="text-2xl font-extrabold text-indigo-900">{report.summary.totalCost.toLocaleString()} </div>
              <div className="text-indigo-800 text-sm font-bold mt-1">Total Cost (RWF)</div>
            </div>
            <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-4 shadow-lg border-2 border-teal-300">
              <div className="text-2xl font-extrabold text-teal-900">{report.summary.totalDoubleRateAmount.toLocaleString()} </div>
              <div className="text-teal-800 text-sm font-bold mt-1">Total Double Rate (RWF)</div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 shadow-lg border-2 border-green-300">
              <div className="text-2xl font-extrabold text-green-900">{report.summary.paidAmount.toLocaleString()} </div>
              <div className="text-green-800 text-sm font-bold mt-1">Total Paid (RWF)</div>
            </div>
          </div>

          {/* Member Statistics Table */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Member Statistics</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-gray-100 to-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Member</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Requests</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Pending</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Approved</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Rejected</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Paid Out</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total Cost</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Double Rate</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Paid Amount</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Shares</th>
                  </tr>
                </thead>
                <tbody>
                  {report.memberStats.map((stat, index) => (
                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {stat.member.fullName}
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-bold text-gray-900">
                        {stat.totalRequests}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                          {stat.pending}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                          {stat.approved}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                          {stat.rejected}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                          {stat.paidOut}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                        {stat.totalCost.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-blue-700">
                        {stat.doubleRateAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-teal-700">
                        {stat.paidAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                        {stat.shares.length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              {report.summary.totalRequests} total requests • {report.summary.totalCost.toLocaleString()} RWF total cost
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Close
              </button>
              <button
                onClick={onPrint}
                className="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md transition-all flex items-center gap-2 font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Print Report
              </button>
              <button
                onClick={() => {
                  onExportCSV()
                  onClose()
                }}
                className="px-5 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all flex items-center gap-2 font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
