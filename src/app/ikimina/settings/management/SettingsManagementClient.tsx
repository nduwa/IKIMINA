"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"
import { ContributionSettings } from "@/components/IKIMINA/settings/ContributionSettings"
import { PayoutSettings } from "@/components/IKIMINA/settings/PayoutSettings"
import { BankBalanceSettings } from "@/components/IKIMINA/settings/BankBalanceSettings"
import { DoublePurchaseSettings } from "@/components/IKIMINA/settings/DoublePurchaseSettings"
import { LoanSettings } from "@/components/IKIMINA/settings/LoanSettings"
import { ShareAmountsSettings } from "@/components/IKIMINA/settings/ShareAmountsSettings"
import { CycleSettings } from "@/components/IKIMINA/settings/CycleSettings"
import { AddPayoutModal } from "@/components/IKIMINA/settings/AddPayoutModal"
import { AddShareAmountModal } from "@/components/IKIMINA/settings/AddShareAmountModal"
import { CreateCycleModal } from "@/components/IKIMINA/settings/CreateCycleModal"
import { EditCycleModal } from "@/components/IKIMINA/settings/EditCycleModal"

interface IKIMINASettings {
  contributionAmount?: number
  shareAmountPerContribution?: number
  cycleFrequency?: "WEEKLY" | "MONTHLY"
  payoutRules?: string
  gracePeriodDays?: number
  lateFeeBeforePayout?: number
  lateFeeAfterPayout?: number
  penaltyRules?: string
  doublePurchaseEnabled?: boolean
  doublePurchaseRates?: string
  doublePurchaseRules?: string
  loanRules?: string
  maxLoanAmount?: number
  loanInterestRate?: number
  loanDurationMonths?: number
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
  const [currentCycle, setCurrentCycle] = useState<{cycleNumber: number, startDate: string, endDate: string, isActive: boolean, name?: string, bankBalance?: number} | null>(null)
  const [currentWeek, setCurrentWeek] = useState<{weekNumber: number, startDate: string, endDate: string} | null>(null)
  const [allCycles, setAllCycles] = useState<Array<{id: string, cycleNumber: number, name?: string, startDate: string, endDate: string, isActive: boolean, isCompleted: boolean, bankBalance?: number, totalWeeks?: number, totalMonths?: number, _count: {weeks: number, contributions: number, payouts: number}}>>([])
  const [showNewCycleModal, setShowNewCycleModal] = useState<boolean>(false)
  const [newCycleName, setNewCycleName] = useState<string>("")
  const [newCycleStartDate, setNewCycleStartDate] = useState<string>("")
  const [newCycleEndDate, setNewCycleEndDate] = useState<string>("")
  const [newCycleFrequency, setNewCycleFrequency] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY')
  const [newCycleWeekStartDay, setNewCycleWeekStartDay] = useState<string>('Tuesday')
  const [newCycleWeekEndDay, setNewCycleWeekEndDay] = useState<string>('Monday')
  const [newCycleMonthStartDate, setNewCycleMonthStartDate] = useState<number>(1)
  const [newCycleMonthEndDate, setNewCycleMonthEndDate] = useState<number>(31)
  const [showEditCycleModal, setShowEditCycleModal] = useState<boolean>(false)
  const [editingCycle, setEditingCycle] = useState<{id: string, cycleNumber: number, name?: string, startDate: string, endDate: string} | null>(null)
  const [editCycleName, setEditCycleName] = useState<string>("")
  const [editCycleStartDate, setEditCycleStartDate] = useState<string>("")
  const [editCycleEndDate, setEditCycleEndDate] = useState<string>("")
  const [cycleFilter, setCycleFilter] = useState<"all" | "active" | "completed" | "inactive">("all")
  const [cycleSearchTerm, setCycleSearchTerm] = useState<string>("")
  const [showCycleDetails, setShowCycleDetails] = useState<string | null>(null)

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
      console.log('No ikiminaId available for fetching cycles')
      return
    }
    
    try {
      const url = `/api/cycles?ikiminaId=${session.user.ikiminaId}`
      console.log('Fetching cycles from:', url)
      const response = await fetch(url)
      
      if (response.ok) {
        const data = await response.json()
        console.log('Cycles API response:', data)
        // API returns array directly, not wrapped in {cycles: [...]}
        const cycles = Array.isArray(data) ? data : (data.cycles || [])
        console.log('Setting cycles:', cycles)
        setAllCycles(cycles)
      } else {
        console.error('Failed to fetch cycles:', response.status, response.statusText)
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

  const handleCreateNewCycle = async () => {
    if (!session?.user?.ikiminaId) {
      showError("No IKIMINA selected")
      return
    }

    if (!newCycleStartDate) {
      showError("Please select a cycle start date")
      return
    }

    if (!newCycleEndDate) {
      showError("Please select a cycle end date")
      return
    }

    try {
      setLoading(true)

      const response = await fetch('/api/cycles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ikiminaId: session.user.ikiminaId,
          name: newCycleName || undefined,
          startDate: newCycleStartDate,
          endDate: newCycleEndDate,
          frequency: newCycleFrequency,
          weekStartDay: newCycleFrequency === 'WEEKLY' ? newCycleWeekStartDay : undefined,
          weekEndDay: newCycleFrequency === 'WEEKLY' ? newCycleWeekEndDay : undefined,
          monthStartDate: newCycleFrequency === 'MONTHLY' ? newCycleMonthStartDate : undefined,
          monthEndDate: newCycleFrequency === 'MONTHLY' ? newCycleMonthEndDate : undefined,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create cycle')
      }

      const result = await response.json()
      console.log('Cycle created successfully:', result)

      showSuccess('Cycle created successfully')
      
      // Fetch updated data BEFORE closing modal
      console.log('Fetching updated cycles...')
      await fetchAllCycles()
      await fetchCurrentCycle()
      
      // Update cycle frequency if changed
      if (newCycleFrequency !== cycleFrequency) {
        setCycleFrequency(newCycleFrequency)
      }
      
      // Close modal and reset form
      setShowNewCycleModal(false)
      setNewCycleName('')
      setNewCycleStartDate('')
      setNewCycleFrequency('WEEKLY')
      
      console.log('All cycles after creation:', allCycles)
    } catch (error) {
      console.error('Error creating cycle:', error)
      showError(error instanceof Error ? error.message : 'Failed to create cycle')
    } finally {
      setLoading(false)
    }
  }

  const getFilteredCycles = () => {
    let filtered = allCycles
    
    // Apply status filter
    if (cycleFilter === 'active') {
      filtered = filtered.filter(c => c.isActive)
    } else if (cycleFilter === 'completed') {
      filtered = filtered.filter(c => c.isCompleted)
    } else if (cycleFilter === 'inactive') {
      filtered = filtered.filter(c => !c.isActive && !c.isCompleted)
    }
    
    // Apply search filter
    if (cycleSearchTerm) {
      filtered = filtered.filter(c => 
        c.cycleNumber.toString().includes(cycleSearchTerm) ||
        (c.name && c.name.toLowerCase().includes(cycleSearchTerm.toLowerCase()))
      )
    }
    
    return filtered
  }

  const handleUpdateCycle = async () => {
    if (!editingCycle) return

    if (!editCycleStartDate || !editCycleEndDate) {
      showError("Start and end dates are required")
      return
    }

    try {
      setLoading(true)

      const response = await fetch(`/api/cycles/${editingCycle.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editCycleName || undefined,
          startDate: editCycleStartDate,
          endDate: editCycleEndDate,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update cycle')
      }

      showSuccess('Cycle updated successfully')
      setShowEditCycleModal(false)
      setEditingCycle(null)
      await fetchAllCycles()
      await fetchCurrentCycle()
    } catch (error) {
      console.error('Error updating cycle:', error)
      showError(error instanceof Error ? error.message : 'Failed to update cycle')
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
    { id: "contribution" as const, label: "Contribution Settings", icon: "💰" },
    { id: "payout" as const, label: "Payout Settings", icon: "💵" },
    { id: "bank-balance" as const, label: "Cycle Bank Balance", icon: "🏦" },
    { id: "double-purchase" as const, label: "Double Purchase Settings", icon: "🔄" },
    { id: "loan" as const, label: "Loan Settings", icon: "💼" },
    { id: "share-amounts" as const, label: "Member Share Amounts", icon: "💎" },
    { id: "cycle-settings" as const, label: "Cycle Settings", icon: "🔄" },
  ]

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
                  <span className="text-lg">{tab.icon}</span>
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
            <ContributionSettings
              contributionAmount={contributionAmount}
              setContributionAmount={setContributionAmount}
              shareAmountPerContribution={shareAmountPerContribution}
              setShareAmountPerContribution={setShareAmountPerContribution}
              gracePeriodDays={gracePeriodDays}
              setGracePeriodDays={setGracePeriodDays}
              lateFeeBeforePayout={lateFeeBeforePayout}
              setLateFeeBeforePayout={setLateFeeBeforePayout}
              lateFeeAfterPayout={lateFeeAfterPayout}
              setLateFeeAfterPayout={setLateFeeAfterPayout}
              isEditMode={isEditMode}
              setIsEditMode={setIsEditMode}
              loading={loading}
              handleSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === "payout" && (
            <PayoutSettings
              payoutAmounts={payoutAmounts}
              payoutRules={payoutRules}
              isEditMode={isEditMode}
              loading={loading}
              setShowAddPayoutModal={setShowAddPayoutModal}
              setIsEditMode={setIsEditMode}
              setPayoutRules={setPayoutRules}
              handleSetActivePayoutAmount={handleSetActivePayoutAmount}
              handleDeletePayoutAmount={handleDeletePayoutAmount}
              handleSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === "bank-balance" && (
            <BankBalanceSettings
              allCycles={allCycles}
              selectedCycleForBalance={selectedCycleForBalance}
              bankBalanceAmount={bankBalanceAmount}
              isEditMode={isEditMode}
              loading={loading}
              setSelectedCycleForBalance={setSelectedCycleForBalance}
              setBankBalanceAmount={setBankBalanceAmount}
              setIsEditMode={setIsEditMode}
              handleSaveCycleBankBalance={handleSaveCycleBankBalance}
            />
          )}

          {activeTab === "double-purchase" && (
            <DoublePurchaseSettings
              doublePurchaseEnabled={doublePurchaseEnabled}
              doublePurchaseRates={doublePurchaseRates}
              doublePurchaseRules={doublePurchaseRules}
              isEditMode={isEditMode}
              loading={loading}
              setDoublePurchaseEnabled={setDoublePurchaseEnabled}
              setDoublePurchaseRates={setDoublePurchaseRates}
              setDoublePurchaseRules={setDoublePurchaseRules}
              setIsEditMode={setIsEditMode}
              handleSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === "loan" && (
            <LoanSettings
              maxLoanAmount={maxLoanAmount}
              loanInterestRate={loanInterestRate}
              loanRules={loanRules}
              loanDurationMonths={loanDurationMonths}
              isEditMode={isEditMode}
              loading={loading}
              setMaxLoanAmount={setMaxLoanAmount}
              setLoanInterestRate={setLoanInterestRate}
              setLoanRules={setLoanRules}
              setLoanDurationMonths={setLoanDurationMonths}
              setIsEditMode={setIsEditMode}
              handleSaveSettings={handleSaveSettings}
            />
          )}

          {activeTab === "share-amounts" && (
            <ShareAmountsSettings
              shareAmounts={shareAmounts}
              loading={loading}
              setShowAddShareAmountModal={setShowAddShareAmountModal}
              handleSetDefaultShareAmount={handleSetDefaultShareAmount}
              handleToggleShareAmountStatus={handleToggleShareAmountStatus}
              handleDeleteShareAmount={handleDeleteShareAmount}
            />
          )}

          {activeTab === "cycle-settings" && (
            <CycleSettings
              currentCycle={currentCycle}
              currentWeek={currentWeek}
              cycleFrequency={cycleFrequency}
              allCycles={allCycles}
              cycleSearchTerm={cycleSearchTerm}
              cycleFilter={cycleFilter}
              loading={loading}
              setShowNewCycleModal={setShowNewCycleModal}
              setCycleSearchTerm={setCycleSearchTerm}
              setCycleFilter={setCycleFilter}
              getFilteredCycles={getFilteredCycles}
              setEditingCycle={setEditingCycle}
              setEditCycleName={setEditCycleName}
              setEditCycleStartDate={setEditCycleStartDate}
              setEditCycleEndDate={setEditCycleEndDate}
              setShowEditCycleModal={setShowEditCycleModal}
              toggleCycleStatus={toggleCycleStatus}
            />
          )}
        </div>

      {/* Modals */}
      <AddPayoutModal
        show={showAddPayoutModal}
        onClose={() => {
          setShowAddPayoutModal(false)
          setNewPayoutAmount(0)
          setNewPayoutDescription('')
        }}
        payoutAmounts={payoutAmounts}
        newPayoutAmount={newPayoutAmount}
        setNewPayoutAmount={setNewPayoutAmount}
        newPayoutDescription={newPayoutDescription}
        setNewPayoutDescription={setNewPayoutDescription}
        loading={loading}
        handleAddPayoutAmount={handleAddPayoutAmount}
      />

      <AddShareAmountModal
        show={showAddShareAmountModal}
        onClose={() => {
          setShowAddShareAmountModal(false)
          setNewShareAmount(0)
          setNewShareDescription('')
        }}
        shareAmounts={shareAmounts}
        newShareAmount={newShareAmount}
        setNewShareAmount={setNewShareAmount}
        newShareDescription={newShareDescription}
        setNewShareDescription={setNewShareDescription}
        loading={loading}
        handleAddShareAmount={handleAddShareAmount}
      />

      <CreateCycleModal
        show={showNewCycleModal}
        onClose={() => {
          setShowNewCycleModal(false)
          setNewCycleName('')
          setNewCycleStartDate('')
          setNewCycleEndDate('')
          setNewCycleFrequency('WEEKLY')
          setNewCycleWeekStartDay('Tuesday')
          setNewCycleWeekEndDay('Monday')
          setNewCycleMonthStartDate(1)
          setNewCycleMonthEndDate(31)
        }}
        newCycleName={newCycleName}
        setNewCycleName={setNewCycleName}
        newCycleStartDate={newCycleStartDate}
        setNewCycleStartDate={setNewCycleStartDate}
        newCycleEndDate={newCycleEndDate}
        setNewCycleEndDate={setNewCycleEndDate}
        newCycleFrequency={newCycleFrequency}
        setNewCycleFrequency={setNewCycleFrequency}
        newCycleWeekStartDay={newCycleWeekStartDay}
        setNewCycleWeekStartDay={setNewCycleWeekStartDay}
        newCycleWeekEndDay={newCycleWeekEndDay}
        setNewCycleWeekEndDay={setNewCycleWeekEndDay}
        newCycleMonthStartDate={newCycleMonthStartDate}
        setNewCycleMonthStartDate={setNewCycleMonthStartDate}
        newCycleMonthEndDate={newCycleMonthEndDate}
        setNewCycleMonthEndDate={setNewCycleMonthEndDate}
        loading={loading}
        handleCreateCycle={handleCreateNewCycle}
      />

      <EditCycleModal
        show={showEditCycleModal}
        onClose={() => {
          setShowEditCycleModal(false)
          setEditingCycle(null)
        }}
        editingCycle={editingCycle}
        editCycleName={editCycleName}
        setEditCycleName={setEditCycleName}
        editCycleStartDate={editCycleStartDate}
        setEditCycleStartDate={setEditCycleStartDate}
        editCycleEndDate={editCycleEndDate}
        setEditCycleEndDate={setEditCycleEndDate}
        loading={loading}
        handleUpdateCycle={handleUpdateCycle}
        setEditingCycle={setEditingCycle}
      />
      </div>
    </DashboardLayout>
  )
}
