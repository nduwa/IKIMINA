import React from 'react'

export interface DoublePurchaseSettingsProps {
  doublePurchaseEnabled: boolean
  setDoublePurchaseEnabled: (enabled: boolean) => void
  doublePurchaseRates: { name: string; amount: number }[]
  setDoublePurchaseRates: (rates: { name: string; amount: number }[]) => void
  doublePurchaseRules: string
  setDoublePurchaseRules: (rules: string) => void
  isEditMode: boolean
  setIsEditMode: (mode: boolean) => void
  loading: boolean
  handleSaveSettings: () => Promise<void>
}

export const DoublePurchaseSettings: React.FC<DoublePurchaseSettingsProps> = ({
  doublePurchaseEnabled,
  setDoublePurchaseEnabled,
  doublePurchaseRates,
  setDoublePurchaseRates,
  doublePurchaseRules,
  setDoublePurchaseRules,
  isEditMode,
  setIsEditMode,
  loading,
  handleSaveSettings,
}) => {
  const [newRateName, setNewRateName] = React.useState<string>("")
  const [newRateAmount, setNewRateAmount] = React.useState<number>(0)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Double Purchase Settings</h2>
        <p className="text-sm text-gray-600 mb-6">
          Configure rules for members purchasing multiple shares
        </p>
      </div>

      {/* Current Settings Display */}
      {!isEditMode && (doublePurchaseEnabled || doublePurchaseRates.length > 0 || doublePurchaseRules) && (
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-6">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Current Double Purchase Settings</h3>
            <button
              onClick={() => setIsEditMode(true)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit
            </button>
          </div>

          <div className="mb-4">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${doublePurchaseEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
              <span className="text-sm font-medium">
                {doublePurchaseEnabled ? '✓ Multiple Shares Enabled' : '✗ Multiple Shares Disabled'}
              </span>
            </div>
          </div>

          {doublePurchaseRates.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Configured Rate Tiers</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {doublePurchaseRates.map((rate, index) => (
                  <div
                    key={index}
                    className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-purple-500"
                  >
                    <div className="text-xs text-gray-500 mb-1">{rate.name}</div>
                    <div className="text-lg font-semibold text-gray-900">{rate.amount.toLocaleString()} RWF</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {doublePurchaseRules && (
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Rules & Conditions</div>
              <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{doublePurchaseRules}</div>
            </div>
          )}
        </div>
      )}

      {/* Add Button when no settings exist */}
      {!isEditMode && !doublePurchaseEnabled && doublePurchaseRates.length === 0 && !doublePurchaseRules && (
        <div className="bg-purple-50 border-2 border-dashed border-purple-300 rounded-lg p-12 text-center">
          <svg className="w-16 h-16 text-purple-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <p className="text-gray-600 mb-4">No double purchase settings configured yet</p>
          <button
            onClick={() => setIsEditMode(true)}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Configure Double Purchase
          </button>
        </div>
      )}

      {/* Edit Form */}
      {isEditMode && (
        <>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Edit Double Purchase Settings</h3>
            <button
              onClick={() => setIsEditMode(false)}
              className="px-4 py-2 text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Cancel
            </button>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-3 bg-indigo-50 p-4 rounded-lg">
              <input
                type="checkbox"
                id="doublePurchase"
                checked={doublePurchaseEnabled}
                onChange={(e) => setDoublePurchaseEnabled(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <label htmlFor="doublePurchase" className="text-sm font-medium text-gray-700">
                Allow Multiple Share Purchase per Member
              </label>
            </div>

            {doublePurchaseEnabled && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Add New Rate Tier</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-1">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Rate Name
                      </label>
                      <input
                        type="text"
                        value={newRateName}
                        onChange={(e) => setNewRateName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 text-sm"
                        placeholder="e.g., Standard, Premium"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Amount (RWF)
                      </label>
                      <input
                        type="number"
                        value={newRateAmount}
                        onChange={(e) => setNewRateAmount(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 text-sm"
                        placeholder="150000"
                        min="0"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={() => {
                          if (newRateName && newRateAmount > 0) {
                            setDoublePurchaseRates([...doublePurchaseRates, { name: newRateName, amount: newRateAmount }])
                            setNewRateName("")
                            setNewRateAmount(0)
                          }
                        }}
                        className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Rate
                      </button>
                    </div>
                  </div>
                </div>

                {doublePurchaseRates.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3">Configured Rate Tiers</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {doublePurchaseRates.map((rate, index) => (
                        <div
                          key={index}
                          className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-4 flex justify-between items-center"
                        >
                          <div>
                            <div className="text-xs text-gray-600 mb-1">{rate.name}</div>
                            <div className="text-lg font-semibold text-indigo-900">{rate.amount.toLocaleString()} RWF</div>
                          </div>
                          <button
                            onClick={() => {
                              setDoublePurchaseRates(doublePurchaseRates.filter((_, i) => i !== index))
                            }}
                            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                            title="Remove rate"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Double Purchase Rules & Conditions
              </label>
              <textarea
                value={doublePurchaseRules}
                onChange={(e) => setDoublePurchaseRules(e.target.value)}
                rows={6}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-gray-900"
                placeholder="Describe the rules for purchasing multiple shares, eligibility criteria, payment terms, and any restrictions..."
              />
              <p className="mt-1 text-xs text-gray-500">
                Explain how double purchase works and any special requirements
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              onClick={() => setIsEditMode(false)}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveSettings}
              disabled={loading}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? "Saving..." : "Save Double Purchase Settings"}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
