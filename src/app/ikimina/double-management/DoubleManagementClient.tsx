"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import CurrentCycleWeekBanner from "@/components/CurrentCycleWeekBanner"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"

interface Member {
  id: string
  fullName: string
  phone: string
  email?: string
}

interface Share {
  id: string
  shareNumber: number
  member: Member | null
}

interface DoublePayout {
  id: string
  share1Id: string
  share2Id: string
  amount: number
  paidAt: string
  cycleId: string
  share1: Share
  share2: Share
  cycle: {
    id: string
    cycleNumber: number
  }
}

interface DoubleRequest {
  id: string
  referenceNumber: string
  cost: number
  remainingCycles: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  requestedAt: string
  approvedAt: string | null
  rejectedAt: string | null
  rejectionReason: string | null
  doubleRateName: string | null
  doubleRateAmount: number | null
  share: Share
  shareId: string
  cycle?: {
    id: string
    cycleNumber: number
  }
}

export default function DoubleManagementClient() {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)

  const [shares, setShares] = useState<Share[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [payouts, setPayouts] = useState<any[]>([])
  const [doublePayouts, setDoublePayouts] = useState<DoublePayout[]>([])
  const [doubleRequests, setDoubleRequests] = useState<DoubleRequest[]>([])
  const [cycles, setCycles] = useState<any[]>([])
  const [activeCycle, setActiveCycle] = useState<{id: string, cycleNumber: number} | null>(null)
  const [currentWeek, setCurrentWeek] = useState<any>(null)
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [defaultPayoutAmount, setDefaultPayoutAmount] = useState<number>(0)

  const [showRequestModal, setShowRequestModal] = useState(false)
  
  // Request double states
  const [selectedMemberId, setSelectedMemberId] = useState("")
  const [selectedShareIds, setSelectedShareIds] = useState<string[]>([])
  const [requestCost, setRequestCost] = useState<number>(0)
  const [memberShares, setMemberShares] = useState<Share[]>([])
  const [expandedMembers, setExpandedMembers] = useState<Set<string>>(new Set())
  const [memberArrears, setMemberArrears] = useState<number>(0)
  const [memberPenalties, setMemberPenalties] = useState<number>(0)
  const [checkingMemberStatus, setCheckingMemberStatus] = useState(false)
  
  // Rejection modal states
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState("")
  const [rejectRequestId, setRejectRequestId] = useState<string | null>(null)
  const [rejectMemberId, setRejectMemberId] = useState<string | null>(null)
  const [rejectMode, setRejectMode] = useState<'single' | 'bulk'>('single')
  
  // Refund modal states
  const [showRefundModal, setShowRefundModal] = useState(false)
  const [refundReason, setRefundReason] = useState("")
  const [refundMemberId, setRefundMemberId] = useState<string | null>(null)
  const [refundReferenceNumber, setRefundReferenceNumber] = useState<string | null>(null)
  
  // Approval modal states
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [approvalRequestId, setApprovalRequestId] = useState<string | null>(null)
  const [approvalMemberId, setApprovalMemberId] = useState<string | null>(null)
  const [approvalReferenceNumber, setApprovalReferenceNumber] = useState<string | null>(null)
  const [approvalMode, setApprovalMode] = useState<'single' | 'bulk'>('single')
  const [selectedDoubleRate, setSelectedDoubleRate] = useState<string>("")
  const [doublePurchaseRates, setDoublePurchaseRates] = useState<{name: string, amount: number}[]>([])
  
  // Rejection modal states
  const [rejectReferenceNumber, setRejectReferenceNumber] = useState<string | null>(null)
  
  // Deny all modal states
  const [showDenyAllModal, setShowDenyAllModal] = useState(false)
  const [denyAllReason, setDenyAllReason] = useState("")
  const [denyAllReferenceNumber, setDenyAllReferenceNumber] = useState<string | null>(null)
  
  // Approve all by reference modal states
  const [showApproveAllByReferenceModal, setShowApproveAllByReferenceModal] = useState(false)
  const [approveAllReferenceNumber, setApproveAllReferenceNumber] = useState<string | null>(null)
  
  // Report modal states
  const [showReportModal, setShowReportModal] = useState(false)
  const [report, setReport] = useState<ReturnType<typeof generateReportData> | null>(null)
  
  // Pagination state
  const [page, setPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    if (session?.user?.ikiminaId) {
      fetchData()
      fetchActiveCycle()
      fetchCurrentWeek()
      fetchCycleFrequency()
      fetchDoubleRates()
    }
  }, [session])

  // Reset page when doubleRequests changes
  useEffect(() => {
    const groupedRequests = doubleRequests.reduce((acc, request) => {
      const refNum = request.referenceNumber
      if (!acc[refNum]) acc[refNum] = []
      return acc
    }, {} as Record<string, any[]>)
    const groups = Object.entries(groupedRequests)
    const totalPages = Math.ceil(groups.length / pageSize)
    if (page > totalPages && totalPages > 0) setPage(1)
  }, [doubleRequests, page])

  const fetchActiveCycle = async () => {
    try {
      const response = await fetch('/api/cycles?current=true')
      if (response.ok) {
        const cycles = await response.json()
        if (cycles && cycles.length > 0) {
          setActiveCycle({ id: cycles[0].id, cycleNumber: cycles[0].cycleNumber })
        }
      }
    } catch (error) {
      console.error('Error fetching active cycle:', error)
    }
  }

  const fetchCurrentWeek = async () => {
    try {
      const response = await fetch('/api/weeks?current=true')
      if (response.ok) {
        const data = await response.json()
        if (data && data.week) {
          setCurrentWeek(data.week)
        }
      }
    } catch (error) {
      console.error('Error fetching current week:', error)
    }
  }

  const fetchCycleFrequency = async () => {
    try {
      const response = await fetch(`/api/ikimina/${session?.user?.ikiminaId}`)
      if (response.ok) {
        const ikimina = await response.json()
        setCycleFrequency(ikimina.cycleFrequency || "WEEKLY")
      }
      
      // Fetch active payout amount
      const payoutAmountsResponse = await fetch(`/api/payout-amounts?ikiminaId=${session?.user?.ikiminaId}`)
      if (payoutAmountsResponse.ok) {
        const payoutAmounts = await payoutAmountsResponse.json()
        const activeAmount = payoutAmounts.find((p: any) => p.isActive)
        setDefaultPayoutAmount(activeAmount?.amount || 0)
      }
    } catch (error) {
      console.error('Error fetching cycle frequency:', error)
    }
  }

  const fetchDoubleRates = async () => {
    try {
      if (!session?.user?.ikiminaId) {
        console.log('No ikiminaId in session, skipping double rates fetch')
        return
      }
      
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (!response.ok) {
        console.error('Failed to fetch IKIMINA data:', response.status, response.statusText)
        return
      }
      
      const data = await response.json()
      if (data.doublePurchaseRates) {
        const rates = JSON.parse(data.doublePurchaseRates)
        setDoublePurchaseRates(Array.isArray(rates) ? rates : [])
      } else {
        setDoublePurchaseRates([])
      }
    } catch (error) {
      console.error('Error fetching double rates:', error)
      setDoublePurchaseRates([])
    }
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      const [sharesRes, membersRes, cyclesRes, doubleRequestsRes, payoutsRes, doublePayoutsRes] = await Promise.all([
        fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/members?ikiminaId=${session?.user?.ikiminaId}`),
        fetch("/api/cycles"),
        fetch(`/api/double-purchases?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/double-payouts?ikiminaId=${session?.user?.ikiminaId}`),
      ])

      if (sharesRes.ok) setShares(await sharesRes.json())
      if (membersRes.ok) setMembers(await membersRes.json())
      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json()
        setCycles(cyclesData.cycles || [])
      }
      if (doubleRequestsRes.ok) {
        const requestsData = await doubleRequestsRes.json()
        setDoubleRequests(requestsData)
      }
      if (payoutsRes.ok) {
        const payoutsData = await payoutsRes.json()
        setPayouts(payoutsData)
      }
      if (doublePayoutsRes.ok) {
        const doublePayoutsData = await doublePayoutsRes.json()
        setDoublePayouts(doublePayoutsData)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
      showError("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handlePayoutApprovedRequest = async (request: DoubleRequest) => {
    try {
      if (!activeCycle) {
        showError("No active cycle found")
        return
      }

      // Check if payout already exists for this share in the current cycle
      const alreadyPaid = payouts.some(p => 
        p.share?.id === request.share.id && p.cycle?.id === activeCycle.id
      )

      if (alreadyPaid) {
        showError("This share has already been paid out in the current cycle")
        return
      }

      setLoading(true)

      const payoutResponse = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareId: request.share.id,
          cycleId: activeCycle.id,
          amount: request.cost,
          payoutType: "DOUBLE_PURCHASE",
        }),
      })

      if (!payoutResponse.ok) {
        let errorMessage = "Failed to record payout"
        try {
          const error = await payoutResponse.json()
          errorMessage = error.error || errorMessage
        } catch {
          // Response body is empty or not JSON
        }
        throw new Error(errorMessage)
      }

      showSuccess(`Payout of ${request.cost.toLocaleString()} RWF recorded for Share #${request.share.shareNumber}`)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handlePayoutAllApprovedForMember = async (memberId: string) => {
    try {
      if (!activeCycle) {
        showError("No active cycle found")
        return
      }

      setLoading(true)

      const memberApprovedRequests = doubleRequests.filter(
        r => r.share.member?.id === memberId && r.status === 'APPROVED'
      )

      if (memberApprovedRequests.length === 0) {
        showError("No approved requests found for this member")
        return
      }

      // Filter out shares that have already been paid in this cycle
      const unpaidRequests = memberApprovedRequests.filter(request => 
        !payouts.some(p => p.share?.id === request.share.id && p.cycle?.id === activeCycle.id)
      )

      if (unpaidRequests.length === 0) {
        showError("All approved shares have already been paid out")
        return
      }

      const payoutPromises = unpaidRequests.map(request =>
        fetch("/api/payouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: request.share.id,
            cycleId: activeCycle.id,
            amount: request.cost,
            payoutType: "DOUBLE_PURCHASE",
          }),
        })
      )

      const responses = await Promise.all(payoutPromises)
      const failed = responses.filter(r => !r.ok)

      if (failed.length > 0) {
        throw new Error(`Failed to record ${failed.length} payout(s)`)
      }

      showSuccess(`Recorded ${unpaidRequests.length} payout(s) successfully`)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handlePayoutAllApprovedByReference = async (referenceNumber: string) => {
    try {
      if (!activeCycle) {
        showError("No active cycle found")
        return
      }

      setLoading(true)

      const referenceApprovedRequests = doubleRequests.filter(
        r => r.referenceNumber === referenceNumber && r.status === 'APPROVED'
      )

      if (referenceApprovedRequests.length === 0) {
        showError("No approved requests found with this reference number")
        return
      }

      // Filter out shares that have already been paid in this cycle
      const unpaidRequests = referenceApprovedRequests.filter(request => 
        !payouts.some(p => p.share?.id === request.share.id && p.cycle?.id === activeCycle.id)
      )

      if (unpaidRequests.length === 0) {
        showError("All approved shares have already been paid out")
        return
      }

      const payoutPromises = unpaidRequests.map(request =>
        fetch("/api/payouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: request.share.id,
            cycleId: activeCycle.id,
            amount: request.cost,
            payoutType: "DOUBLE_PURCHASE",
          }),
        })
      )

      const responses = await Promise.all(payoutPromises)
      const failed = responses.filter(r => !r.ok)

      if (failed.length > 0) {
        throw new Error(`Failed to record ${failed.length} payout(s)`)
      }

      showSuccess(`Recorded ${unpaidRequests.length} payout(s) for reference ${referenceNumber}`)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRefundPayout = async (payoutId: string) => {
    try {
      if (!confirm("Are you sure you want to refund this payout?")) {
        return
      }

      setLoading(true)

      const response = await fetch(`/api/payouts/${payoutId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        let errorMessage = "Failed to refund payout"
        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorMessage
        } catch {
          // Response body is empty or not JSON
        }
        throw new Error(errorMessage)
      }

      showSuccess("Payout refunded successfully")
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const openRefundModal = (memberId: string, referenceNumber?: string) => {
    setRefundMemberId(memberId)
    setRefundReferenceNumber(referenceNumber || null)
    setShowRefundModal(true)
  }

  const handleRefundAllPayoutsForMember = async () => {
    try {
      if (!activeCycle) {
        showError("No active cycle found")
        return
      }

      if (!refundReason.trim()) {
        showError("Please provide a reason for the refund")
        return
      }

      setLoading(true)

      let paidRequestsForMember: typeof doubleRequests

      // Check if refunding by reference number or by member
      if (refundReferenceNumber) {
        // Get all approved requests with this reference number that have been paid
        paidRequestsForMember = doubleRequests.filter(
          dr => dr.referenceNumber === refundReferenceNumber && 
          dr.status === 'APPROVED' &&
          payouts.some(p => p.share?.id === dr.share.id && p.cycle?.id === activeCycle.id)
        )
      } else if (refundMemberId) {
        // Get all approved requests for this member that have been paid
        paidRequestsForMember = doubleRequests.filter(
          dr => dr.share.member?.id === refundMemberId && 
          dr.status === 'APPROVED' &&
          payouts.some(p => p.share?.id === dr.share.id && p.cycle?.id === activeCycle.id)
        )
      } else {
        showError("No member or reference selected")
        return
      }

      if (paidRequestsForMember.length === 0) {
        showError("No paid requests found for this member")
        return
      }

      // Get the payout IDs for these requests
      const payoutIds = paidRequestsForMember
        .map(request => payouts.find(p => p.share?.id === request.share.id && p.cycle?.id === activeCycle.id))
        .filter(p => p !== undefined)
        .map(p => p!.id)

      // Delete all payouts
      const refundPromises = payoutIds.map(payoutId =>
        fetch(`/api/payouts/${payoutId}`, {
          method: "DELETE",
        })
      )

      const responses = await Promise.all(refundPromises)
      const failedRefunds = responses.filter(r => !r.ok)

      if (failedRefunds.length > 0) {
        throw new Error(`Failed to refund ${failedRefunds.length} payout(s)`)
      }

      const target = refundReferenceNumber ? `reference ${refundReferenceNumber}` : 'member'
      showSuccess(`${payoutIds.length} payout(s) refunded for ${target}. Reason: ${refundReason}`)
      setShowRefundModal(false)
      setRefundReason("")
      setRefundMemberId(null)
      setRefundReferenceNumber(null)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedMemberId("")
    setSelectedShareIds([])
    setRequestCost(0)
    setMemberShares([])
    setMemberArrears(0)
    setMemberPenalties(0)
  }

  const fetchMemberFinancialStatus = async (memberId: string) => {
    try {
      setCheckingMemberStatus(true)
      
      // Fetch member's shares to get all share IDs
      const memberSharesList = shares.filter(s => s.member?.id === memberId)
      
      if (memberSharesList.length === 0) {
        setMemberArrears(0)
        setMemberPenalties(0)
        return
      }
      
      if (!activeCycle) {
        console.log('No active cycle found')
        setMemberArrears(0)
        setMemberPenalties(0)
        return
      }
      
      // Fetch IKIMINA settings to get contribution amount per share
      const ikiminaRes = await fetch(`/api/ikimina/${session?.user?.ikiminaId}`)
      if (!ikiminaRes.ok) {
        console.error('Failed to fetch IKIMINA settings')
        setMemberArrears(0)
        setMemberPenalties(0)
        return
      }
      
      const ikiminaSettings = await ikiminaRes.json()
      const contributionAmountPerShare = ikiminaSettings.contributionAmount || 0
      
      // Fetch all weeks in the active cycle
      const weeksRes = await fetch(`/api/weeks?cycleId=${activeCycle.id}`)
      if (!weeksRes.ok) {
        console.error('Failed to fetch weeks')
        setMemberArrears(0)
        setMemberPenalties(0)
        return
      }
      
      const weeksData = await weeksRes.json()
      const allWeeks = weeksData.weeks || []
      
      // Fetch current week to exclude it
      const currentWeekRes = await fetch('/api/weeks?current=true')
      let currentWeekId = null
      if (currentWeekRes.ok) {
        const currentWeekData = await currentWeekRes.json()
        if (currentWeekData && currentWeekData.week) {
          currentWeekId = currentWeekData.week.id
        }
      }
      
      // Get weeks up to current date (excluding current week since it's still ongoing)
      const today = new Date()
      today.setHours(0, 0, 0, 0) // Normalize to start of day
      
      const weeksBeforeCurrent = allWeeks.filter((w: any) => {
        // Exclude current week by ID
        if (currentWeekId && w.id === currentWeekId) {
          return false
        }
        // Also check by date - week must have ended before today
        const weekEnd = new Date(w.endDate)
        weekEnd.setHours(23, 59, 59, 999) // End of day
        return weekEnd < today
      })
      
      // Fetch contributions for all member's shares
      const contributionsRes = await fetch(`/api/contributions?ikiminaId=${session?.user?.ikiminaId}`)
      
      if (!contributionsRes.ok) {
        console.error('Failed to fetch contributions')
        setMemberArrears(0)
        setMemberPenalties(0)
        return
      }
      
      const allContributions = await contributionsRes.json()
      
      // Filter contributions for this member's shares in the ACTIVE cycle only (excluding current week)
      const memberShareIds = memberSharesList.map(s => s.id)
      const completedWeekIds = weeksBeforeCurrent.map((w: any) => w.id)
      
      const memberContributions = allContributions.filter((c: any) => {
        // Must have a share that belongs to this member
        if (!c.share || !memberShareIds.includes(c.share.id)) return false
        
        // Must be in the active cycle
        if (c.cycle?.id !== activeCycle.id) return false
        
        // Must have a week associated
        if (!c.week?.id) return false
        
        // Exclude current week by ID
        if (currentWeekId && c.week.id === currentWeekId) return false
        
        // Only include contributions from completed weeks
        if (!completedWeekIds.includes(c.week.id)) return false
        
        return true
      })
      
      // Calculate arrears the same way as contributions page
      const contributedWeeks = new Set(memberContributions.map((c: any) => c.week?.weekNumber).filter((w: any) => w))
      
      let arrearsAmount = 0
      
      // Calculate arrears from missing past weeks (excluding current week)
      let missingWeeks = 0
      for (let i = 1; i < (weeksBeforeCurrent.length + 1); i++) {
        if (!contributedWeeks.has(i)) missingWeeks++
      }
      arrearsAmount = missingWeeks * contributionAmountPerShare * memberSharesList.length
      
      // Add shortfall from partial payments in past weeks (excluding late fees)
      memberContributions.forEach((c: any) => {
        if (c.arrears > 0 && c.week) {
          const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
          // Only add shortfall, not late fees (penalties)
          if (shortfall > 0) {
            arrearsAmount += shortfall
          }
        }
      })
      
      // Fetch payouts to determine which penalty rate applies
      const payoutsRes = await fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`)
      const payoutsData = payoutsRes.ok ? await payoutsRes.json() : []
      
      // Fetch IKIMINA settings for penalty rates
      const lateFeeBeforePayout = ikiminaSettings.lateFeeBeforePayout || 0
      const lateFeeAfterPayout = ikiminaSettings.lateFeeAfterPayout || 0
      
      // Calculate penalties due (same logic as contributions page)
      let totalPenaltiesDue = 0
      const hasPayout = payoutsData.some((p: any) => 
        memberSharesList.some((s: any) => s.shareNumber === p.share?.shareNumber) && 
        p.cycle?.id === activeCycle?.id
      )
      const lateFee = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
      
      // For each missing week, calculate accumulated penalty
      const currentWeekNumber = weeksBeforeCurrent.length + 1
      for (let i = 1; i < currentWeekNumber; i++) {
        if (!contributedWeeks.has(i)) {
          const weeksLate = currentWeekNumber - i
          totalPenaltiesDue += weeksLate * lateFee * memberSharesList.length
        }
      }
      
      console.log(`Member ${memberId} outstanding balances (calculated like contributions page):`, {
        shares: memberSharesList.length,
        contributionAmountPerShare,
        completedWeeks: weeksBeforeCurrent.length,
        completedWeekNumbers: weeksBeforeCurrent.map((w: any) => w.weekNumber),
        contributedWeeks: Array.from(contributedWeeks),
        missingWeeks,
        contributionsFound: memberContributions.length,
        arrears: arrearsAmount,
        penaltiesDue: totalPenaltiesDue,
        lateFee,
        hasPayout,
        totalBalance: arrearsAmount + totalPenaltiesDue
      })
      
      setMemberArrears(arrearsAmount)
      setMemberPenalties(totalPenaltiesDue)
    } catch (error) {
      console.error('Error fetching member financial status:', error)
      setMemberArrears(0)
      setMemberPenalties(0)
    } finally {
      setCheckingMemberStatus(false)
    }
  }

  const openRequestModal = () => {
    setRequestCost(defaultPayoutAmount)
    setShowRequestModal(true)
  }

  // Update member shares when member is selected
  useEffect(() => {
    if (selectedMemberId && activeCycle) {
      // Fetch member's financial status
      fetchMemberFinancialStatus(selectedMemberId)
      
      const filteredShares = shares.filter((s) => {
        if (!s.member || s.member.id !== selectedMemberId) return false
        
        // Check if share has been paid out in the active cycle (any payout type)
        const hasPayoutInActiveCycle = payouts.some(p => 
          p.share?.id === s.id && p.cycle?.id === activeCycle.id
        )
        if (hasPayoutInActiveCycle) return false
        
        return true
      })

      setMemberShares(filteredShares)
      
      // Reset selected shares if newly filtered member shares do not include them
      setSelectedShareIds(prevSelected => 
        prevSelected.filter(id => filteredShares.some(s => s.id === id))
      )
    }
  }, [selectedMemberId, activeCycle, shares, payouts])

  const handleRequestDouble = async () => {
    try {
      if (!selectedMemberId || !activeCycle) {
        showError("Please select a member and ensure there is an active cycle")
        return
      }
      
      // Check for actual unpaid balances (arrears are already adjusted to exclude paid penalties)
      if (memberArrears > 0 || memberPenalties > 0) {
        const issues = []
        if (memberArrears > 0) issues.push(`${memberArrears.toLocaleString()} RWF in unpaid arrears`)
        if (memberPenalties > 0) issues.push(`${memberPenalties.toLocaleString()} RWF in unpaid penalties`)
        showError(`Member has ${issues.join(' and ')}. All outstanding balances must be cleared.`)
        return
      }

      if (selectedShareIds.length === 0) {
        showError("Please select at least one share")
        return
      }

      setLoading(true)
      
      // Create double purchase request with proper API payload
      const response = await fetch("/api/double-purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ikiminaId: session?.user?.ikiminaId,
          shareIds: selectedShareIds,
          cost: requestCost,
          remainingCycles: 0,
        }),
      })

      if (!response.ok) {
        let errorMessage = "Failed to create double purchase requests"
        try {
          const error = await response.json()
          errorMessage = error.error || errorMessage
        } catch {
          // Response body is empty or not JSON
        }
        throw new Error(errorMessage)
      }

      const result = await response.json()
      const requestCount = result.count || selectedShareIds.length

      showSuccess(`Double purchase request${requestCount > 1 ? 's' : ''} submitted successfully`)
      resetForm()
      setShowRequestModal(false)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitApproval = async () => {
    try {
      setLoading(true)

      if (approvalMode === 'single' && !approvalRequestId) {
        showError("No request selected for approval")
        return
      }

      if (approvalMode === 'bulk' && !approvalReferenceNumber) {
        showError("No reference number selected for bulk approval")
        return
      }

      // Approve requests function
      const approveRequests = async (requestIds: string[]) => {
        const approvals = requestIds.map(requestId => {
          const doubleRate = doublePurchaseRates.find(rate => rate.name === selectedDoubleRate)
          return fetch(`/api/double-purchases/${requestId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "APPROVED",
              doubleRate: doubleRate ? JSON.stringify(doubleRate) : undefined,
            }),
          })
        })

        const responses = await Promise.all(approvals)
        const failed = responses.filter(r => !r.ok)

        if (failed.length > 0) {
          const errorDetails = await Promise.all(
            failed.map(async (r) => {
              try {
                const data = await r.json()
                return data.error
              } catch {
                return "Unknown error"
              }
            })
          )
          throw new Error(`Failed to approve ${failed.length} request(s): ${errorDetails[0]}`)
        }

        showSuccess(`Approved ${requestIds.length} request${requestIds.length > 1 ? 's' : ''} successfully`)
        fetchData()
      }

      if (approvalMode === 'single' && approvalRequestId) {
        await approveRequests([approvalRequestId])
      } else {
        // Bulk approval by reference number
        const referenceRequests = doubleRequests.filter(r => r.referenceNumber === approvalReferenceNumber)
        const requestIds = referenceRequests.map(r => r.id)
        
        await approveRequests(requestIds)
      }
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleApprovalSubmit = async () => {
    if (!selectedDoubleRate) {
      showError("Please select a double rate")
      return
    }

    try {
      setLoading(true)
      
      if (approvalMode === 'single' && approvalRequestId) {
        await fetch(`/api/double-purchases/${approvalRequestId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            status: "APPROVED",
            doubleRateAmount: Number(selectedDoubleRate)
          }),
        })
      } else if (approvalMode === 'bulk' && approvalReferenceNumber) {
        const referenceRequests = doubleRequests.filter(
          r => r.referenceNumber === approvalReferenceNumber && r.status === 'PENDING'
        )
        
        await Promise.all(
          referenceRequests.map(request =>
            fetch(`/api/double-purchases/${request.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ 
                status: "APPROVED",
                doubleRateAmount: Number(selectedDoubleRate)
              }),
            })
          )
        )
      }

      showSuccess("Request(s) approved successfully")
      await fetchData()
      setShowApprovalModal(false)
      setSelectedDoubleRate("")
      setApprovalRequestId(null)
      setApprovalReferenceNumber(null)
    } catch (error: any) {
      showError(error.message || "Failed to approve request(s)")
    } finally {
      setLoading(false)
    }
  }

  const handleRefundSubmit = async () => {
    if (!refundReason.trim()) {
      showError("Please provide a refund reason")
      return
    }

    try {
      setLoading(true)

      if (refundReferenceNumber) {
        // Refund all payouts for the reference number
        const referenceRequests = doubleRequests.filter(
          r => r.referenceNumber === refundReferenceNumber && r.status === 'APPROVED'
        )
        
        for (const request of referenceRequests) {
          const payout = payouts.find(
            p => p.share?.id === request.share.id && activeCycle && p.cycle?.id === activeCycle.id
          )
          
          if (payout) {
            await handleRefundPayout(payout.id)
          }
        }
      }

      showSuccess("Refund processed successfully")
      setShowRefundModal(false)
      setRefundReason("")
      setRefundReferenceNumber(null)
      await fetchData()
    } catch (error: any) {
      showError(error.message || "Failed to process refund")
    } finally {
      setLoading(false)
    }
  }

  const handleDenyAllSubmit = async () => {
    if (!denyAllReason.trim()) {
      showError("Please provide a reason")
      return
    }

    try {
      setLoading(true)

      if (denyAllReferenceNumber) {
        await handleDenyAllByReference(denyAllReferenceNumber, denyAllReason)
      }

      setShowDenyAllModal(false)
      setDenyAllReason("")
      setDenyAllReferenceNumber(null)
    } catch (error: any) {
      showError(error.message || "Failed to deny requests")
    } finally {
      setLoading(false)
    }
  }

  const handleApproveAllByReferenceSubmit = async () => {
    if (!selectedDoubleRate) {
      showError("Please select a double rate")
      return
    }

    try {
      setLoading(true)

      if (approveAllReferenceNumber) {
        const referenceRequests = doubleRequests.filter(
          r => r.referenceNumber === approveAllReferenceNumber && r.status === 'PENDING'
        )
        
        await Promise.all(
          referenceRequests.map(request =>
            fetch(`/api/double-purchases/${request.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ 
                status: "APPROVED",
                doubleRateAmount: Number(selectedDoubleRate)
              }),
            })
          )
        )
      }

      showSuccess("All requests approved successfully")
      await fetchData()
      setShowApproveAllByReferenceModal(false)
      setSelectedDoubleRate("")
      setApproveAllReferenceNumber(null)
    } catch (error: any) {
      showError(error.message || "Failed to approve requests")
    } finally {
      setLoading(false)
    }
  }

  const handleRejectRequest = async (requestId: string, reason: string) => {
    try {
      setLoading(true)
      
      const response = await fetch(`/api/double-purchases/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          status: "REJECTED",
          reason,
        }),
      })

      if (!response.ok) {
        let errorMessage = "Failed to reject request"
        try {
          const error = await response.json()
          errorMessage = error.error || errorMessage
        } catch {
          // Response body is empty or not JSON
        }
        throw new Error(errorMessage)
      }

      showSuccess("Request rejected successfully")
      await fetchData()
    } catch (error: any) {
      showError(error.message || "Failed to reject request")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitRejection = async () => {
    if (!rejectReason.trim()) {
      showError("Please provide a rejection reason")
      return
    }

    if (rejectMode === 'bulk' && rejectReferenceNumber) {
      await handleDenyAllByReference(rejectReferenceNumber, rejectReason)
    } else if (rejectMode === 'single' && rejectRequestId) {
      await handleRejectRequest(rejectRequestId, rejectReason)
    } else if (rejectMode === 'bulk' && rejectMemberId) {
      await handleDenyAllForMember(rejectMemberId, rejectReason)
    }

    setShowRejectModal(false)
    setRejectReason("")
    setRejectRequestId(null)
    setRejectMemberId(null)
    setRejectReferenceNumber(null)
  }

  const handleDenyAllForMember = async (memberId: string, reason: string) => {
    try {
      setLoading(true)

      const memberRequests = doubleRequests.filter(
        r => r.share.member?.id === memberId && r.status === 'PENDING'
      )

      if (memberRequests.length === 0) {
        showError("No pending requests found")
        return
      }

      // Group by reference number and reject each group
      const referenceGroups = memberRequests.reduce((acc, request) => {
        if (!acc[request.referenceNumber]) {
          acc[request.referenceNumber] = []
        }
        acc[request.referenceNumber].push(request)
        return acc
      }, {} as Record<string, typeof memberRequests>)

      const rejections = Object.values(referenceGroups).flatMap(group =>
        group.map(request =>
          fetch(`/api/double-purchases/${request.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "REJECTED", rejectionReason: reason }),
          })
        )
      )

      const responses = await Promise.all(rejections)
      const failed = responses.filter(r => !r.ok)

      if (failed.length > 0) {
        const errorDetails = await Promise.all(
          failed.map(async (r) => {
            try {
              const data = await r.json()
              return data.error
            } catch {
              return "Unknown error"
            }
          })
        )
        throw new Error(`Failed to reject ${failed.length} request(s): ${errorDetails[0]}`)
      }

      const refCount = Object.keys(referenceGroups).length
      showSuccess(`Rejected ${memberRequests.length} share(s) in ${refCount} request(s)`)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDenyAllByReference = async (referenceNumber: string, reason: string) => {
    try {
      setLoading(true)

      // Get all pending requests with this reference number
      const referenceRequests = doubleRequests.filter(
        r => r.referenceNumber === referenceNumber && r.status === 'PENDING'
      )

      if (referenceRequests.length === 0) {
        showError("No pending requests found with this reference number")
        return
      }

      const rejections = referenceRequests.map(request =>
        fetch(`/api/double-purchases/${request.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            status: "REJECTED",
            reason,
          }),
        })
      )

      const responses = await Promise.all(rejections)
      const failed = responses.filter(r => !r.ok)

      if (failed.length > 0) {
        const errorDetails = await Promise.all(
          failed.map(async (r) => {
            try {
              const data = await r.json()
              return data.error
            } catch {
              return "Unknown error"
            }
          })
        )
        throw new Error(`Failed to reject ${failed.length} request(s): ${errorDetails[0]}`)
      }

      showSuccess(`Rejected ${referenceRequests.length} share(s) with reference ${referenceNumber}`)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleMemberExpansion = (memberId: string) => {
    setExpandedMembers(prev => {
      const newSet = new Set(prev)
      if (newSet.has(memberId)) {
        newSet.delete(memberId)
      } else {
        newSet.add(memberId)
      }
      return newSet
    })
  }

  const generateReportData = () => {
    // Calculate statistics
    const totalRequests = doubleRequests.length
    const pendingRequests = doubleRequests.filter(r => r.status === 'PENDING').length
    const approvedRequests = doubleRequests.filter(r => r.status === 'APPROVED').length
    const rejectedRequests = doubleRequests.filter(r => r.status === 'REJECTED').length

    const totalCost = doubleRequests.reduce((sum, r) => sum + r.cost, 0)
    const approvedCost = doubleRequests.filter(r => r.status === 'APPROVED').reduce((sum, r) => sum + r.cost, 0)
    const pendingCost = doubleRequests.filter(r => r.status === 'PENDING').reduce((sum, r) => sum + r.cost, 0)
    const rejectedCost = doubleRequests.filter(r => r.status === 'REJECTED').reduce((sum, r) => sum + r.cost, 0)

    // Calculate paid/unpaid amounts and double rate amounts
    const paidRequests = doubleRequests.filter(r => 
      r.status === 'APPROVED' && activeCycle && payouts.some(p => 
        p.share?.id === r.share.id && p.cycle?.id === activeCycle.id
      )
    )
    const paidAmount = paidRequests.reduce((sum, r) => sum + r.cost, 0)
    const unpaidApprovedAmount = approvedCost - paidAmount
    
    // Calculate total double rate amounts
    const totalDoubleRateAmount = doubleRequests
      .filter(r => r.status === 'APPROVED' && r.doubleRateAmount)
      .reduce((sum, r) => sum + (r.doubleRateAmount || 0), 0)
    
    const paidDoubleRateAmount = paidRequests
      .filter(r => r.doubleRateAmount)
      .reduce((sum, r) => sum + (r.doubleRateAmount || 0), 0)

    // Group by member
    const memberStats = new Map<string, {
      member: Member,
      totalRequests: number,
      pending: number,
      approved: number,
      rejected: number,
      paidOut: number,
      totalCost: number,
      paidAmount: number,
      doubleRateAmount: number,
      shares: number[]
    }>()

    doubleRequests.forEach(request => {
      const memberId = request.share.member?.id
      const member = request.share.member
      
      if (!member || !memberId) return

      if (!memberStats.has(memberId)) {
        memberStats.set(memberId, {
          member,
          totalRequests: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          paidOut: 0,
          totalCost: 0,
          paidAmount: 0,
          doubleRateAmount: 0,
          shares: []
        })
      }

      const stats = memberStats.get(memberId)!
      stats.totalRequests++
      stats.totalCost += request.cost
      stats.shares.push(request.share.shareNumber)

      if (request.status === 'PENDING') stats.pending++
      if (request.status === 'APPROVED') {
        stats.approved++
        if (request.doubleRateAmount) {
          stats.doubleRateAmount += request.doubleRateAmount
        }
        const isPaid = activeCycle && payouts.some(p => 
          p.share?.id === request.share.id && p.cycle?.id === activeCycle.id
        )
        if (isPaid) {
          stats.paidOut++
          stats.paidAmount += request.cost
        }
      }
      if (request.status === 'REJECTED') stats.rejected++
    })

    return {
      summary: {
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        totalCost,
        approvedCost,
        pendingCost,
        rejectedCost,
        paidAmount,
        unpaidApprovedAmount,
        totalDoubleRateAmount,
        paidDoubleRateAmount,
        paidRequestsCount: paidRequests.length,
        unpaidApprovedRequestsCount: approvedRequests - paidRequests.length
      },
      memberStats: Array.from(memberStats.values()).sort((a, b) => 
        a.member.fullName.localeCompare(b.member.fullName)
      ),
      requests: doubleRequests
    }
  }

  const exportReportToCSV = () => {
    const report = generateReportData()
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    
    // Build CSV
    let csv = `DOUBLE PURCHASE REPORT (${todayDate.toUpperCase()})\n\n`
    
    // Member Breakdown
    csv += 'Member Name,Total Requests,Pending,Approved,Rejected,Paid Out,Total Cost (RWF),Double Rate (RWF),Paid Amount (RWF),Shares\n'
    report.memberStats.forEach(stat => {
      csv += `"${stat.member.fullName}",${stat.totalRequests},${stat.pending},${stat.approved},${stat.rejected},${stat.paidOut},${stat.totalCost},${stat.doubleRateAmount},${stat.paidAmount},${stat.shares.length}\n`
    })
    
    // Create and download CSV file
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `double_purchase_report_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    showSuccess('Report exported successfully')
  }

  const handlePrintReport = () => {
    const report = generateReportData()
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Double Purchase Report</title>
        <style>
          @media print {
            @page { margin: 0.5in; }
            body { margin: 0; padding: 20px; }
          }
          body {
            font-family: Arial, sans-serif;
            color: #1f2937;
            line-height: 1.5;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 20px;
          }
          .header h1 {
            font-size: 28px;
            font-weight: bold;
            color: #1e40af;
            margin: 0 0 10px 0;
          }
          .header p {
            font-size: 14px;
            color: #6b7280;
            margin: 5px 0;
          }
          .section {
            margin-bottom: 30px;
          }
          .section-title {
            font-size: 18px;
            font-weight: bold;
            color: #1f2937;
            margin-bottom: 15px;
            padding-bottom: 8px;
            border-bottom: 2px solid #e5e7eb;
          }
          .summary-cards {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            margin-bottom: 25px;
          }
          .summary-card {
            flex: 1;
            padding: 15px;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            background-color: #f9fafb;
          }
          .summary-card-title {
            font-size: 12px;
            color: #6b7280;
            margin-bottom: 5px;
          }
          .summary-card-value {
            font-size: 24px;
            font-weight: bold;
            color: #1f2937;
          }
          .financial-summary {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            margin-bottom: 25px;
          }
          .financial-item {
            flex: 1;
            padding: 12px;
            border-left: 4px solid #3b82f6;
            background-color: #eff6ff;
          }
          .financial-label {
            font-size: 12px;
            color: #6b7280;
            margin-bottom: 3px;
          }
          .financial-value {
            font-size: 20px;
            font-weight: bold;
            color: #1e40af;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            font-size: 11px;
          }
          thead {
            background-color: #1e40af;
            color: white;
          }
          th {
            padding: 12px 8px;
            text-align: left;
            font-weight: 600;
          }
          td {
            padding: 10px 8px;
            border-bottom: 1px solid #e5e7eb;
          }
          tbody tr:nth-child(even) {
            background-color: #f9fafb;
          }
          tbody tr:hover {
            background-color: #f3f4f6;
          }
          .text-right {
            text-align: right;
          }
          .text-center {
            text-align: center;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
            font-size: 11px;
            color: #9ca3af;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>DOUBLE PURCHASE REPORT</h1>
          <p><strong>Cycle ${activeCycle?.cycleNumber || 'N/A'}</strong></p>
          <p>Generated on ${todayDate}</p>
        </div>

        <div class="section">
          <div class="section-title">Summary Statistics</div>
          <div class="summary-cards">
            <div class="summary-card">
              <div class="summary-card-title">Total Requests</div>
              <div class="summary-card-value">${report.summary.totalRequests}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Pending</div>
              <div class="summary-card-value">${report.summary.pendingRequests}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Approved</div>
              <div class="summary-card-value">${report.summary.approvedRequests}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Rejected</div>
              <div class="summary-card-value">${report.summary.rejectedRequests}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Financial Summary</div>
          <div class="financial-summary">
            <div class="financial-item">
              <div class="financial-label">Total Cost</div>
              <div class="financial-value">${report.summary.totalCost.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Approved Cost</div>
              <div class="financial-value">${report.summary.approvedCost.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Double Rate Amount</div>
              <div class="financial-value">${report.summary.totalDoubleRateAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Paid</div>
              <div class="financial-value">${report.summary.paidAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Unpaid</div>
              <div class="financial-value">${report.summary.unpaidApprovedAmount.toLocaleString()} RWF</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Member Breakdown</div>
          <table>
            <thead>
              <tr>
                <th>Member Name</th>
                <th class="text-center">Total</th>
                <th class="text-center">Pending</th>
                <th class="text-center">Approved</th>
                <th class="text-center">Rejected</th>
                <th class="text-center">Paid Out</th>
                <th class="text-right">Total Cost</th>
                <th class="text-right">Double Rate</th>
                <th class="text-right">Paid Amount</th>
                <th class="text-center">Shares</th>
              </tr>
            </thead>
            <tbody>
              ${report.memberStats.map(stat => `
                <tr>
                  <td>${stat.member.fullName}</td>
                  <td class="text-center">${stat.totalRequests}</td>
                  <td class="text-center">${stat.pending}</td>
                  <td class="text-center">${stat.approved}</td>
                  <td class="text-center">${stat.rejected}</td>
                  <td class="text-center">${stat.paidOut}</td>
                  <td class="text-right">${stat.totalCost.toLocaleString()}</td>
                  <td class="text-right">${stat.doubleRateAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.paidAmount.toLocaleString()}</td>
                  <td class="text-center">${stat.shares.length}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Double Purchase Report | Generated automatically from Ikimina PACE</p>
        </div>
      </body>
      </html>
    `
    
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
      }, 250)
    }
  }

  const openRejectModal = (id: string) => console.log("Open reject modal for request ID:", id);
  
  const openApprovalModal = (id: string) => {
    setApprovalRequestId(id)
    setApprovalMode('single')
    setSelectedDoubleRate("")
    setShowApprovalModal(true)
  }
  
  const openDenyAllByReference = (referenceNumber: string) => console.log("Deny all requests by reference number:", referenceNumber);
  
  const openApproveAllByReference = (referenceNumber: string) => {
    setApprovalReferenceNumber(referenceNumber)
    setApprovalMode('bulk')
    setSelectedDoubleRate("")
    setShowApprovalModal(true)
  }
  
  const showApprovalModalState = (state: boolean) => console.log("Show approval modal state:", state);

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Hero Header */}
        <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-6 sm:p-8 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Double Management</h1>
              <p className="text-gray-100 mt-2">Manage double purchase requests and track share acquisitions</p>
            </div>
            {/* Current Cycle/Week Info */}
            <div className="flex flex-wrap gap-3">
              {activeCycle && (
                <div className="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/20">
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <div>
                      <p className="text-xs text-white/70">Current Cycle</p>
                      <p className="text-sm font-semibold text-white">Cycle #{activeCycle.cycleNumber}</p>
                    </div>
                  </div>
                </div>
              )}
              {currentWeek && (
                <div className="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/20">
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <div>
                      <p className="text-xs text-white/70">Current Week</p>
                      <p className="text-sm font-semibold text-white">Week {currentWeek.weekNumber} <span className="text-xs text-white/70">({new Date(currentWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentWeek.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})</span></p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent">Request Management</h2>
            {activeCycle && (
              <div className="flex items-center gap-2 mt-2">
                <span className="px-3 py-1.5 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl shadow-lg font-semibold text-sm">
                  Active Cycle: {activeCycle.cycleNumber}
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                setReport(generateReportData())
                setShowReportModal(true)
              }}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-lg transition-all flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              View Report
            </button>
            <button
              onClick={openRequestModal}
              className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 shadow-lg transition-all flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Request Double
            </button>
          </div>
        </div>

        {/* Double Requests Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">Double Purchase Requests</h3>
          </div>
          {/* Group requests by reference number for pagination */}
          {(() => {
            const groupedRequests = doubleRequests.reduce((acc, request) => {
              const refNum = request.referenceNumber
              if (!acc[refNum]) {
                acc[refNum] = {
                  referenceNumber: refNum,
                  member: request.share.member,
                  requests: []
                }
              }
              acc[refNum].requests.push(request)
              return acc
            }, {} as Record<string, { referenceNumber: string, member: Member | null, requests: DoubleRequest[] }>)

            // Pagination logic
            const groups = Object.entries(groupedRequests)
            const totalPages = Math.ceil(groups.length / pageSize)
            const paginatedGroups = groups.slice((page - 1) * pageSize, page * pageSize)

            if (doubleRequests.length === 0) {
              return (
                <div className="text-center py-12">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full mb-4">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <p className="text-gray-500 font-medium">No double requests yet</p>
                  <p className="text-gray-400 text-sm mt-1">Start by creating a new request</p>
                </div>
              )
            }

            return (
              <>
                {/* Table View */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Reference</th>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Member</th>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Shares</th>
                        <th className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                        <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Total Amount</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">State</th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {paginatedGroups.map(([refNum, { referenceNumber, member, requests }]) => {
                        const pendingRequests = requests.filter(r => r.status === 'PENDING')
                        const approvedRequests = requests.filter(r => r.status === 'APPROVED')
                        const rejectedRequests = requests.filter(r => r.status === 'REJECTED')
                        const totalAmount = requests.reduce((sum, r) => sum + r.cost, 0)
                        const pendingAmount = pendingRequests.reduce((sum, r) => sum + r.cost, 0)
                        const approvedAmount = approvedRequests.reduce((sum, r) => sum + r.cost, 0)
                        const rejectedAmount = rejectedRequests.reduce((sum, r) => sum + r.cost, 0)
                        const shareNumbers = requests.map(r => r.share.shareNumber).sort((a, b) => a - b).join(', ')
                        const primaryStatus = requests[0].status

                        return (
                          <tr key={refNum} className="hover:bg-gray-50 transition-colors">
                            {/* Reference Number */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="text-xs font-mono font-bold bg-indigo-100 px-2 py-1 rounded border border-indigo-300 text-indigo-800">
                                {referenceNumber}
                              </span>
                            </td>
                            
                            {/* Member Name */}
                            <td className="px-4 py-3">
                              <span className="text-sm font-semibold text-gray-900">
                                {member?.fullName || 'Unknown'}
                              </span>
                            </td>
                            
                            {/* Shares */}
                            <td className="px-4 py-3">
                              <div className="text-sm">
                                <div className="font-semibold text-gray-900">{requests.length} Share{requests.length !== 1 ? 's' : ''}</div>
                                <div className="text-xs text-gray-500">#{shareNumbers}</div>
                              </div>
                            </td>
                            
                            {/* Status */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                                primaryStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                primaryStatus === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {primaryStatus}
                              </span>
                            </td>
                            
                            {/* Total Amount */}
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <span className="text-sm font-bold text-indigo-700">
                                {totalAmount.toLocaleString()} RWF
                              </span>
                            </td>
                            
                            {/* State - Combined Pending/Approved/Rejected */}
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-3">
                                {pendingAmount > 0 && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs font-bold text-yellow-700">P:</span>
                                    <span className="text-xs font-semibold text-yellow-800">{pendingAmount.toLocaleString()}</span>
                                  </div>
                                )}
                                {approvedAmount > 0 && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs font-bold text-green-700">A:</span>
                                    <span className="text-xs font-semibold text-green-800">{approvedAmount.toLocaleString()}</span>
                                  </div>
                                )}
                                {rejectedAmount > 0 && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs font-bold text-red-700">R:</span>
                                    <span className="text-xs font-semibold text-red-800">{rejectedAmount.toLocaleString()}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            
                            {/* Actions */}
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-1.5">
                                {pendingRequests.length > 0 && (
                                  <>
                                    <button
                                      onClick={() => {
                                        if (pendingRequests.length === 1) {
                                          openApprovalModal(pendingRequests[0].id)
                                        } else {
                                          handleApproveAllByReference(referenceNumber)
                                        }
                                      }}
                                      disabled={loading}
                                      className="px-2 py-1 bg-green-600 text-white text-xs font-bold rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1 whitespace-nowrap"
                                      title="Approve"
                                    >
                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                      </svg>
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (pendingRequests.length === 1) {
                                          openRejectModal(pendingRequests[0].id)
                                        } else {
                                          openDenyAllByReference(referenceNumber)
                                        }
                                      }}
                                      disabled={loading}
                                      className="px-2 py-1 bg-red-600 text-white text-xs font-bold rounded hover:bg-red-700 disabled:opacity-50 flex items-center gap-1 whitespace-nowrap"
                                      title="Reject"
                                    >
                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                      Reject
                                    </button>
                                  </>
                                )}
                                {approvedRequests.length > 0 && (() => {
                                  const unpaidApprovedRequests = approvedRequests.filter(request => 
                                    !payouts.some(p => p.share?.id === request.share.id && activeCycle && p.cycle?.id === activeCycle.id)
                                  )
                                  const paidApprovedRequests = approvedRequests.filter(request => 
                                    payouts.some(p => p.share?.id === request.share.id && activeCycle && p.cycle?.id === activeCycle.id)
                                  )
                                  return (
                                    <>
                                      {unpaidApprovedRequests.length > 0 && (
                                        <button
                                          onClick={() => handlePayoutAllApprovedByReference(referenceNumber)}
                                          disabled={loading}
                                          className="px-2 py-1 bg-indigo-600 text-white text-xs font-bold rounded hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1 whitespace-nowrap"
                                          title="Payout"
                                        >
                                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                          </svg>
                                          Payout
                                        </button>
                                      )}
                                      {paidApprovedRequests.length > 0 && (
                                        <button
                                          onClick={() => openRefundModal(member?.id || '', referenceNumber)}
                                          disabled={loading}
                                          className="px-2 py-1 bg-amber-600 text-white text-xs font-bold rounded hover:bg-amber-700 disabled:opacity-50 flex items-center gap-1 whitespace-nowrap"
                                          title="Refund"
                                        >
                                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                                          </svg>
                                          Refund
                                        </button>
                                      )}
                                    </>
                                  )
                                })()}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 px-6 py-4 border-t border-gray-200 bg-gray-50">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 text-sm font-medium"
                    >
                      Previous
                    </button>
                    <span className="text-sm font-medium text-gray-700">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 text-sm font-medium"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )
          })()}
        </div>

        {/* Report Modal */}
        {showReportModal && report && (() => {
          const todayDate = new Date().toLocaleDateString('en-RW', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })

          return (
            <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-start justify-center p-4 sm:p-6">
              <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-2xl w-full max-w-6xl mx-auto my-8 relative">
                {/* Header */}
                <div className="sticky top-0 z-10 bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-4 rounded-t-2xl border-b border-gray-800 flex justify-between items-center">
                  <div>
                    <h2 className="text-2xl font-bold text-white">Double Purchase Report</h2>
                    <p className="text-gray-100 text-sm mt-1">{todayDate}</p>
                  </div>
                  <button
                    onClick={() => setShowReportModal(false)}
                    className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-6">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 shadow-lg border-2 border-blue-300">
                      <div className="text-2xl font-extrabold text-blue-900">{report?.summary.totalRequests}</div>
                      <div className="text-blue-800 text-sm font-bold mt-1">Total Requests</div>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-4 shadow-lg border-2 border-indigo-300">
                      <div className="text-2xl font-extrabold text-indigo-900">{report?.summary.totalCost.toLocaleString()} </div>
                      <div className="text-indigo-800 text-sm font-bold mt-1">Total Cost (RWF)</div>
                    </div>
                    <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-4 shadow-lg border-2 border-teal-300">
                      <div className="text-2xl font-extrabold text-teal-900">{report?.summary.totalDoubleRateAmount.toLocaleString()} </div>
                      <div className="text-teal-800 text-sm font-bold mt-1">Total Double Rate (RWF)</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 shadow-lg border-2 border-green-300">
                      <div className="text-2xl font-extrabold text-green-900">{report?.summary.paidAmount.toLocaleString()} </div>
                      <div className="text-green-800 text-sm font-bold mt-1">Total Paid (RWF)</div>
                    </div>
                  </div>

                  {/* Member Statistics Table */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">Member Statistics</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gradient-to-r from-gray-100 to-gray-200">
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Member</th>
                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Requests</th>
                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Pending</th>
                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Approved</th>
                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Rejected</th>
                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Paid Out</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total Cost</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Double Rate</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Paid Amount</th>
                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Shares</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report?.memberStats.map((stat, index) => (
                            <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                {stat.member.fullName}
                              </td>
                              <td className="px-4 py-3 text-sm text-center font-bold text-gray-900">
                                {stat.totalRequests}
                              </td>
                              <td className="px-4 py-3 text-sm text-center">
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                                  {stat.pending}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-center">
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                  {stat.approved}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-center">
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                  {stat.rejected}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-center">
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                                  {stat.paidOut}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-right font-bold text-gray-900">
                                {stat.totalCost.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-sm text-right font-bold text-blue-700">
                                {stat.doubleRateAmount.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-sm text-right font-bold text-teal-700">
                                {stat.paidAmount.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                                {stat.shares.length}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-gray-600">
                      {report?.summary.totalRequests} total requests • {report?.summary.totalCost.toLocaleString()} RWF total cost
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowReportModal(false)}
                        className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                      >
                        Close
                      </button>
                      <button
                        onClick={handlePrintReport}
                        className="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md transition-all flex items-center gap-2 font-medium"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        Print Report
                      </button>
                      <button
                        onClick={() => {
                          exportReportToCSV()
                          setShowReportModal(false)
                        }}
                        className="px-5 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all flex items-center gap-2 font-medium"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Export CSV
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })()}

        {/* Modals */}
        
        {/* Request Double Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-auto relative max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 z-10 bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-4 rounded-t-2xl border-b border-gray-800 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Request Double Purchase</h2>
                <button
                  onClick={() => {
                    setShowRequestModal(false)
                    setSelectedMemberId("")
                    setSelectedShareIds([])
                    setMemberShares([])
                    setMemberArrears(0)
                    setMemberPenalties(0)
                  }}
                  className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Member Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Select Member <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => {
                      setSelectedMemberId(e.target.value)
                      setSelectedShareIds([])
                    }}
                    className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 font-medium text-base"
                  >
                    <option value="" className="text-gray-500">-- Select a member --</option>
                    {members.map(member => (
                      <option key={member.id} value={member.id} className="text-gray-900">
                        {member.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Member Financial Status */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  {!selectedMemberId ? (
                    <p className="text-sm text-gray-500 text-center py-2">
                      Select a member to view financial status
                    </p>
                  ) : checkingMemberStatus ? (
                    <div className="flex items-center justify-center py-2">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
                      <span className="ml-2 text-sm text-gray-600">Checking member status...</span>
                    </div>
                  ) : (
                    <>
                      <h3 className="text-sm font-semibold text-gray-700 mb-2">Member Financial Status</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <svg className={`w-5 h-5 ${memberArrears > 0 ? 'text-red-600' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {memberArrears > 0 ? (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            )}
                          </svg>
                          <div>
                            <p className="text-xs text-gray-600">Arrears</p>
                            <p className={`text-sm font-bold ${memberArrears > 0 ? 'text-red-600' : 'text-green-600'}`}>
                              {memberArrears.toLocaleString()} RWF
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <svg className={`w-5 h-5 ${memberPenalties > 0 ? 'text-orange-600' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {memberPenalties > 0 ? (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            )}
                          </svg>
                          <div>
                            <p className="text-xs text-gray-600">Penalties</p>
                            <p className={`text-sm font-bold ${memberPenalties > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                              {memberPenalties.toLocaleString()} RWF
                            </p>
                          </div>
                        </div>
                      </div>
                      {(memberArrears > 0 || memberPenalties > 0) && (
                        <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3">
                          <div className="flex items-start gap-2">
                            <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-red-800">Outstanding Payments</p>
                              <p className="text-xs text-red-700 mt-1">
                                This member has outstanding {memberArrears > 0 && memberPenalties > 0 ? 'arrears and penalties' : memberArrears > 0 ? 'arrears' : 'penalties'} that must be paid before requesting double purchase.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Share Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Select Shares <span className="text-red-500">*</span>
                    {selectedMemberId && memberShares.length > 0 && (
                      <span className="ml-2 text-xs font-normal text-indigo-600">
                        ({memberShares.length} available share{memberShares.length !== 1 ? 's' : ''} not paid out)
                      </span>
                    )}
                  </label>
                  <div className="border border-gray-300 rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                    {!selectedMemberId ? (
                      <p className="text-gray-500 text-sm text-center py-4">
                        Select a member first to view their available shares
                      </p>
                    ) : memberShares.length === 0 ? (
                      <p className="text-gray-500 text-sm text-center py-4">
                        No available shares for this member (all shares may have been paid out this cycle)
                      </p>
                    ) : (
                      memberShares.map(share => {
                        const hasDoubleRequest = doubleRequests.some(
                          dr => dr.share.id === share.id && 
                          dr.status !== 'REJECTED' &&
                          dr.cycle?.id === activeCycle?.id
                        )
                        
                        return (
                          <label
                            key={share.id}
                            className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                              hasDoubleRequest 
                                ? 'bg-gray-100 opacity-60 cursor-not-allowed' 
                                : 'hover:bg-gray-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedShareIds.includes(share.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedShareIds([...selectedShareIds, share.id])
                                } else {
                                  setSelectedShareIds(selectedShareIds.filter(id => id !== share.id))
                                }
                              }}
                              disabled={hasDoubleRequest}
                              className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 disabled:opacity-50"
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-gray-900">
                                  Share #{share.shareNumber}
                                </span>
                                {hasDoubleRequest && (
                                  <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                                    Already Requested
                                  </span>
                                )}
                              </div>
                            </div>
                          </label>
                        )
                      })
                    )}
                  </div>
                  {selectedShareIds.length > 0 && (
                    <p className="text-sm text-indigo-600 mt-2">
                      {selectedShareIds.length} share{selectedShareIds.length !== 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>

                {/* Cost Input */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Cost per Share (RWF) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={requestCost || ''}
                    onChange={(e) => setRequestCost(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 font-semibold text-base placeholder:text-gray-400"
                    placeholder="Enter cost amount"
                    min="0"
                  />
                  {selectedShareIds.length > 0 && requestCost > 0 && (
                    <p className="text-sm text-gray-600 mt-2">
                      Total cost: <span className="font-bold text-gray-900">
                        {(selectedShareIds.length * requestCost).toLocaleString()} RWF
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowRequestModal(false)
                    setSelectedMemberId("")
                    setSelectedShareIds([])
                    setMemberShares([])
                    setMemberArrears(0)
                    setMemberPenalties(0)
                  }}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestDouble}
                  disabled={
                    loading || 
                    !selectedMemberId || 
                    selectedShareIds.length === 0 || 
                    requestCost <= 0 ||
                    memberArrears > 0 ||
                    memberPenalties > 0 ||
                    checkingMemberStatus
                  }
                  className="px-5 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  title={
                    memberArrears > 0 || memberPenalties > 0
                      ? "Member must clear outstanding payments before requesting double"
                      : ""
                  }
                >
                  {loading ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Approval Modal */}
        {showApprovalModal && (
          <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
              <div className="sticky top-0 z-10 bg-gradient-to-r from-green-600 to-green-700 px-6 py-4 rounded-t-2xl border-b border-green-800 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Approve Request</h2>
                <button
                  onClick={() => setShowApprovalModal(false)}
                  className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-gray-700 text-base font-medium">
                  {approvalMode === 'single' 
                    ? 'Are you sure you want to approve this double purchase request?' 
                    : `Are you sure you want to approve all requests with reference number ${approvalReferenceNumber}?`}
                </p>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2">
                    Double Rate <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedDoubleRate}
                    onChange={(e) => setSelectedDoubleRate(e.target.value)}
                    className="w-full px-4 py-3 text-base font-semibold text-gray-900 bg-white border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                    style={{ minHeight: '44px' }}
                  >
                    <option value="" className="text-gray-500">Select double rate</option>
                    {doublePurchaseRates.map((rate) => (
                      <option key={rate.name} value={rate.amount} className="text-gray-900 font-semibold">
                        {rate.name} - {rate.amount.toLocaleString()} RWF
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setShowApprovalModal(false)}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApprovalSubmit}
                  disabled={loading || !selectedDoubleRate}
                  className="px-5 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
              <div className="sticky top-0 z-10 bg-gradient-to-r from-red-600 to-red-700 px-6 py-4 rounded-t-2xl border-b border-red-800 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Reject Request</h2>
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-gray-700">
                  {rejectMode === 'single'
                    ? 'Please provide a reason for rejecting this request:'
                    : `Please provide a reason for rejecting ${rejectMode === 'bulk' && rejectReferenceNumber ? 'all requests with reference number ' + rejectReferenceNumber : 'these requests'}:`}
                </p>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    rows={4}
                    placeholder="Enter reason for rejection..."
                  />
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitRejection}
                  disabled={loading || !rejectReason.trim()}
                  className="px-5 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Refund Modal */}
        {showRefundModal && (
          <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
              <div className="sticky top-0 z-10 bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-4 rounded-t-2xl border-b border-amber-800 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Refund Payout</h2>
                <button
                  onClick={() => setShowRefundModal(false)}
                  className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-gray-700">
                  {refundReferenceNumber
                    ? `Are you sure you want to refund all payouts for reference number ${refundReferenceNumber}?`
                    : 'Are you sure you want to refund this payout?'}
                </p>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Refund Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    rows={4}
                    placeholder="Enter reason for refund..."
                  />
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setShowRefundModal(false)}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRefundSubmit}
                  disabled={loading || !refundReason.trim()}
                  className="px-5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-lg hover:from-amber-700 hover:to-amber-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? 'Processing...' : 'Confirm Refund'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deny All Modal */}
        {showDenyAllModal && (
          <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
              <div className="sticky top-0 z-10 bg-gradient-to-r from-red-600 to-red-700 px-6 py-4 rounded-t-2xl border-b border-red-800 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Deny All Requests</h2>
                <button
                  onClick={() => setShowDenyAllModal(false)}
                  className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-gray-700">
                  {denyAllReferenceNumber
                    ? `Are you sure you want to deny all pending requests with reference number ${denyAllReferenceNumber}?`
                    : 'Are you sure you want to deny all pending requests for this member?'}
                </p>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={denyAllReason}
                    onChange={(e) => setDenyAllReason(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    rows={4}
                    placeholder="Enter reason for denying all requests..."
                  />
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setShowDenyAllModal(false)}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDenyAllSubmit}
                  disabled={loading || !denyAllReason.trim()}
                  className="px-5 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? 'Processing...' : 'Deny All'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Approve All By Reference Modal */}
        {showApproveAllByReferenceModal && (
          <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-auto relative">
              <div className="sticky top-0 z-10 bg-gradient-to-r from-green-600 to-green-700 px-6 py-4 rounded-t-2xl border-b border-green-800 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">Approve All Requests</h2>
                <button
                  onClick={() => setShowApproveAllByReferenceModal(false)}
                  className="text-white/80 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-gray-700">
                  {approveAllReferenceNumber
                    ? `Are you sure you want to approve all pending requests with reference number ${approveAllReferenceNumber}?`
                    : 'Are you sure you want to approve all these requests?'}
                </p>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Double Rate <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedDoubleRate}
                    onChange={(e) => setSelectedDoubleRate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  >
                    <option value="">Select double rate</option>
                    {doublePurchaseRates.map((rate) => (
                      <option key={rate.name} value={rate.amount}>
                        {rate.name} - {rate.amount.toLocaleString()} RWF
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => setShowApproveAllByReferenceModal(false)}
                  className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApproveAllByReferenceSubmit}
                  disabled={loading || !selectedDoubleRate}
                  className="px-5 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? 'Approving...' : 'Approve All'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
