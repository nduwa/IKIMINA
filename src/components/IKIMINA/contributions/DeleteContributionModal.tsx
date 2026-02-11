"use client"

interface DeleteContributionModalProps {
  isOpen: boolean
  onClose: () => void
  onDelete: () => void
  loading: boolean
  contributionCount: number
  deleteReason: string
  setDeleteReason: (reason: string) => void
}

export default function DeleteContributionModal({
  isOpen,
  onClose,
  onDelete,
  loading,
  contributionCount,
  deleteReason,
  setDeleteReason,
}: DeleteContributionModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">
          Delete Contribution
        </h3>
        <hr className="my-4"/>

        <div className="space-y-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800">
              <strong>Warning:</strong> You are about to delete {contributionCount} contribution(s). This action cannot be undone.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Deletion Reason *
            </label>
            <textarea
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              rows={4}
              className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="Enter reason for deleting this contribution..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={onDelete}
            disabled={!deleteReason.trim() || loading}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? "Deleting..." : 'Delete Contribution'}
          </button>
        </div>
      </div>
    </div>
  )
}
