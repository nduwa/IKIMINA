"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"

interface IKIMINASettings {
  contributionAmount?: number
  cycleFrequency?: "WEEKLY" | "MONTHLY"
  payoutRules?: string
  gracePeriodDays?: number
  lateFeeBeforePayout?: number
  lateFeeAfterPayout?: number
  penaltyRules?: string
  doublePurchaseRules?: string
  loanRules?: string
  maxLoanAmount?: number
  loanInterestRate?: number
  cycleDate?: string
}

export default function SettingsManagementClient() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<"contribution" | "payout" | "penalties" | "double-purchase" | "loan" | "cycle-settings">("contribution")
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Contribution Settings
  const [contributionAmount, setContributionAmount] = useState<number>(0)
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(7)
  const [lateFeeBeforePayout, setLateFeeBeforePayout] = useState<number>(0)
  const [lateFeeAfterPayout, setLateFeeAfterPayout] = useState<number>(0)

  // Payout Settings
  const [payoutRules, setPayoutRules] = useState<string>("")
  const [payoutRotationEnabled, setPayoutRotationEnabled] = useState<boolean>(true)

  // Penalties Settings
  const [penaltyRules, setPenaltyRules] = useState<string>("")
  const [absenceFee, setAbsenceFee] = useState<number>(0)
  const [penaltyGraceDays, setPenaltyGraceDays] = useState<number>(0)

  // Double Purchase Settings
  const [doublePurchaseRules, setDoublePurchaseRules] = useState<string>("")
  const [doublePurchaseEnabled, setDoublePurchaseEnabled] = useState<boolean>(false)
  const [doublePurchaseRates, setDoublePurchaseRates] = useState<{name: string, amount: number}[]>([])
  const [newRateName, setNewRateName] = useState<string>("")
  const [newRateAmount, setNewRateAmount] = useState<number>(0)

  // Loan Settings
  const [loanRules, setLoanRules] = useState<string>("")
  const [maxLoanAmount, setMaxLoanAmount] = useState<number>(0)
  const [loanInterestRate, setLoanInterestRate] = useState<number>(0)
  const [loanDurationMonths, setLoanDurationMonths] = useState<number>(12)

  // Cycle Settings
  const [cycleDate, setCycleDate] = useState<string>("")

  // Edit mode
  const [isEditMode, setIsEditMode] = useState<boolean>(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (!response.ok) throw new Error("Failed to fetch settings")

      const data = await response.json()
      
      // Contribution settings
      setContributionAmount(data.contributionAmount || 0)
      setCycleFrequency(data.cycleFrequency || "WEEKLY")
      setGracePeriodDays(data.gracePeriodDays || 7)
      setLateFeeBeforePayout(data.lateFeeBeforePayout || 0)
      setLateFeeAfterPayout(data.lateFeeAfterPayout || 0)

      // Payout settings
      setPayoutRules(data.payoutRules || "")
      setPayoutRotationEnabled(data.payoutRotationEnabled ?? true)

      // Penalties settings
      setPenaltyRules(data.penaltyRules || "")
      setAbsenceFee(data.absenceFee || 0)
      setPenaltyGraceDays(data.penaltyGraceDays || 0)

      // Double purchase settings
      setDoublePurchaseRules(data.doublePurchaseRules || "")
      setDoublePurchaseEnabled(data.doublePurchaseEnabled ?? false)
      try {
        const rates = data.doublePurchaseRates ? JSON.parse(data.doublePurchaseRates) : []
        setDoublePurchaseRates(Array.isArray(rates) ? rates : [])
      } catch {
        setDoublePurchaseRates([])
      }

      // Loan settings
      setLoanRules(data.loanRules || "")
      setMaxLoanAmount(data.maxLoanAmount || 0)
      setLoanInterestRate(data.loanInterestRate || 0)
      setLoanDurationMonths(data.loanDurationMonths || 12)

      // Cycle settings
      setCycleDate(data.cycleDate ? new Date(data.cycleDate).toISOString().split('T')[0] : "")

    } catch (error) {
      console.error("Error fetching settings:", error)
      setErrorMessage("Failed to load settings")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSettings = async () => {
    if (!session?.user?.ikiminaId) {
      setErrorMessage("No IKIMINA selected")
      return
    }

    try {
      setLoading(true)
      setErrorMessage(null)
      setSuccessMessage(null)

      const settingsData: Partial<IKIMINASettings> = {}

      if (activeTab === "contribution") {
        settingsData.contributionAmount = contributionAmount
        settingsData.cycleFrequency = cycleFrequency
        settingsData.gracePeriodDays = gracePeriodDays
        settingsData.lateFeeBeforePayout = lateFeeBeforePayout
        settingsData.lateFeeAfterPayout = lateFeeAfterPayout
      } else if (activeTab === "payout") {
        settingsData.payoutRules = payoutRules
      } else if (activeTab === "penalties") {
        settingsData.penaltyRules = penaltyRules
        settingsData.penaltyGraceDays = penaltyGraceDays
        settingsData.absenceFee = absenceFee
      } else if (activeTab === "double-purchase") {
        settingsData.doublePurchaseRules = doublePurchaseRules
        settingsData.doublePurchaseEnabled = doublePurchaseEnabled
        settingsData.doublePurchaseRates = JSON.stringify(doublePurchaseRates)
      } else if (activeTab === "loan") {
        settingsData.loanRules = loanRules
        settingsData.maxLoanAmount = maxLoanAmount
        settingsData.loanInterestRate = loanInterestRate
      } else if (activeTab === "cycle-settings") {
        settingsData.cycleDate = cycleDate
      }

      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to save settings")
      }

      setSuccessMessage("Settings saved successfully!")
      setTimeout(() => setSuccessMessage(null), 3000)
      setIsEditMode(false)
      await fetchSettings()
    } catch (error) {
      console.error("Error saving settings:", error)
      setErrorMessage(error instanceof Error ? error.message : "Failed to save settings")
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { id: "contribution" as const, label: "Contribution Settings", icon: "💰" },
    { id: "payout" as const, label: "Payout Settings", icon: "💵" },
    { id: "penalties" as const, label: "Penalties Settings", icon: "⚠️" },
    { id: "double-purchase" as const, label: "Double Purchase Settings", icon: "🔄" },
    { id: "loan" as const, label: "Loan Settings", icon: "🏦" },
    { id: "cycle-settings" as const, label: "Cycle Settings", icon: "🔄" },
  ]

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings Management</h1>
          <p className="mt-2 text-sm text-gray-600">
            Configure all IKIMINA settings and rules
          </p>
        </div>

        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg">
            {successMessage}
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2
                  ${
                    activeTab === tab.id
                      ? "border-indigo-500 text-indigo-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }
                `}
              >
                <span className="text-lg">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-lg shadow p-6">
          {activeTab === "contribution" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Contribution Settings</h2>
                <p className="text-sm text-gray-600 mb-6">
                  Configure contribution amounts, cycle frequency, and late payment rules
                </p>
              </div>

              {/* Current Settings Display */}
              {!isEditMode && contributionAmount > 0 && (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Current Settings</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setIsEditMode(true)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 mb-1">Contribution Amount</div>
                      <div className="text-lg font-semibold text-gray-900">{contributionAmount.toLocaleString()} RWF</div>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 mb-1">Cycle Frequency</div>
                      <div className="text-lg font-semibold text-gray-900">{cycleFrequency === 'WEEKLY' ? 'Weekly' : 'Monthly'}</div>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 mb-1">Grace Period</div>
                      <div className="text-lg font-semibold text-gray-900">{gracePeriodDays} days</div>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 mb-1">Late Fee (Before Payout)</div>
                      <div className="text-lg font-semibold text-gray-900">{lateFeeBeforePayout.toLocaleString()} RWF</div>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 mb-1">Late Fee (After Payout)</div>
                      <div className="text-lg font-semibold text-gray-900">{lateFeeAfterPayout.toLocaleString()} RWF</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Edit Form */}
              {isEditMode && (
                <>
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-900">Edit Settings</h3>
                    <button
                      onClick={() => setIsEditMode(false)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contribution Amount per Share (RWF)
                  </label>
                  <input
                    type="number"
                    value={contributionAmount}
                    onChange={(e) => setContributionAmount(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                    min="0"
                    placeholder="Enter amount"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cycle Frequency
                  </label>
                  <select
                    value={cycleFrequency}
                    onChange={(e) => setCycleFrequency(e.target.value as "WEEKLY" | "MONTHLY")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Grace Period (Days)
                  </label>
                  <input
                    type="number"
                    value={gracePeriodDays}
                    onChange={(e) => setGracePeriodDays(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                    min="0"
                    placeholder="Enter days"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Number of days before late fees are applied
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Late Fee (Before Payout) (RWF)
                  </label>
                  <input
                    type="number"
                    value={lateFeeBeforePayout}
                    onChange={(e) => setLateFeeBeforePayout(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                    min="0"
                    placeholder="Enter amount"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Fixed fee for late contribution when member hasn't been paid out yet
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Late Fee (After Payout) (RWF)
                  </label>
                  <input
                    type="number"
                    value={lateFeeAfterPayout}
                    onChange={(e) => setLateFeeAfterPayout(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                    min="0"
                    placeholder="Enter amount"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Fixed fee for late contribution when member has already been paid out
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setIsEditMode(false)}
                  disabled={loading}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSettings}
                  disabled={loading}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
                </>
              )}

              {/* Add New Button */}
              {!isEditMode && contributionAmount === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No contribution settings configured yet</p>
                  <button
                    onClick={() => setIsEditMode(true)}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    Add Contribution Settings
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "payout" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Payout Settings</h2>
                <p className="text-sm text-gray-600 mb-6">
                  Configure payout distribution rules and rotation settings
                </p>
              </div>

              {/* Current Settings Display */}
              {!isEditMode && payoutRules && (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Current Settings</h3>
                    <button
                      onClick={() => setIsEditMode(true)}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-sm mb-4">
                    <div className="text-xs text-gray-500 mb-1">Payout Rotation</div>
                    <div className="text-lg font-semibold text-gray-900">{payoutRotationEnabled ? 'Enabled' : 'Disabled'}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="text-xs text-gray-500 mb-2">Payout Rules</div>
                    <div className="text-sm text-gray-700 whitespace-pre-wrap">{payoutRules}</div>
                  </div>
                </div>
              )}

              {/* Edit Form */}
              {isEditMode && (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Edit Settings</h3>
                    <button
                      onClick={() => setIsEditMode(false)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="payoutRotation"
                    checked={payoutRotationEnabled}
                    onChange={(e) => setPayoutRotationEnabled(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                  />
                  <label htmlFor="payoutRotation" className="text-sm font-medium text-gray-700">
                    Enable Payout Rotation System
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payout Rules & Description
                  </label>
                  <textarea
                    value={payoutRules}
                    onChange={(e) => setPayoutRules(e.target.value)}
                    rows={6}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                    placeholder="Describe the payout rules, rotation order, eligibility criteria, and any special conditions..."
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Explain how payouts are calculated and distributed among members
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setIsEditMode(false)}
                  disabled={loading}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSettings}
                  disabled={loading}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
                </>
              )}

              {!isEditMode && !payoutRules && (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No payout settings configured yet</p>
                  <button
                    onClick={() => setIsEditMode(true)}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    Add Payout Settings
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "penalties" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Penalties Settings</h2>
                <p className="text-sm text-gray-600 mb-6">
                  Configure penalty fees for violations and non-compliance
                </p>
              </div>

              {/* Current Settings Display */}
              {!isEditMode && (absenceFee > 0 || penaltyGraceDays > 0 || penaltyRules) && (
                <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Current Penalty Settings</h3>
                    <button
                      onClick={() => setIsEditMode(true)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-red-500">
                      <div className="text-xs text-gray-500 mb-1">Absence Fee</div>
                      <div className="text-lg font-semibold text-gray-900">{absenceFee.toLocaleString()} RWF</div>
                      <div className="text-xs text-gray-500 mt-1">Per missed meeting</div>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-orange-500">
                      <div className="text-xs text-gray-500 mb-1">Grace Period</div>
                      <div className="text-lg font-semibold text-gray-900">{penaltyGraceDays} days</div>
                      <div className="text-xs text-gray-500 mt-1">Before penalties apply</div>
                    </div>
                  </div>
                  {penaltyRules && (
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Penalty Rules & Conditions</div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{penaltyRules}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Add Button when no settings exist */}
              {!isEditMode && !absenceFee && !penaltyGraceDays && !penaltyRules && (
                <div className="bg-red-50 border-2 border-dashed border-red-300 rounded-lg p-12 text-center">
                  <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <p className="text-gray-600 mb-4">No penalty settings configured yet</p>
                  <button
                    onClick={() => setIsEditMode(true)}
                    className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Configure Penalties
                  </button>
                </div>
              )}

              {/* Edit Form */}
              {isEditMode && (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Edit Penalty Settings</h3>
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
                          Absence Fee (RWF)
                        </label>
                        <input
                          type="number"
                          value={absenceFee}
                          onChange={(e) => setAbsenceFee(Number(e.target.value) || 0)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white text-gray-900"
                          min="0"
                          placeholder="Enter amount"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Fee charged for missing meetings
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Grace Period (Days)
                        </label>
                        <input
                          type="number"
                          value={penaltyGraceDays}
                          onChange={(e) => setPenaltyGraceDays(Number(e.target.value) || 0)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white text-gray-900"
                          min="0"
                          placeholder="Enter days"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Days before penalties are applied
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Penalty Rules & Conditions
                      </label>
                      <textarea
                        value={penaltyRules}
                        onChange={(e) => setPenaltyRules(e.target.value)}
                        rows={6}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white text-gray-900"
                        placeholder="Describe all penalty rules, violation types, fee structures, and enforcement procedures..."
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Detail all types of penalties and when they apply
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
                      className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      {loading ? "Saving..." : "Save Penalties Settings"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "double-purchase" && (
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
          )}

          {activeTab === "loan" && (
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
          )}

          {activeTab === "cycle-settings" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Cycle Settings</h2>
                <p className="text-sm text-gray-600 mb-6">
                  Set the cycle date - Sunday for weekly cycles or last day for monthly cycles
                </p>
              </div>

              {/* Cycle Configuration */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cycle Date *
                  </label>
                  <input
                    type="date"
                    value={cycleDate}
                    onChange={(e) => setCycleDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {cycleFrequency === 'WEEKLY' 
                      ? 'Select a Sunday as your cycle day' 
                      : 'Select the last day of the month for monthly cycles'}
                  </p>
                </div>

                {/* Current Cycle Info */}
                {cycleDate && (
                  <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Cycle Information
                    </h3>
                    
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <div className="text-sm text-gray-600 mb-2">Cycle Date Set To</div>
                      <div className="text-xl font-bold text-indigo-600 mb-3">
                        {new Date(cycleDate).toLocaleDateString('en-US', { 
                          weekday: 'long',
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </div>
                      <div className="text-sm text-gray-700">
                        <span className="font-medium">Frequency:</span> {cycleFrequency === 'WEEKLY' ? 'Weekly (Every Sunday)' : 'Monthly (Last Day)'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Cycle Frequency Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex gap-3">
                    <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">Cycle Frequency Information</p>
                      <p>
                        The cycle frequency is set to <strong>{cycleFrequency === 'WEEKLY' ? 'Weekly' : 'Monthly'}</strong> in Contribution Settings.
                        {cycleFrequency === 'WEEKLY' 
                          ? ' Please select a Sunday as your cycle day. Contributions and payouts will be organized around this weekly cycle.' 
                          : ' Please select the last day of a month. Contributions and payouts will be organized around this monthly cycle.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Helpful Tips */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">📋 Cycle Date Guidelines</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span><strong>Weekly cycles:</strong> Choose a Sunday when your IKIMINA meets for contributions</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span><strong>Monthly cycles:</strong> Choose the last day of the month (28th, 30th, or 31st depending on the month)</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span>This date helps track when contributions are due and organize payout schedules</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span>The system will use this date as a reference for all cycle-based activities</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSaveSettings}
                  disabled={loading || !cycleDate}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? "Saving..." : "Save Cycle Date"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
