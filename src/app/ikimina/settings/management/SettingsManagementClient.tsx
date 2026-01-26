"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"
import {
  DollarSign,
  CreditCard,
  Home,
  RefreshCw,
  Briefcase,
  Gem,
  Settings,
} from "lucide-react";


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

interface PayoutAmount {
  id: string
  amount: number
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  ikiminaId: string
}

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

export default function SettingsManagementClient() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<"contribution" | "payout" | "bank-balance" | "double-purchase" | "loan" | "cycle-settings" | "share-amounts">("contribution")
  const [loading, setLoading] = useState(false)

  // Contribution Settings
  const [contributionAmount, setContributionAmount] = useState<number>(0)
  const [shareAmountPerContribution, setShareAmountPerContribution] = useState<number>(0)
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(7)
  const [lateFeeBeforePayout, setLateFeeBeforePayout] = useState<number>(0)
  const [lateFeeAfterPayout, setLateFeeAfterPayout] = useState<number>(0)

  // Payout Settings
  const [payoutRules, setPayoutRules] = useState<string>("")
  const [payoutRotationEnabled, setPayoutRotationEnabled] = useState<boolean>(true)
  const [payoutAmounts, setPayoutAmounts] = useState<PayoutAmount[]>([])
  const [showAddPayoutModal, setShowAddPayoutModal] = useState<boolean>(false)
  const [newPayoutAmount, setNewPayoutAmount] = useState<number>(0)
  const [newPayoutDescription, setNewPayoutDescription] = useState<string>("")

  // Bank Balance Settings
  const [selectedCycleForBalance, setSelectedCycleForBalance] = useState<string>("")
  const [bankBalanceAmount, setBankBalanceAmount] = useState<number>(0)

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
  const [currentCycle, setCurrentCycle] = useState<{cycleNumber: number, startDate: string, endDate: string, isActive: boolean} | null>(null)
  const [currentWeek, setCurrentWeek] = useState<{weekNumber: number, startDate: string, endDate: string} | null>(null)
  const [allCycles, setAllCycles] = useState<Array<{id: string, cycleNumber: number, startDate: string, endDate: string, isActive: boolean, isCompleted: boolean, _count: {weeks: number, contributions: number, payouts: number}}>>([])

  // Share Amounts Settings
  const [shareAmounts, setShareAmounts] = useState<ShareAmount[]>([])
  const [showAddShareAmountModal, setShowAddShareAmountModal] = useState<boolean>(false)
  const [newShareAmount, setNewShareAmount] = useState<number>(0)
  const [newShareDescription, setNewShareDescription] = useState<string>("")

  // Edit mode
  const [isEditMode, setIsEditMode] = useState<boolean>(false)

  useEffect(() => {
    if (session?.user?.ikiminaId) {
      fetchSettings()
      fetchPayoutAmounts()
      fetchShareAmounts()
      fetchCurrentCycle()
      fetchCurrentWeek()
      fetchAllCycles()
    }
  }, [session?.user?.ikiminaId])

  const fetchCurrentCycle = async () => {
    try {
      const response = await fetch('/api/cycles?current=true')
      if (response.ok) {
        const cycles = await response.json()
        if (cycles && cycles.length > 0) {
          setCurrentCycle(cycles[0])
        }
      }
    } catch (error) {
      console.error('Error fetching current cycle:', error)
    }
  }

  const fetchCurrentWeek = async () => {
    try {
      const response = await fetch('/api/weeks?current=true')
      if (response.ok) {
        const data = await response.json()
        if (data.week) {
          setCurrentWeek(data.week)
        }
      }
    } catch (error) {
      console.error('Error fetching current week:', error)
    }
  }

  const fetchAllCycles = async () => {
    if (!session?.user?.ikiminaId) {
      return
    }
    
    try {
      const url = `/api/cycles?ikiminaId=${session.user.ikiminaId}`
      const response = await fetch(url)
      
      if (response.ok) {
        const data = await response.json()
        setAllCycles(data.cycles || [])
      }
    } catch (error) {
      console.error('Error fetching all cycles:', error)
    }
  }

  const toggleCycleStatus = async (cycleId: string, currentStatus: boolean) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/cycles/${cycleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update cycle status')
      }

      const data = await response.json()
      showSuccess(data.message)

      // Refresh all data
      await fetchAllCycles()
      await fetchCurrentCycle()
      await fetchCurrentWeek()
    } catch (error) {
      console.error('Error toggling cycle status:', error)
      showError(error instanceof Error ? error.message : 'Failed to update cycle status')
    } finally {
      setLoading(false)
    }
  }

  const fetchSettings = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (!response.ok) throw new Error("Failed to fetch settings")

      const data = await response.json()
      
      // Contribution settings
      setContributionAmount(data.contributionAmount || 0)
      setShareAmountPerContribution(data.shareAmountPerContribution || 0)
      setCycleFrequency(data.cycleFrequency || "WEEKLY")
      setGracePeriodDays(data.gracePeriodDays || 7)
      setLateFeeBeforePayout(data.lateFeeBeforePayout || 0)
      setLateFeeAfterPayout(data.lateFeeAfterPayout || 0)

      // Payout settings
      setPayoutRules(data.payoutRules || "")
      setPayoutRotationEnabled(data.payoutRotationEnabled ?? true)

      // Bank balance is loaded per cycle, no global setting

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
      showError("Failed to load settings")
    } finally {
      setLoading(false)
    }
  }

  const fetchPayoutAmounts = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      const response = await fetch(`/api/payout-amounts?ikiminaId=${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        setPayoutAmounts(data)
      }
    } catch (error) {
      console.error("Error fetching payout amounts:", error)
    }
  }

  const handleAddPayoutAmount = async () => {
    if (!session?.user?.ikiminaId || newPayoutAmount <= 0) {
      showError("Please enter a valid amount")
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/payout-amounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: newPayoutAmount,
          description: newPayoutDescription,
          ikiminaId: session.user.ikiminaId,
          isActive: payoutAmounts.length === 0, // First one is active by default
        }),
      })

      if (!response.ok) throw new Error('Failed to add payout amount')

      showSuccess('Payout amount added successfully')
      setShowAddPayoutModal(false)
      setNewPayoutAmount(0)
      setNewPayoutDescription('')
      await fetchPayoutAmounts()
    } catch (error) {
      console.error('Error adding payout amount:', error)
      showError(error instanceof Error ? error.message : 'Failed to add payout amount')
    } finally {
      setLoading(false)
    }
  }

  const handleSetActivePayoutAmount = async (id: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/payout-amounts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: true }),
      })

      if (!response.ok) throw new Error('Failed to set active payout amount')

      showSuccess('Active payout amount updated for current cycle')
      await fetchPayoutAmounts()
    } catch (error) {
      console.error('Error setting active payout amount:', error)
      showError(error instanceof Error ? error.message : 'Failed to update payout amount')
    } finally {
      setLoading(false)
    }
  }

  const handleDeletePayoutAmount = async (id: string) => {
    if (!confirm('Are you sure you want to delete this payout amount?')) return

    try {
      setLoading(true)
      const response = await fetch(`/api/payout-amounts/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete payout amount')
      }

      showSuccess('Payout amount deleted successfully')
      await fetchPayoutAmounts()
    } catch (error) {
      console.error('Error deleting payout amount:', error)
      showError(error instanceof Error ? error.message : 'Failed to delete payout amount')
    } finally {
      setLoading(false)
    }
  }

  // Share Amounts Functions
  const fetchShareAmounts = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      const response = await fetch(`/api/share-amounts?ikiminaId=${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        setShareAmounts(data)
      }
    } catch (error) {
      console.error("Error fetching share amounts:", error)
    }
  }

  const handleAddShareAmount = async () => {
    if (!session?.user?.ikiminaId || newShareAmount <= 0) {
      showError("Please enter a valid amount")
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/share-amounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: newShareAmount,
          description: newShareDescription,
          ikiminaId: session.user.ikiminaId,
          isDefault: shareAmounts.length === 0,
          isActive: true,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error('API Error:', errorData)
        throw new Error(errorData.error || 'Failed to add share amount')
      }

      showSuccess('Share amount added successfully')
      setShowAddShareAmountModal(false)
      setNewShareAmount(0)
      setNewShareDescription('')
      await fetchShareAmounts()
    } catch (error) {
      console.error('Error adding share amount:', error)
      showError(error instanceof Error ? error.message : 'Failed to add share amount')
    } finally {
      setLoading(false)
    }
  }

  const handleSetDefaultShareAmount = async (id: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/share-amounts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isDefault: true }),
      })

      if (!response.ok) throw new Error('Failed to set default share amount')

      showSuccess('Default share amount updated')
      await fetchShareAmounts()
    } catch (error) {
      console.error('Error setting default share amount:', error)
      showError(error instanceof Error ? error.message : 'Failed to update share amount')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleShareAmountStatus = async (id: string, currentStatus: boolean) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/share-amounts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
      })

      if (!response.ok) throw new Error('Failed to update share amount status')

      showSuccess(`Share amount ${!currentStatus ? 'activated' : 'deactivated'} successfully`)
      await fetchShareAmounts()
    } catch (error) {
      console.error('Error toggling share amount status:', error)
      showError(error instanceof Error ? error.message : 'Failed to update share amount')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteShareAmount = async (id: string) => {
    if (!confirm('Are you sure you want to delete this share amount?')) return

    try {
      setLoading(true)
      const response = await fetch(`/api/share-amounts/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete share amount')
      }

      showSuccess('Share amount deleted successfully')
      await fetchShareAmounts()
    } catch (error) {
      console.error('Error deleting share amount:', error)
      showError(error instanceof Error ? error.message : 'Failed to delete share amount')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveCycleBankBalance = async () => {
    if (!selectedCycleForBalance) {
      showError("Please select a cycle")
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/cycles/${selectedCycleForBalance}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankBalance: bankBalanceAmount }),
      })

      if (!response.ok) throw new Error('Failed to update bank balance')

      showSuccess('Bank balance updated successfully')
      await fetchAllCycles()
      setIsEditMode(false)
    } catch (error) {
      console.error('Error updating bank balance:', error)
      showError(error instanceof Error ? error.message : 'Failed to update bank balance')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSettings = async () => {
    if (!session?.user?.ikiminaId) {
      showError("No IKIMINA selected")
      return
    }

    try {
      setLoading(true)

      const settingsData: Partial<IKIMINASettings> = {}

      if (activeTab === "contribution") {
        settingsData.contributionAmount = contributionAmount
        settingsData.shareAmountPerContribution = shareAmountPerContribution
        settingsData.cycleFrequency = cycleFrequency
        settingsData.gracePeriodDays = gracePeriodDays
        settingsData.lateFeeBeforePayout = lateFeeBeforePayout
        settingsData.lateFeeAfterPayout = lateFeeAfterPayout
      } else if (activeTab === "payout") {
        settingsData.payoutRules = payoutRules
      } else if (activeTab === "bank-balance") {
        // Bank balance is saved per cycle via separate API
        if (selectedCycleForBalance) {
          await handleSaveCycleBankBalance()
        }
        return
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

      showSuccess("Settings saved successfully!")
      setIsEditMode(false)
      await fetchSettings()
      await fetchCurrentCycle()
      await fetchAllCycles()
    } catch (error) {
      console.error("Error saving settings:", error)
      showError(error instanceof Error ? error.message : "Failed to save settings")
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    {
      id: "contribution" as const,
      label: "Contribution Settings",
      icon: DollarSign,
    },
    { id: "payout" as const, label: "Payout Settings", icon: CreditCard },
    { id: "bank-balance" as const, label: "Cycle Bank Balance", icon: Home },
    {
      id: "double-purchase" as const,
      label: "Double Purchase Settings",
      icon: RefreshCw,
    },
    { id: "loan" as const, label: "Loan Settings", icon: Briefcase },
    { id: "share-amounts" as const, label: "Member Share Amounts", icon: Gem },
    { id: "cycle-settings" as const, label: "Cycle Settings", icon: Settings },
  ];

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Hero Header */}
        <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-center gap-4 text-white">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">Settings Management</h1>
              <p className="text-gray-100 text-lg">
                Configure all IKIMINA settings and rules
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-t-2xl shadow-xl border border-gray-100">
          <div className="border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
            <nav className="flex overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    whitespace-nowrap py-4 px-6 font-semibold text-sm flex items-center gap-2 transition-all relative
                    ${
                      activeTab === tab.id
                        ? "text-gray-900 bg-white shadow-sm"
                        : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
                    }
                  `}
                >
                  <span className="text-lg">{<tab.icon className="w-5 h-5" />}</span>
                  {tab.label}
                  {activeTab === tab.id && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-gray-600 to-gray-700 rounded-t-full"></div>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-b-2xl shadow-xl border-x border-b border-gray-100 p-8">
          {activeTab === "contribution" && (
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
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                      <div className="text-xs font-semibold text-purple-600 mb-2">Cycle Frequency</div>
                      <div className="text-2xl font-bold text-gray-900">{cycleFrequency === 'WEEKLY' ? 'Weekly' : 'Monthly'}</div>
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
                    Cycle Frequency
                  </label>
                  <select
                    value={cycleFrequency}
                    onChange={(e) => setCycleFrequency(e.target.value as "WEEKLY" | "MONTHLY")}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent bg-white text-gray-900 font-medium"
                  >
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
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
          )}

          {activeTab === "payout" && (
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
          )}

          {activeTab === "bank-balance" && (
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
                                {((cycle as any).bankBalance || 0).toLocaleString()} RWF
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setSelectedCycleForBalance(cycle.id)
                                setBankBalanceAmount((cycle as any).bankBalance || 0)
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

          {activeTab === "share-amounts" && (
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
          )}

          {activeTab === "cycle-settings" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Cycle Settings</h2>
                <p className="text-sm text-gray-600 mb-6">
                  Manage cycle configuration and view current active cycle information
                </p>
              </div>

              {/* Current Cycle Indicator */}
              {currentCycle && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-400 rounded-xl p-6 shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-green-500 rounded-full p-3 shadow-md">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-green-900">You Are Currently On</h3>
                        <p className="text-sm text-green-700">Active cycle running</p>
                      </div>
                    </div>
                    <div className="bg-green-500 text-white px-4 py-2 rounded-lg shadow-md">
                      <span className="text-xs font-medium">ACTIVE</span>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-lg p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-center pb-4 border-b">
                      <div className="text-center">
                        <span className="text-sm font-medium text-gray-600 block mb-1">Cycle Number</span>
                        <span className="text-4xl font-bold text-green-600">#{currentCycle.cycleNumber}</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-6 pt-2">
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full mb-2">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <span className="text-xs text-gray-600 block mb-1">Start Date</span>
                        <p className="font-bold text-gray-900 text-sm">
                          {new Date(currentCycle.startDate).toLocaleDateString('en-US', { 
                            weekday: 'short',
                            month: 'short', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </p>
                      </div>
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center w-10 h-10 bg-orange-100 rounded-full mb-2">
                          <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <span className="text-xs text-gray-600 block mb-1">End Date</span>
                        <p className="font-bold text-gray-900 text-sm">
                          {new Date(currentCycle.endDate).toLocaleDateString('en-US', { 
                            weekday: 'short',
                            month: 'short', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Current Position in Cycle */}
                    <div className="mt-4 pt-4 border-t">
                      {(() => {
                        const startDate = new Date(currentCycle.startDate);
                        const today = new Date();
                        const diffTime = today.getTime() - startDate.getTime();
                        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                        const diffWeeks = Math.floor(diffDays / 7);
                        const diffMonths = Math.floor(diffDays / 30);
                        
                        // Get the next Sunday from start date
                        const getNextSunday = (date: Date) => {
                          const result = new Date(date);
                          const day = result.getDay();
                          const daysUntilSunday = day === 0 ? 7 : 7 - day;
                          result.setDate(result.getDate() + daysUntilSunday);
                          return result;
                        };
                        
                        // Count Sundays since start
                        let sundayCount = 0;
                        let currentSunday = startDate.getDay() === 0 ? new Date(startDate) : getNextSunday(startDate);
                        while (currentSunday <= today) {
                          sundayCount++;
                          currentSunday = new Date(currentSunday);
                          currentSunday.setDate(currentSunday.getDate() + 7);
                        }
                        
                        const monthName = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                        
                        return (
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 text-center">
                              <div className="text-2xl font-bold text-purple-700">{diffDays + 1}</div>
                              <div className="text-xs text-purple-600 font-medium mt-1">
                                {diffDays + 1 === 1 ? 'Day' : 'Days'} in Cycle
                              </div>
                            </div>
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 text-center border-2 border-blue-300">
                              <div className="text-xs text-blue-600 font-medium mb-1">WEEK</div>
                              <div className="text-3xl font-extrabold text-blue-700">
                                {sundayCount > 0 ? sundayCount : '0'}
                              </div>
                              <div className="text-xs text-blue-600 font-medium mt-1">
                                of Cycle
                              </div>
                            </div>
                            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 text-center">
                              <div className="text-2xl font-bold text-indigo-700">
                                {sundayCount > 0 ? `${sundayCount}${sundayCount === 1 ? 'st' : sundayCount === 2 ? 'nd' : sundayCount === 3 ? 'rd' : 'th'}` : 'Before 1st'}
                              </div>
                              <div className="text-xs text-indigo-600 font-medium mt-1">
                                Sunday
                              </div>
                            </div>
                            <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 text-center">
                              <div className="text-sm font-bold text-teal-700 truncate">{monthName}</div>
                              <div className="text-xs text-teal-600 font-medium mt-1">
                                {diffMonths > 0 ? `Month ${diffMonths + 1}` : 'Month 1'} of Cycle
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {!currentCycle && (
                <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div>
                      <p className="font-medium text-yellow-900">No Active Cycle</p>
                      <p className="text-sm text-yellow-700">Configure cycle settings below to start tracking cycles</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Cycle Configuration */}
              <div className="space-y-6">
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Cycle Period Configuration</h3>
                      <p className="text-sm text-gray-600 mt-1">Set or adjust your cycle start date</p>
                    </div>
                    {currentCycle && (
                      <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                        Active Cycle
                      </span>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cycle Start Date *
                      </label>
                      <input
                        type="date"
                        value={cycleDate}
                        onChange={(e) => setCycleDate(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        {cycleFrequency === 'WEEKLY' 
                          ? 'Select any day as your cycle start day (weeks will be calculated as Tue-Mon)' 
                          : 'Select the first day of the cycle'}
                      </p>
                    </div>

                    {currentCycle && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex gap-3">
                          <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          <div className="text-sm text-amber-800">
                            <p className="font-semibold mb-1">Changing the cycle start date</p>
                            <p>Adjusting the start date will recalculate all weeks/months and may affect existing contribution records. Proceed with caution.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Current Cycle Info */}
                {cycleDate && (
                  <div className="bg-white border-2 border-indigo-300 rounded-xl shadow-lg overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-white">Cycle Information</h3>
                            <p className="text-indigo-100 text-sm">Your current cycle progress</p>
                          </div>
                        </div>
                        <div className="hidden sm:flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="text-white font-medium text-sm">365 Days</span>
                        </div>
                      </div>
                    </div>

                    {/* Cycle Start Info */}
                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 px-6 py-4 border-b border-indigo-200">
                      <div className="flex items-center justify-between flex-wrap gap-4">
                        <div>
                          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide mb-1">Started On</p>
                          <p className="text-lg font-bold text-gray-900">
                            {new Date(cycleDate).toLocaleDateString('en-US', { 
                              weekday: 'long',
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border border-indigo-200">
                          <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                          </svg>
                          <span className="text-sm font-semibold text-gray-700">
                            {cycleFrequency === 'WEEKLY' ? 'Weekly (Tue-Mon)' : 'Monthly Cycle'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Current Position in Cycle */}
                    {currentCycle && (
                      <div className="p-6">
                        {(() => {
                          const startDate = new Date(currentCycle.startDate);
                          const today = new Date();
                          const diffTime = today.getTime() - startDate.getTime();
                          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                          
                          // Calculate week number based on Tuesday-Monday weeks
                          let weekNumber = 1;
                          let nextWeekStart = new Date(startDate);
                          const startDay = startDate.getDay();
                          const daysUntilTuesday = startDay <= 2 ? (2 - startDay) : (9 - startDay);
                          nextWeekStart.setDate(nextWeekStart.getDate() + daysUntilTuesday);
                          
                          while (nextWeekStart <= today) {
                            weekNumber++;
                            nextWeekStart.setDate(nextWeekStart.getDate() + 7);
                          }
                          
                          weekNumber = Math.min(weekNumber, 52);
                          
                          // Calculate which month of the cycle
                          const startYear = startDate.getFullYear();
                          const startMonth = startDate.getMonth();
                          const todayYear = today.getFullYear();
                          const todayMonth = today.getMonth();
                          const monthsInCycle = (todayYear - startYear) * 12 + (todayMonth - startMonth) + 1;
                          const cappedMonths = Math.min(monthsInCycle, 12);
                          
                          const monthName = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                          const dayOfWeek = today.toLocaleDateString('en-US', { weekday: 'long' });
                          const dayProgress = ((diffDays + 1) / 365) * 100;
                          const weekProgress = (weekNumber / 52) * 100;
                          
                          return (
                            <>
                              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Current Progress</p>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                {/* Days Card */}
                                <div className="relative bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white shadow-lg overflow-hidden">
                                  <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
                                  <div className="relative">
                                    <div className="flex items-center gap-2 mb-3">
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      <span className="text-xs font-semibold uppercase tracking-wide">Days</span>
                                    </div>
                                    <div className="text-4xl font-extrabold mb-1">{diffDays + 1}</div>
                                    <div className="text-purple-100 text-sm font-medium">of 365 days</div>
                                    <div className="mt-3 bg-white/20 rounded-full h-1.5">
                                      <div className="bg-white rounded-full h-1.5 transition-all" style={{ width: `${Math.min(dayProgress, 100)}%` }}></div>
                                    </div>
                                  </div>
                                </div>

                                {/* Week Card - Using database week number */}
                                <div className="relative bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white shadow-lg overflow-hidden border-2 border-blue-400">
                                  <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
                                  <div className="relative">
                                    <div className="flex items-center gap-2 mb-3">
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                      </svg>
                                      <span className="text-xs font-semibold uppercase tracking-wide">Week</span>
                                    </div>
                                    <div className="text-4xl font-extrabold mb-1">{currentWeek?.weekNumber || weekNumber}</div>
                                    <div className="text-blue-100 text-sm font-medium">of 52 weeks</div>
                                    <div className="mt-3 bg-white/20 rounded-full h-1.5">
                                      <div className="bg-white rounded-full h-1.5 transition-all" style={{ width: `${Math.min(weekProgress, 100)}%` }}></div>
                                    </div>
                                    {currentWeek && (
                                      <div className="mt-2 text-xs text-blue-100">
                                        {new Date(currentWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentWeek.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Day of Week Card */}
                                <div className="relative bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-5 text-white shadow-lg overflow-hidden">
                                  <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
                                  <div className="relative">
                                    <div className="flex items-center gap-2 mb-3">
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      <span className="text-xs font-semibold uppercase tracking-wide">Today</span>
                                    </div>
                                    <div className="text-2xl font-extrabold mb-1">{dayOfWeek}</div>
                                    <div className="text-indigo-100 text-sm font-medium">
                                      {cycleFrequency === 'WEEKLY' ? 'Tue-Mon week' : 'Current day'}
                                    </div>
                                  </div>
                                </div>

                                {/* Month Card */}
                                <div className="relative bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl p-5 text-white shadow-lg overflow-hidden">
                                  <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
                                  <div className="relative">
                                    <div className="flex items-center gap-2 mb-3">
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                      </svg>
                                      <span className="text-xs font-semibold uppercase tracking-wide">Month</span>
                                    </div>
                                    <div className="text-lg font-bold mb-1 leading-tight">{monthName}</div>
                                    <div className="text-teal-100 text-sm font-medium">Month {cappedMonths} of 12</div>
                                  </div>
                                </div>
                              </div>

                              {/* Overall Progress Bar */}
                              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-sm font-semibold text-gray-700">Overall Cycle Progress</span>
                                  <span className="text-sm font-bold text-indigo-600">{dayProgress.toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                                  <div 
                                    className="bg-gradient-to-r from-indigo-500 to-blue-500 h-3 rounded-full transition-all duration-500 ease-out"
                                    style={{ width: `${Math.min(dayProgress, 100)}%` }}
                                  ></div>
                                </div>
                                <div className="flex justify-between mt-2 text-xs text-gray-500">
                                  <span>Day 1</span>
                                  <span>Day {diffDays + 1} of 365</span>
                                  <span>Day 365</span>
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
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
                          ? ' Weekly cycles track contributions using Tuesday-Monday weeks for 52 weeks (365 days).' 
                          : ' Monthly cycles track contributions across 12 calendar months (365 days).'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cycles List */}
                <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                  <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-blue-50 border-b border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      All Cycles ({allCycles.length})
                    </h3>
                  </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Cycle
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Start Date
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              End Date
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Weeks
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Contributions
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Payouts
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {allCycles.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="px-6 py-12 text-center">
                                <div className="flex flex-col items-center justify-center">
                                  <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  <p className="text-gray-500 font-medium mb-2">No Cycles Found</p>
                                  <p className="text-gray-400 text-sm">Create your first cycle by setting a cycle start date above and clicking "Create Cycle"</p>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            allCycles.map((cycle) => (
                              <tr 
                                key={cycle.id}
                                className={`transition-colors ${
                                  cycle.isActive 
                                    ? 'bg-green-50 hover:bg-green-100' 
                                    : 'hover:bg-gray-50'
                                }`}
                              >
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-gray-900">
                                    Cycle {cycle.cycleNumber}
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  {cycle.isActive && (
                                    <span className="px-2.5 py-1 bg-green-600 text-white text-xs font-semibold rounded-full inline-flex items-center gap-1">
                                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                      </svg>
                                      Active
                                    </span>
                                  )}
                                  {!cycle.isActive && !cycle.isCompleted && (
                                    <span className="px-2.5 py-1 bg-gray-200 text-gray-700 text-xs font-semibold rounded-full">
                                      Inactive
                                    </span>
                                  )}
                                  {cycle.isCompleted && (
                                    <span className="px-2.5 py-1 bg-blue-600 text-white text-xs font-semibold rounded-full inline-flex items-center gap-1">
                                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                      </svg>
                                      Completed
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {new Date(cycle.startDate).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric', 
                                  year: 'numeric' 
                                })}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {new Date(cycle.endDate).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric', 
                                  year: 'numeric' 
                                })}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <span className={`text-sm font-semibold ${cycle.isActive ? 'text-green-700' : 'text-gray-700'}`}>
                                  {cycle._count?.weeks || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <span className={`text-sm font-semibold ${cycle.isActive ? 'text-green-700' : 'text-gray-700'}`}>
                                  {cycle._count?.contributions || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <span className={`text-sm font-semibold ${cycle.isActive ? 'text-green-700' : 'text-gray-700'}`}>
                                  {cycle._count?.payouts || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <button
                                  onClick={() => toggleCycleStatus(cycle.id, cycle.isActive)}
                                  disabled={loading}
                                  className={`px-3 py-1.5 rounded-md font-medium text-xs transition-all inline-flex items-center gap-1.5 ${
                                    cycle.isActive
                                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                                      : 'bg-green-600 text-white hover:bg-green-700 shadow-sm'
                                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                  {cycle.isActive ? (
                                    <>
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                      </svg>
                                      Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      Activate
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                {/* Helpful Tips */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">📋 Cycle Rules</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span><strong>Ordinary year:</strong> Each cycle runs for 365 days from the Cycle Start Date</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span><strong>Weekly cycles:</strong> Weeks run Tuesday → Monday. Week 1 starts on your Cycle Start Date (may be partial). Maximum 52 weeks recorded.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span><strong>Monthly cycles:</strong> Months follow calendar months. Month 1 is the month containing your Cycle Start Date. Maximum 12 months recorded.</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span>Counting is anchored to the Cycle Start Date, not January 1st</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSaveSettings}
                  disabled={loading || !cycleDate}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Saving...</span>
                    </>
                  ) : currentCycle ? (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span>Update Cycle Period</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Create Cycle</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Payout Amount Modal */}
      {showAddPayoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Add Payout Amount</h3>
              <button
                onClick={() => {
                  setShowAddPayoutModal(false)
                  setNewPayoutAmount(0)
                  setNewPayoutDescription('')
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount (RWF) *
                </label>
                <input
                  type="number"
                  value={newPayoutAmount || ''}
                  onChange={(e) => setNewPayoutAmount(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  placeholder="Enter amount"
                  min="0"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={newPayoutDescription}
                  onChange={(e) => setNewPayoutDescription(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  placeholder="e.g., Standard payout, Special bonus, etc."
                />
              </div>

              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                <p className="text-sm text-indigo-800">
                  {payoutAmounts.length === 0 
                    ? 'This will be set as the active payout amount for the current cycle.'
                    : 'You can set this as active after creation.'}
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddPayoutModal(false)
                  setNewPayoutAmount(0)
                  setNewPayoutDescription('')
                }}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleAddPayoutAmount}
                disabled={loading || newPayoutAmount <= 0}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Adding...' : 'Add Amount'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Share Amount Modal */}
      {showAddShareAmountModal && (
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
                onClick={() => {
                  setShowAddShareAmountModal(false)
                  setNewShareAmount(0)
                  setNewShareDescription('')
                }}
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
      )}
    </DashboardLayout>
  )
}
