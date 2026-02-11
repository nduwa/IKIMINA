import React from 'react'

interface ShareAmount {
  id: string
  amount: number
  description?: string
  isDefault: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
  ikiminaId: string
}

export interface ShareAmountsSettingsProps {
  shareAmounts: ShareAmount[]
  loading: boolean
  setShowAddShareAmountModal: (show: boolean) => void
  handleSetDefaultShareAmount: (id: string) => Promise<void>
  handleToggleShareAmountStatus: (id: string, currentStatus: boolean) => Promise<void>
  handleDeleteShareAmount: (id: string) => Promise<void>
}

export const ShareAmountsSettings: React.FC<ShareAmountsSettingsProps> = ({
  shareAmounts,
  loading,
  setShowAddShareAmountModal,
  handleSetDefaultShareAmount,
  handleToggleShareAmountStatus,
  handleDeleteShareAmount,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Member Share Amounts</h2>
            <p className="text-sm text-gray-600">
              Configure different share amount options that members can select or be assigned
            </p>
          </div>
        </div>
      </div>

      {/* Share Amounts List */}
      {shareAmounts.length > 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-md">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Configured Share Amounts
            </h3>
            <button
              onClick={() => setShowAddShareAmountModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all font-semibold"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Amount
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {shareAmounts.map((shareAmount) => (
              <div
                key={shareAmount.id}
                className={`rounded-xl p-5 border-2 transition-all ${
                  shareAmount.isDefault
                    ? 'bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-300 shadow-lg'
                    : shareAmount.isActive
                    ? 'bg-white border-gray-200 shadow-md hover:shadow-lg'
                    : 'bg-gray-50 border-gray-300 opacity-60'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">
                      {shareAmount.amount.toLocaleString()} RWF
                    </div>
                    {shareAmount.description && (
                      <p className="text-sm text-gray-600">{shareAmount.description}</p>
                    )}
                  </div>
                  {shareAmount.isDefault && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-sm">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      Default
                    </span>
                  )}
                  {!shareAmount.isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-600">
                      Inactive
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  {!shareAmount.isDefault && shareAmount.isActive && (
                    <button
                      onClick={() => handleSetDefaultShareAmount(shareAmount.id)}
                      disabled={loading}
                      className="flex-1 px-3 py-2 text-xs bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors font-semibold disabled:opacity-50"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={() => handleToggleShareAmountStatus(shareAmount.id, shareAmount.isActive)}
                    disabled={loading || shareAmount.isDefault}
                    className={`flex-1 px-3 py-2 text-xs rounded-lg transition-colors font-semibold disabled:opacity-50 ${
                      shareAmount.isActive
                        ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {shareAmount.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  {!shareAmount.isDefault && (
                    <button
                      onClick={() => handleDeleteShareAmount(shareAmount.id)}
                      disabled={loading}
                      className="px-3 py-2 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-semibold disabled:opacity-50"
                    >
                      Delete
                    </button>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="text-xs text-gray-500">
                    Created: {new Date(shareAmount.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-dashed border-gray-300">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 mb-6 font-medium text-lg">No share amounts configured yet</p>
          <button
            onClick={() => setShowAddShareAmountModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-semibold inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add First Share Amount
          </button>
        </div>
      )}
    </div>
  )
}
