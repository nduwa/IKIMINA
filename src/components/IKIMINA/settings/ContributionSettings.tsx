import React from 'react';

interface ContributionSettingsProps {
  contributionAmount: number;
  setContributionAmount: (value: number) => void;
  shareAmountPerContribution: number;
  setShareAmountPerContribution: (value: number) => void;
  gracePeriodDays: number;
  setGracePeriodDays: (value: number) => void;
  lateFeeBeforePayout: number;
  setLateFeeBeforePayout: (value: number) => void;
  lateFeeAfterPayout: number;
  setLateFeeAfterPayout: (value: number) => void;
  isEditMode: boolean;
  setIsEditMode: (value: boolean) => void;
  loading: boolean;
  handleSaveSettings: () => void;
}

export const ContributionSettings: React.FC<ContributionSettingsProps> = ({
  contributionAmount,
  setContributionAmount,
  shareAmountPerContribution,
  setShareAmountPerContribution,
  gracePeriodDays,
  setGracePeriodDays,
  lateFeeBeforePayout,
  setLateFeeBeforePayout,
  lateFeeAfterPayout,
  setLateFeeAfterPayout,
  isEditMode,
  setIsEditMode,
  loading,
  handleSaveSettings,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Contribution Settings</h2>
            <p className="text-sm text-gray-600">
              Configure contribution amounts, cycle frequency, and late payment rules
            </p>
          </div>
        </div>
      </div>

      {/* Current Settings Display */}
      {!isEditMode && contributionAmount > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-md">
          <div className="flex justify-between items-start mb-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Current Settings
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditMode(true)}
                className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all font-semibold"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
              <div className="text-xs font-semibold text-blue-600 mb-2">Contribution Amount</div>
              <div className="text-2xl font-bold text-gray-900">{contributionAmount.toLocaleString()} RWF</div>
            </div>
            <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-4 border border-teal-200">
              <div className="text-xs font-semibold text-teal-600 mb-2">Share Amount per Contribution</div>
              <div className="text-2xl font-bold text-gray-900">{shareAmountPerContribution.toLocaleString()} RWF</div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
              <div className="text-xs font-semibold text-green-600 mb-2">Grace Period</div>
              <div className="text-2xl font-bold text-gray-900">{gracePeriodDays} days</div>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-4 border border-orange-200">
              <div className="text-xs font-semibold text-orange-600 mb-2">Late Fee (Before Payout)</div>
              <div className="text-2xl font-bold text-gray-900">{lateFeeBeforePayout.toLocaleString()} RWF</div>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-xl p-4 border border-red-200">
              <div className="text-xs font-semibold text-red-600 mb-2">Late Fee (After Payout)</div>
              <div className="text-2xl font-bold text-gray-900">{lateFeeAfterPayout.toLocaleString()} RWF</div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Form */}
      {isEditMode && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-md">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit Settings
            </h3>
            <button
              onClick={() => setIsEditMode(false)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">
                Contribution Amount per Share (RWF)
              </label>
              <input
                type="number"
                value={contributionAmount}
                onChange={(e) => setContributionAmount(Number(e.target.value) || 0)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent bg-white text-gray-900 font-medium"
                min="0"
                placeholder="Enter amount"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">
                Share Amount per Contribution (RWF)
              </label>
              <input
                type="number"
                value={shareAmountPerContribution}
                onChange={(e) => setShareAmountPerContribution(Number(e.target.value) || 0)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent bg-white text-gray-900 font-medium"
                min="0"
                placeholder="Enter share amount"
              />
              <p className="mt-2 text-xs text-gray-500">
                Amount added to member's share value per contribution
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">
                Grace Period (Days)
              </label>
              <input
                type="number"
                value={gracePeriodDays}
                onChange={(e) => setGracePeriodDays(Number(e.target.value) || 0)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent bg-white text-gray-900 font-medium"
                min="0"
                placeholder="Enter days"
              />
              <p className="mt-2 text-xs text-gray-500">
                Number of days before late fees are applied
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">
                Late Fee (Before Payout) (RWF)
              </label>
              <input
                type="number"
                value={lateFeeBeforePayout}
                onChange={(e) => setLateFeeBeforePayout(Number(e.target.value) || 0)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent bg-white text-gray-900 font-medium"
                min="0"
                placeholder="Enter amount"
              />
              <p className="mt-2 text-xs text-gray-500">
                Fixed fee for late contribution when member hasn't been paid out yet
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-900 mb-2">
                Late Fee (After Payout) (RWF)
              </label>
              <input
                type="number"
                value={lateFeeAfterPayout}
                onChange={(e) => setLateFeeAfterPayout(Number(e.target.value) || 0)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent bg-white text-gray-900 font-medium"
                min="0"
                placeholder="Enter amount"
              />
              <p className="mt-2 text-xs text-gray-500">
                Fixed fee for late contribution when member has already been paid out
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 mt-6">
            <button
              onClick={() => setIsEditMode(false)}
              disabled={loading}
              className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveSettings}
              disabled={loading}
              className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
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
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Add New Button */}
      {!isEditMode && contributionAmount === 0 && (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-dashed border-gray-300">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 mb-6 font-medium text-lg">No contribution settings configured yet</p>
          <button
            onClick={() => setIsEditMode(true)}
            className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-semibold inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Contribution Settings
          </button>
        </div>
      )}
    </div>
  );
};
