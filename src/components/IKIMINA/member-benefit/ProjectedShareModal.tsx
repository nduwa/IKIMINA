import React from "react";

export interface ProjectedShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  memberSummaries: MemberSummary[];
  totalIncome: number;
  totalExpenses: number;
  bankBalance: number;
}

interface MemberSummary {
  memberId: string;
  fullName: string;
  numberOfShares: number;
  totalShareAmount: number;
  totalContribution: number;
  totalPayout: number;
  paidDoubleRate: number;
  paidPenalties: number;
  shareByContribution: number;
}

const ProjectedShareModal: React.FC<ProjectedShareModalProps> = ({
  isOpen,
  onClose,
  memberSummaries,
  totalIncome,
  totalExpenses,
  bankBalance,
}) => {
  if (!isOpen) return null;

  const totalShareAmount = memberSummaries.reduce((sum, m) => sum + (m.totalShareAmount || 0), 0);
  const totalPaidDoubleRate = memberSummaries.reduce((sum, m) => sum + (m.paidDoubleRate || 0), 0);
  const totalPaidPenalties = memberSummaries.reduce((sum, m) => sum + (m.paidPenalties || 0), 0);
  const totalShareByContribution = memberSummaries.reduce((sum, m) => sum + (m.shareByContribution || 0), 0);
  const totalContributions = memberSummaries.reduce((sum, m) => sum + (m.totalContribution || 0), 0);
  const totalPayouts = memberSummaries.reduce((sum, m) => sum + (m.totalPayout || 0), 0);
  const totalShares = memberSummaries.reduce((sum, m) => sum + (m.numberOfShares || 0), 0);
  
  const totalAssets = totalShareAmount + totalPaidDoubleRate + totalPaidPenalties + totalShareByContribution + totalIncome + bankBalance + totalContributions;
  const totalLiabilities = totalPayouts + totalExpenses;
  const netValue = totalAssets - totalLiabilities;
  const projectedShareAmount = totalShares > 0 ? netValue / totalShares : 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white p-6 rounded-t-2xl">
          <h2 className="text-2xl font-bold">📈 Projected Share Amount Calculation</h2>
          <p className="text-emerald-100 text-sm mt-1">Detailed breakdown of the formula and values</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Formula */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="font-bold text-gray-700 mb-2">Formula:</h3>
            <div className="text-sm text-gray-600 font-mono">
              <div>Projected Share Amount = (Total Assets - Total Liabilities) / Total Shares</div>
              <div className="mt-2 text-xs">
                Where:<br />
                • Total Assets = Total Share Amount + Paid Double Rate + Paid Penalties + Total Share by Contribution + Total Income + Bank Balance + Total Contributions<br />
                • Total Liabilities = Total Payouts + Total Expenses
              </div>
            </div>
          </div>

          {/* Assets */}
          <div>
            <h3 className="font-bold text-emerald-700 mb-3 text-lg">Assets (Positive Values)</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Total Share Amount</span>
                <span className="font-semibold text-emerald-700">{totalShareAmount.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Paid Double Rate</span>
                <span className="font-semibold text-emerald-700">{totalPaidDoubleRate.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Paid Penalties</span>
                <span className="font-semibold text-emerald-700">{totalPaidPenalties.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Total Share by Contribution</span>
                <span className="font-semibold text-emerald-700">{totalShareByContribution.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Total Income</span>
                <span className="font-semibold text-emerald-700">{totalIncome.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Bank Balance</span>
                <span className="font-semibold text-emerald-700">{bankBalance.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                <span className="text-gray-700">Total Contributions</span>
                <span className="font-semibold text-emerald-700">{totalContributions.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-100 rounded-lg border-2 border-emerald-300">
                <span className="font-bold text-gray-800">Total Assets</span>
                <span className="font-bold text-emerald-800 text-lg">{totalAssets.toLocaleString()} RWF</span>
              </div>
            </div>
          </div>

          {/* Liabilities */}
          <div>
            <h3 className="font-bold text-red-700 mb-3 text-lg">Liabilities (Negative Values)</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <span className="text-gray-700">Total Payouts</span>
                <span className="font-semibold text-red-700">{totalPayouts.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <span className="text-gray-700">Total Expenses</span>
                <span className="font-semibold text-red-700">{totalExpenses.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-100 rounded-lg border-2 border-red-300">
                <span className="font-bold text-gray-800">Total Liabilities</span>
                <span className="font-bold text-red-800 text-lg">{totalLiabilities.toLocaleString()} RWF</span>
              </div>
            </div>
          </div>

          {/* Net Value */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-300">
            <div className="flex justify-between items-center">
              <span className="font-bold text-gray-800 text-lg">Net Value (Assets - Liabilities)</span>
              <span className="font-bold text-blue-800 text-xl">{netValue.toLocaleString()} RWF</span>
            </div>
          </div>

          {/* Total Shares */}
          <div className="bg-purple-50 rounded-lg p-4 border-2 border-purple-300">
            <div className="flex justify-between items-center">
              <span className="font-bold text-gray-800 text-lg">Total Shares</span>
              <span className="font-bold text-purple-800 text-xl">{totalShares.toLocaleString()}</span>
            </div>
          </div>

          {/* Final Result */}
          <div className="bg-gradient-to-r from-emerald-100 to-teal-100 rounded-xl p-6 border-4 border-emerald-400 shadow-lg">
            <div className="text-center">
              <div className="text-sm text-emerald-700 uppercase font-bold mb-2 tracking-wide">Projected Share Amount</div>
              <div className="text-4xl font-bold text-emerald-900 mb-2">
                {projectedShareAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} RWF
              </div>
              <div className="text-xs text-emerald-600">Per share value projection</div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-b-2xl flex justify-end">
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectedShareModal;
