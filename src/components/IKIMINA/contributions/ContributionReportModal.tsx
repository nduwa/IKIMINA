"use client"

interface ContributionReportSummary {
  totalContributions: number
  onTimeContributions: number
  lateContributions: number
  totalAmount: number
  onTimeAmount: number
  lateAmount: number
  totalArrears: number
  totalPenalties: number
  totalPenaltiesDue: number
}

interface MemberBreakdown {
  memberName: string
  totalContributions: number
  onTimeCount: number
  lateCount: number
  weeks: number
  totalAmount: number
  totalArrears: number
  totalPenalties: number
  totalPenaltiesDue: number
  shares: number
}

interface ContributionReport {
  summary: ContributionReportSummary
  memberBreakdown: MemberBreakdown[]
}

interface ContributionReportModalProps {
  isOpen: boolean
  onClose: () => void
  report: ContributionReport
  activeCycle: { cycleNumber: number } | null
  onPrint: () => void
  onExportExcel: () => void
}

export default function ContributionReportModal({
  isOpen,
  onClose,
  report,
  activeCycle,
  onPrint,
  onExportExcel,
}: ContributionReportModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6 rounded-t-2xl z-10">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-2xl font-bold mb-1">Contribution Report</h3>
              <p className="text-gray-100 text-sm">Cycle {activeCycle?.cycleNumber || 'N/A'} • {new Date().toLocaleDateString()}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Summary Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl p-4 border-2 border-gray-200">
              <div className="text-xs text-gray-500 uppercase mb-1">Total Contributions</div>
              <div className="text-2xl font-bold text-gray-900">{report.summary.totalContributions}</div>
            </div>
            <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
              <div className="text-xs text-green-700 uppercase mb-1">On-Time</div>
              <div className="text-2xl font-bold text-green-900">{report.summary.onTimeContributions}</div>
            </div>
            <div className="bg-red-50 rounded-xl p-4 border-2 border-red-200">
              <div className="text-xs text-red-700 uppercase mb-1">Late</div>
              <div className="text-2xl font-bold text-red-900">{report.summary.lateContributions}</div>
            </div>
            <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
              <div className="text-xs text-green-700 uppercase mb-1">Penalties Paid</div>
              <div className="text-2xl font-bold text-green-900">{report.summary.totalPenalties.toLocaleString()} RWF</div>
            </div>
            <div className="bg-red-50 rounded-xl p-4 border-2 border-red-200">
              <div className="text-xs text-red-700 uppercase mb-1">Penalties Due</div>
              <div className="text-2xl font-bold text-red-900">{report.summary.totalPenaltiesDue.toLocaleString()} RWF</div>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
            <h4 className="font-semibold text-gray-800 mb-3 text-lg">Financial Summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div>
                <div className="text-xs text-gray-600 mb-1">Total Amount</div>
                <div className="text-lg font-bold text-gray-900">{report.summary.totalAmount.toLocaleString()} RWF</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">On-Time</div>
                <div className="text-lg font-bold text-green-700">{report.summary.onTimeAmount.toLocaleString()} RWF</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Late</div>
                <div className="text-lg font-bold text-red-700">{report.summary.lateAmount.toLocaleString()} RWF</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Total Arrears</div>
                <div className="text-lg font-bold text-orange-700">{report.summary.totalArrears.toLocaleString()} RWF</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Penalties Paid</div>
                <div className="text-lg font-bold text-green-700">{report.summary.totalPenalties.toLocaleString()} RWF</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Penalties Due</div>
                <div className="text-lg font-bold text-red-700">{report.summary.totalPenaltiesDue.toLocaleString()} RWF</div>
              </div>
            </div>
          </div>

          {/* Member Breakdown Table */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-3 text-lg">Member Breakdown</h4>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Member Name</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Total</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">On-Time</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Late</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Weeks</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Total Amount (RWF)</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Arrears (RWF)</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Penalties Paid (RWF)</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Penalties Due (RWF)</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Shares</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {report.memberBreakdown.map((member, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{member.memberName}</td>
                      <td className="px-4 py-3 text-sm text-center font-bold text-gray-900">{member.totalContributions}</td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                          {member.onTimeCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          {member.lateCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {member.weeks}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                        {member.totalAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-orange-700">
                        {member.totalArrears.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-green-700">
                        {member.totalPenalties.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-red-700">
                        {member.totalPenaltiesDue.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                        {member.shares}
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
              {report.summary.totalContributions} total contributions • {report.summary.totalAmount.toLocaleString()} RWF total amount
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print
              </button>
              <button
                onClick={onExportExcel}
                className="px-5 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all flex items-center gap-2 font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export Excel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
