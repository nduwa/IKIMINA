import React from 'react'

interface PayoutAmount {
  id: string
  amount: number
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  ikiminaId: string
}

export interface PayoutSettingsProps {
  payoutAmounts: PayoutAmount[]
  setShowAddPayoutModal: (show: boolean) => void
  loading: boolean
  handleSetActivePayoutAmount: (id: string) => Promise<void>
  handleDeletePayoutAmount: (id: string) => Promise<void>
  payoutRules: string
  setPayoutRules: (rules: string) => void
  isEditMode: boolean
  setIsEditMode: (mode: boolean) => void
  handleSaveSettings: () => Promise<void>
}

export const PayoutSettings: React.FC<PayoutSettingsProps> = ({
  payoutAmounts,
  setShowAddPayoutModal,
  loading,
  handleSetActivePayoutAmount,
  handleDeletePayoutAmount,
  payoutRules,
  setPayoutRules,
  isEditMode,
  setIsEditMode,
  handleSaveSettings,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Payout Settings</h2>
          <p className="text-sm text-gray-600 mb-6">
            Manage multiple payout amounts and select one for the current cycle
          </p>
        </div>
        <button
          onClick={() => setShowAddPayoutModal(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Payout Amount
        </button>
      </div>

      {/* Payout Amounts List */}
      {payoutAmounts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {payoutAmounts.map((payout) => (
            <div
              key={payout.id}
              className={`relative bg-white rounded-lg p-5 shadow-sm border-2 transition-all ${
                payout.isActive
                  ? 'border-green-500 shadow-green-100'
                  : 'border-gray-200 hover:border-indigo-300'
              }`}
            >
              {payout.isActive && (
                <div className="absolute top-3 right-3">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Active
                  </span>
                </div>
              )}
              
              <div className="mt-2">
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {payout.amount.toLocaleString()} <span className="text-lg text-gray-600">RWF</span>
                </div>
                {payout.description && (
                  <p className="text-sm text-gray-600 mb-3">{payout.description}</p>
                )}
                <p className="text-xs text-gray-400">
                  Created {new Date(payout.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="mt-4 flex gap-2">
                {!payout.isActive && (
                  <button
                    onClick={() => handleSetActivePayoutAmount(payout.id)}
                    disabled={loading}
                    className="flex-1 px-3 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 disabled:bg-gray-400"
                  >
                    Set as Active
                  </button>
                )}
                {!payout.isActive && (
                  <button
                    onClick={() => handleDeletePayoutAmount(payout.id)}
                    disabled={loading}
                    className="px-3 py-2 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200 disabled:bg-gray-200"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 mb-4">No payout amounts configured yet</p>
          <button
            onClick={() => setShowAddPayoutModal(true)}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Add Your First Payout Amount
          </button>
        </div>
      )}

      {/* Payout Rules Section */}
      <div className="border-t pt-6 mt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Payout Rules & Description</h3>
        
        {!isEditMode && payoutRules && (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex justify-between items-start mb-2">
              <h4 className="text-sm font-medium text-gray-700">Current Rules</h4>
              <button
                onClick={() => setIsEditMode(true)}
                className="text-indigo-600 hover:text-indigo-700 text-sm flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </button>
            </div>
            <div className="text-sm text-gray-700 whitespace-pre-wrap">{payoutRules}</div>
          </div>
        )}

        {!isEditMode && !payoutRules && (
          <div className="text-center py-6 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-gray-500 mb-3">No payout rules defined yet</p>
            <button
              onClick={() => setIsEditMode(true)}
              className="text-indigo-600 hover:text-indigo-700 text-sm"
            >
              Add Payout Rules
            </button>
          </div>
        )}

        {isEditMode && (
          <div className="space-y-4">
            <textarea
              value={payoutRules}
              onChange={(e) => setPayoutRules(e.target.value)}
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
              placeholder="Describe the payout rules, rotation order, eligibility criteria, and any special conditions..."
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsEditMode(false)}
                disabled={loading}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSettings}
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400"
              >
                {loading ? "Saving..." : "Save Rules"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
