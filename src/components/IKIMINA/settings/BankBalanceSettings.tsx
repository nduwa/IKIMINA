import React from 'react'

interface Cycle {
  id: string
  cycleNumber: number
  name?: string
  startDate: string
  endDate: string
  isActive: boolean
  isCompleted: boolean
  bankBalance?: number
  totalWeeks?: number
  totalMonths?: number
  _count: {
    weeks: number
    contributions: number
    payouts: number
  }
}

export interface BankBalanceSettingsProps {
  allCycles: Cycle[]
  loading: boolean
  selectedCycleForBalance: string
  setSelectedCycleForBalance: (id: string) => void
  bankBalanceAmount: number
  setBankBalanceAmount: (amount: number) => void
  isEditMode: boolean
  setIsEditMode: (mode: boolean) => void
  handleSaveCycleBankBalance: () => Promise<void>
}

export const BankBalanceSettings: React.FC<BankBalanceSettingsProps> = ({
  allCycles,
  loading,
  selectedCycleForBalance,
  setSelectedCycleForBalance,
  bankBalanceAmount,
  setBankBalanceAmount,
  isEditMode,
  setIsEditMode,
  handleSaveCycleBankBalance,
}) => {
  return (
    <div className="space-y-6">
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Cycle Bank Balance</h2>
            <p className="text-sm text-gray-600">
              Track and manage bank balance for each cycle
            </p>
          </div>
        </div>
      </div>

      {/* Cycles with Bank Balance */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-md">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-6">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          All Cycles
        </h3>

        {allCycles.length === 0 ? (
          <div className="bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-12 text-center">
            <svg className="w-16 h-16 text-blue-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-600 mb-4">No cycles created yet</p>
            <p className="text-sm text-gray-500">Create cycles in the Cycle Settings tab first</p>
          </div>
        ) : (
          <div className="space-y-4">
            {allCycles.map((cycle) => (
              <div
                key={cycle.id}
                className={`bg-gradient-to-r ${
                  cycle.isActive
                    ? 'from-green-50 to-emerald-50 border-green-300'
                    : cycle.isCompleted
                    ? 'from-gray-50 to-slate-50 border-gray-300'
                    : 'from-blue-50 to-indigo-50 border-blue-300'
                } border rounded-xl p-6 shadow-sm hover:shadow-md transition-all`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xl font-bold text-gray-900">
                        Cycle {cycle.cycleNumber}
                      </span>
                      {cycle.isActive && (
                        <span className="px-3 py-1 bg-green-600 text-white text-xs font-semibold rounded-full">
                          Active
                        </span>
                      )}
                      {cycle.isCompleted && (
                        <span className="px-3 py-1 bg-gray-600 text-white text-xs font-semibold rounded-full">
                          Completed
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>
                          {new Date(cycle.startDate).toLocaleDateString()} - {new Date(cycle.endDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                          </svg>
                          {cycle._count?.weeks || 0} weeks
                        </span>
                        <span className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {cycle._count?.contributions || 0} contributions
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-gray-500 mb-1">Bank Balance</div>
                      <div className="text-2xl font-bold text-blue-600">
                        {(cycle.bankBalance || 0).toLocaleString()} RWF
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedCycleForBalance(cycle.id)
                        setBankBalanceAmount(cycle.bankBalance || 0)
                        setIsEditMode(true)
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all font-semibold"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Update
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {isEditMode && selectedCycleForBalance && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Update Bank Balance
              </h3>
              <button
                onClick={() => {
                  setIsEditMode(false)
                  setSelectedCycleForBalance("")
                  setBankBalanceAmount(0)
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Cycle
                </label>
                <div className="text-lg font-semibold text-gray-700">
                  Cycle {allCycles.find(c => c.id === selectedCycleForBalance)?.cycleNumber}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Bank Balance (RWF)
                </label>
                <input
                  type="number"
                  value={bankBalanceAmount}
                  onChange={(e) => setBankBalanceAmount(Number(e.target.value) || 0)}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 font-semibold text-lg"
                  min="0"
                  step="100"
                  placeholder="Enter bank balance"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Enter the current bank account balance for this cycle
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setIsEditMode(false)
                  setSelectedCycleForBalance("")
                  setBankBalanceAmount(0)
                }}
                disabled={loading}
                className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCycleBankBalance}
                disabled={loading}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Save Balance
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
