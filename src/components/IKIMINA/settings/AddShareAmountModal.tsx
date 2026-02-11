import React from 'react'

interface AddShareAmountModalProps {
  show: boolean
  onClose: () => void
  shareAmounts: any[]
  newShareAmount: number
  setNewShareAmount: (amount: number) => void
  newShareDescription: string
  setNewShareDescription: (description: string) => void
  loading: boolean
  handleAddShareAmount: () => void
}

export const AddShareAmountModal: React.FC<AddShareAmountModalProps> = ({
  show,
  onClose,
  shareAmounts,
  newShareAmount,
  setNewShareAmount,
  newShareDescription,
  setNewShareDescription,
  loading,
  handleAddShareAmount,
}) => {
  if (!show) return null

  const handleClose = () => {
    onClose()
    setNewShareAmount(0)
    setNewShareDescription('')
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-purple-600 via-purple-500 to-purple-600 flex items-center justify-center">
            <span className="text-white text-xl">💎</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">Add Share Amount</h3>
            <p className="text-sm text-gray-500">Create a new share amount option</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount (RWF) *
            </label>
            <input
              type="number"
              value={newShareAmount || ''}
              onChange={(e) => setNewShareAmount(Number(e.target.value))}
              placeholder="e.g., 10000"
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-gray-900"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              value={newShareDescription}
              onChange={(e) => setNewShareDescription(e.target.value)}
              placeholder="e.g., Standard share amount"
              rows={3}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-gray-900 resize-none"
              disabled={loading}
            />
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
            <p className="text-sm text-purple-800">
              {shareAmounts.length === 0 
                ? 'This will be set as the default share amount for new members.'
                : 'You can set this as default after creation.'}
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
            onClick={handleAddShareAmount}
            disabled={loading || newShareAmount <= 0}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Adding...' : 'Add Share Amount'}
          </button>
        </div>
      </div>
    </div>
  )
}
