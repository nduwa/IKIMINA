"use client"

interface Share {
  id: string
  shareNumber: number
  cycle?: {
    cycleNumber: number
  }
}

interface Member {
  fullName: string
  shares: Share[]
}

interface SharesListModalProps {
  isOpen: boolean
  onClose: () => void
  member: Member | null
  activeCycle: { id: string; cycleNumber: number } | null
  payouts: any[]
}

export default function SharesListModal({
  isOpen,
  onClose,
  member,
  activeCycle,
  payouts,
}: SharesListModalProps) {
  if (!isOpen || !member) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6 shadow-2xl max-h-[80vh] overflow-y-auto">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">
          Shares for {member.fullName}
        </h3>
        <hr className="my-4"/>

        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Share Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cycle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payout Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {member.shares.map((share: any) => {
                  // Check if this share has been paid out in the active cycle
                  const payout = payouts.find((p: any) => 
                    p.share?.shareNumber === share.shareNumber && 
                    p.cycle?.id === activeCycle?.id
                  )
                  const isPaidOut = !!payout

                  return (
                    <tr key={share.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {share.shareNumber}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {share.cycle?.cycleNumber || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {isPaidOut ? (
                          payout.type === 'DOUBLE_PURCHASE' ? (
                            <span className="px-2 py-1 text-xs rounded-full bg-indigo-100 text-indigo-800 font-medium">
                              ✓ Paid Out (Double)
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 font-medium">
                              ✓ Paid Out
                            </span>
                          )
                        ) : (
                          <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800 font-medium">
                            Not Paid Out
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {payout ? new Date(payout.paidAt).toLocaleDateString() : '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
