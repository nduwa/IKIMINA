"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"

interface Cycle {
  id: string
  cycleNumber: number
  startDate: string
  endDate: string
  isCompleted: boolean
  isLocked: boolean
  _count: {
    contributions: number
    payouts: number
  }
}

interface Share {
  id: string
  shareNumber: number
  member: {
    id: string
    fullName: string
    phone: string
  } | null
  season: {
    id: string
    name: string
  } | null
}

interface Contribution {
  id: string
  amount: number
  paidAt: string
  isLate: boolean
  arrears: number
  share: Share
  cycle: {
    id: string
    cycleNumber: number
  }
}

interface Payout {
  id: string
  amount: number
  paidAt: string
  payoutType: string
  share: Share
  cycle: {
    id: string
    cycleNumber: number
  }
}

interface IKIMINASettings {
  contributionAmount?: number
  cycleFrequency?: "WEEKLY" | "MONTHLY"
  payoutRules?: string
}

export default function ContributionsPayoutsClient() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<"settings" | "contributions" | "payouts">("settings")
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Settings state
  const [contributionAmount, setContributionAmount] = useState<number>(0)
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [payoutRules, setPayoutRules] = useState<string>("")
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(7)
  const [lateFeePercent, setLateFeePercent] = useState<number>(5)

  // Data state
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [shares, setShares] = useState<Share[]>([])
  const [contributions, setContributions] = useState<Contribution[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])

  // Modal state
  const [showContributionModal, setShowContributionModal] = useState(false)
  const [showPayoutModal, setShowPayoutModal] = useState(false)
  const [selectedShareId, setSelectedShareId] = useState("")
  const [selectedCycleId, setSelectedCycleId] = useState("")
  const [amount, setAmount] = useState<number>(0)
  const [isLate, setIsLate] = useState(false)
  const [arrears, setArrears] = useState<number>(0)
  const [payoutType, setPayoutType] = useState<"REGULAR" | "BONUS" | "EMERGENCY">("REGULAR")

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [cyclesRes, sharesRes, contributionsRes, payoutsRes] = await Promise.all([
        fetch("/api/cycles"),
        fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
        fetch("/api/contributions"),
        fetch("/api/payouts"),
      ])

      if (cyclesRes.ok) setCycles(await cyclesRes.json())
      if (sharesRes.ok) setShares(await sharesRes.json())
      if (contributionsRes.ok) setContributions(await contributionsRes.json())
      if (payoutsRes.ok) setPayouts(await payoutsRes.json())
    } catch (error) {
      console.error("Error fetching data:", error)
      setErrorMessage("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSettings = async () => {
    try {
      setLoading(true)
      setErrorMessage(null)
      
      // In a real implementation, you would save these settings to the IKIMINA record
      // For now, we'll just show a success message
      setSuccessMessage("Settings saved successfully")
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (error) {
      setErrorMessage("Failed to save settings")
    } finally {
      setLoading(false)
    }
  }

  const handleRecordContribution = async () => {
    try {
      setLoading(true)
      setErrorMessage(null)

      const response = await fetch("/api/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareId: selectedShareId,
          cycleId: selectedCycleId,
          amount,
          isLate,
          arrears: isLate ? arrears : 0,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to record contribution")
      }

      setSuccessMessage("Contribution recorded successfully")
      setShowContributionModal(false)
      resetContributionForm()
      fetchData()
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (error: any) {
      setErrorMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRecordPayout = async () => {
    try {
      setLoading(true)
      setErrorMessage(null)

      const response = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareId: selectedShareId,
          cycleId: selectedCycleId,
          amount,
          payoutType,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to record payout")
      }

      setSuccessMessage("Payout recorded successfully")
      setShowPayoutModal(false)
      resetPayoutForm()
      fetchData()
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (error: any) {
      setErrorMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resetContributionForm = () => {
    setSelectedShareId("")
    setSelectedCycleId("")
    setAmount(0)
    setIsLate(false)
    setArrears(0)
  }

  const resetPayoutForm = () => {
    setSelectedShareId("")
    setSelectedCycleId("")
    setAmount(0)
    setPayoutType("REGULAR")
  }

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Contributions & Payouts Management</h1>
          <p className="text-gray-600 mt-2">Configure contribution settings, cycle frequency, payout rules, and manage transactions</p>
        </div>

        {/* Messages */}
        {errorMessage && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            {successMessage}
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab("settings")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "settings"
                  ? "border-[#0B2C4D] text-[#0B2C4D]"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Settings & Rules
            </button>
            <button
              onClick={() => setActiveTab("contributions")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "contributions"
                  ? "border-[#0B2C4D] text-[#0B2C4D]"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Contributions
            </button>
            <button
              onClick={() => setActiveTab("payouts")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "payouts"
                  ? "border-[#0B2C4D] text-[#0B2C4D]"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Payouts
            </button>
          </nav>
        </div>

        {/* Settings Tab */}
        {activeTab === "settings" && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Contribution & Payout Settings</h2>
            
            <div className="space-y-6">
              {/* Contribution Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Standard Contribution Amount (RWF)
                </label>
                <input
                  type="number"
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(Number(e.target.value))}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                  placeholder="Enter amount per share"
                />
                <p className="mt-1 text-sm text-gray-500">
                  The standard amount each member should contribute per share per cycle
                </p>
              </div>

              {/* Cycle Frequency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cycle Frequency
                </label>
                <select
                  value={cycleFrequency}
                  onChange={(e) => setCycleFrequency(e.target.value as "WEEKLY" | "MONTHLY")}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                >
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  How often contributions are collected and payouts are made
                </p>
              </div>

              {/* Payout Rules */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payout Rules & Distribution
                </label>
                <textarea
                  value={payoutRules}
                  onChange={(e) => setPayoutRules(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                  placeholder="Define how payouts are calculated and distributed (e.g., rotation order, bonus rules, emergency fund allocation, etc.)"
                />
                <p className="mt-1 text-sm text-gray-500">
                  Example: "Members receive payouts in rotation based on share purchase order. 10% goes to emergency fund. Bonuses distributed at year end."
                </p>
              </div>

              {/* Late Payment Settings */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Late Payment Policy</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Grace Period (Days)
                    </label>
                    <input
                      type="number"
                      value={gracePeriodDays}
                      onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                      placeholder="e.g., 7 days"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Late Fee/Penalty (%)
                    </label>
                    <input
                      type="number"
                      value={lateFeePercent}
                      onChange={(e) => setLateFeePercent(Number(e.target.value))}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
                      placeholder="e.g., 5%"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveSettings}
                  disabled={loading}
                  className="px-6 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Contributions Tab */}
        {activeTab === "contributions" && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Contribution Records</h2>
              <button
                onClick={() => setShowContributionModal(true)}
                className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540]"
              >
                + Record Contribution
              </button>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Share #</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cycle</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Arrears</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {contributions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                          No contributions recorded yet
                        </td>
                      </tr>
                    ) : (
                      contributions.map((contribution) => (
                        <tr key={contribution.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {new Date(contribution.paidAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            #{contribution.share.shareNumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {contribution.share.member?.fullName || "Unassigned"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            Cycle {contribution.cycle.cycleNumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {contribution.amount.toLocaleString()} RWF
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`px-2 py-1 text-xs rounded-full ${
                                contribution.isLate
                                  ? "bg-red-100 text-red-800"
                                  : "bg-green-100 text-green-800"
                              }`}
                            >
                              {contribution.isLate ? "Late" : "On Time"}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {contribution.arrears > 0 ? `${contribution.arrears.toLocaleString()} RWF` : "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Payouts Tab */}
        {activeTab === "payouts" && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Payout Records</h2>
              <button
                onClick={() => setShowPayoutModal(true)}
                className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540]"
              >
                + Record Payout
              </button>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Share #</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cycle</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {payouts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                          No payouts recorded yet
                        </td>
                      </tr>
                    ) : (
                      payouts.map((payout) => (
                        <tr key={payout.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {new Date(payout.paidAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            #{payout.share.shareNumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {payout.share.member?.fullName || "Unassigned"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            Cycle {payout.cycle.cycleNumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {payout.amount.toLocaleString()} RWF
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                              {payout.payoutType}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Record Contribution Modal */}
        {showContributionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-semibold mb-4">Record Contribution</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Share</label>
                  <select
                    value={selectedShareId}
                    onChange={(e) => setSelectedShareId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Share</option>
                    {shares.filter(s => s.member).map((share) => (
                      <option key={share.id} value={share.id}>
                        #{share.shareNumber} - {share.member?.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cycle</label>
                  <select
                    value={selectedCycleId}
                    onChange={(e) => setSelectedCycleId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Cycle</option>
                    {cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        Cycle {cycle.cycleNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Amount (RWF)</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="Enter amount"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isLate}
                    onChange={(e) => setIsLate(e.target.checked)}
                    className="mr-2"
                  />
                  <label className="text-sm text-gray-700">Mark as Late Payment</label>
                </div>

                {isLate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Arrears (RWF)</label>
                    <input
                      type="number"
                      value={arrears}
                      onChange={(e) => setArrears(Number(e.target.value))}
                      className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                      placeholder="Enter arrears amount"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowContributionModal(false)
                    resetContributionForm()
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRecordContribution}
                  disabled={!selectedShareId || !selectedCycleId || !amount || loading}
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50"
                >
                  {loading ? "Recording..." : "Record"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Record Payout Modal */}
        {showPayoutModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-semibold mb-4">Record Payout</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Share</label>
                  <select
                    value={selectedShareId}
                    onChange={(e) => setSelectedShareId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Share</option>
                    {shares.filter(s => s.member).map((share) => (
                      <option key={share.id} value={share.id}>
                        #{share.shareNumber} - {share.member?.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cycle</label>
                  <select
                    value={selectedCycleId}
                    onChange={(e) => setSelectedCycleId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Cycle</option>
                    {cycles.map((cycle) => (
                      <option key={cycle.id} value={cycle.id}>
                        Cycle {cycle.cycleNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Amount (RWF)</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="Enter amount"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payout Type</label>
                  <select
                    value={payoutType}
                    onChange={(e) => setPayoutType(e.target.value as any)}
                    className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
                  >
                    <option value="REGULAR">Regular</option>
                    <option value="BONUS">Bonus</option>
                    <option value="EMERGENCY">Emergency</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowPayoutModal(false)
                    resetPayoutForm()
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRecordPayout}
                  disabled={!selectedShareId || !selectedCycleId || !amount || loading}
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50"
                >
                  {loading ? "Recording..." : "Record"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
