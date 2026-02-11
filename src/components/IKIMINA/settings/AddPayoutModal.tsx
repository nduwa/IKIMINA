import React from 'react'

interface AddPayoutModalProps {
  show: boolean
  onClose: () => void
  payoutAmounts: any[]
  newPayoutAmount: number
  setNewPayoutAmount: (amount: number) => void
  newPayoutDescription: string
  setNewPayoutDescription: (description: string) => void
  loading: boolean
  handleAddPayoutAmount: () => void
}

export const AddPayoutModal: React.FC<AddPayoutModalProps> = ({
  show,
  onClose,
  payoutAmounts,
  newPayoutAmount,
  setNewPayoutAmount,
  newPayoutDescription,
  setNewPayoutDescription,
  loading,
  handleAddPayoutAmount,
}) => {
  if (!show) return null

  const handleClose = () => {
    onClose()
    setNewPayoutAmount(0)
    setNewPayoutDescription('')
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-900">Add Payout Amount</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount (RWF) *
            </label>
            <input
              type="number"
              value={newPayoutAmount || ''}
              onChange={(e) => setNewPayoutAmount(Number(e.target.value) || 0)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
              placeholder="Enter amount"
              min="0"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <input
              type="text"
              value={newPayoutDescription}
              onChange={(e) => setNewPayoutDescription(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
              placeholder="e.g., Standard payout, Special bonus, etc."
            />
          </div>

          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
            <p className="text-sm text-indigo-800">
              {payoutAmounts.length === 0 
                ? 'This will be set as the active payout amount for the current cycle.'
                : 'You can set this as active after creation.'}
            </p>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={handleAddPayoutAmount}
            disabled={loading || newPayoutAmount <= 0}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Adding...' : 'Add Amount'}
          </button>
        </div>
      </div>
    </div>
  )
}
