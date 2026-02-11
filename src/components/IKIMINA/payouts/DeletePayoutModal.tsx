"use client"

interface Member {
  id: string
  fullName: string
  phone: string
}

interface Season {
  id: string
  name: string
}

interface Share {
  id: string
  shareNumber: number
  member: Member | null
  season: Season | null
}

interface PayoutToDelete {
  id: string
  share: Share
  amount: number
}

interface DeletePayoutModalProps {
  showModal: boolean
  onClose: () => void
  payoutToDelete: PayoutToDelete | null
  deleteReason: string
  onDeleteReasonChange: (value: string) => void
  loading: boolean
  onConfirmDelete: () => void
}

export default function DeletePayoutModal({
  showModal,
  onClose,
  payoutToDelete,
  deleteReason,
  onDeleteReasonChange,
  loading,
  onConfirmDelete,
}: DeletePayoutModalProps) {
  if (!showModal || !payoutToDelete) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">
          Delete Payout
        </h3>
        <hr className="my-4"/>

        <div className="space-y-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-red-800 mb-1">
                  Warning: This action cannot be undone
                </p>
                <p className="text-sm text-red-700">
                  You are about to delete this payout record permanently.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Payout Details:</h4>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Share Number:</span>
                <span className="font-medium text-gray-900">#{payoutToDelete.share.shareNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Member:</span>
                <span className="font-medium text-gray-900">{payoutToDelete.share.member?.fullName || "Unassigned"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-medium text-gray-900">{payoutToDelete.amount.toLocaleString()} RWF</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Deletion Reason *
            </label>
            <textarea
              value={deleteReason}
              onChange={(e) => onDeleteReasonChange(e.target.value)}
              rows={4}
              className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="Enter reason for deleting this payout..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirmDelete}
            disabled={!deleteReason.trim() || loading}
            className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Deleting...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete Payout
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
