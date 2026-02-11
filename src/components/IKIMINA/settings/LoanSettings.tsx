import React from 'react'

export interface LoanSettingsProps {
  loanInterestRate: number
  setLoanInterestRate: (rate: number) => void
  maxLoanAmount: number
  setMaxLoanAmount: (amount: number) => void
  loanDurationMonths: number
  setLoanDurationMonths: (months: number) => void
  loanRules: string
  setLoanRules: (rules: string) => void
  isEditMode: boolean
  setIsEditMode: (mode: boolean) => void
  loading: boolean
  handleSaveSettings: () => Promise<void>
}

export const LoanSettings: React.FC<LoanSettingsProps> = ({
  loanInterestRate,
  setLoanInterestRate,
  maxLoanAmount,
  setMaxLoanAmount,
  loanDurationMonths,
  setLoanDurationMonths,
  loanRules,
  setLoanRules,
  isEditMode,
  setIsEditMode,
  loading,
  handleSaveSettings,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Loan Settings</h2>
        <p className="text-sm text-gray-600 mb-6">
          Configure loan amounts, interest rates, and repayment terms
        </p>
      </div>

      {/* Current Settings Display */}
      {!isEditMode && (maxLoanAmount > 0 || loanInterestRate > 0 || loanRules) && (
        <div className="bg-gradient-to-r from-green-50 to-teal-50 border border-green-200 rounded-lg p-6">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Current Loan Settings</h3>
            <button
              onClick={() => setIsEditMode(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-green-500">
              <div className="text-xs text-gray-500 mb-1">Maximum Loan Amount</div>
              <div className="text-lg font-semibold text-gray-900">{maxLoanAmount.toLocaleString()} RWF</div>
              <div className="text-xs text-gray-500 mt-1">Per member</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-teal-500">
              <div className="text-xs text-gray-500 mb-1">Interest Rate</div>
              <div className="text-lg font-semibold text-gray-900">{loanInterestRate}% per year</div>
              <div className="text-xs text-gray-500 mt-1">Annual rate</div>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-emerald-500">
              <div className="text-xs text-gray-500 mb-1">Loan Duration</div>
              <div className="text-lg font-semibold text-gray-900">{loanDurationMonths} months</div>
              <div className="text-xs text-gray-500 mt-1">Standard period</div>
            </div>
          </div>
          {loanRules && (
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Loan Rules & Eligibility</div>
              <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{loanRules}</div>
            </div>
          )}
        </div>
      )}

      {/* Add Button when no settings exist */}
      {!isEditMode && !maxLoanAmount && !loanInterestRate && !loanRules && (
        <div className="bg-green-50 border-2 border-dashed border-green-300 rounded-lg p-12 text-center">
          <svg className="w-16 h-16 text-green-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-600 mb-4">No loan settings configured yet</p>
          <button
            onClick={() => setIsEditMode(true)}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Configure Loans
          </button>
        </div>
      )}

      {/* Edit Form */}
      {isEditMode && (
        <>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Edit Loan Settings</h3>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Loan Amount (RWF)
                </label>
                <input
                  type="number"
                  value={maxLoanAmount}
                  onChange={(e) => setMaxLoanAmount(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900"
                  min="0"
                  placeholder="Enter amount"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Maximum amount a member can borrow
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Interest Rate (% per year)
                </label>
                <input
                  type="number"
                  value={loanInterestRate}
                  onChange={(e) => setLoanInterestRate(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="Enter rate"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Annual interest rate charged on loans
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Loan Duration (Months)
                </label>
                <input
                  type="number"
                  value={loanDurationMonths}
                  onChange={(e) => setLoanDurationMonths(Number(e.target.value) || 1)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900"
                  min="1"
                  max="60"
                  placeholder="Enter months"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Standard repayment period in months
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Loan Rules & Eligibility
              </label>
              <textarea
                value={loanRules}
                onChange={(e) => setLoanRules(e.target.value)}
                rows={6}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900"
                placeholder="Describe loan eligibility criteria, application process, approval requirements, collateral rules, and repayment terms..."
              />
              <p className="mt-1 text-xs text-gray-500">
                Explain who can apply for loans and under what conditions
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
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? "Saving..." : "Save Loan Settings"}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
