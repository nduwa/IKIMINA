"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import CurrentCycleWeekBanner from "@/components/CurrentCycleWeekBanner"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"
import * as XLSX from 'xlsx'
import {
  AddContributionModal,
  MemberDetailsModal,
  SharesListModal,
  DeleteContributionModal,
  ContributionReportModal,
} from "@/components/IKIMINA/contributions"

interface Cycle {
  id: string
  cycleNumber: number
  startDate: string
  endDate: string
  isCompleted: boolean
  isLocked: boolean
}

interface Member {
  id: string
  fullName: string
  phone: string
  shareCount: number
  shares: Share[]
}

interface Share {
  id: string
  shareNumber: number
  member: {
    id: string
    fullName: string
    phone: string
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
  week?: {
    id: string
    weekNumber: number
    startDate: string
    endDate: string
  } | null
}

export default function ContributionsClient() {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)

  // Data state
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [shares, setShares] = useState<Share[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [contributions, setContributions] = useState<Contribution[]>([])
  const [payouts, setPayouts] = useState<any[]>([])
  const [contributionAmountPerShare, setContributionAmountPerShare] = useState<number>(20000)
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [lateFeeBeforePayout, setLateFeeBeforePayout] = useState<number>(0)
  const [lateFeeAfterPayout, setLateFeeAfterPayout] = useState<number>(0)
  const [currentWeek, setCurrentWeek] = useState<{id: string, weekNumber: number, startDate: string, endDate: string} | null>(null)
  const [activeCycle, setActiveCycle] = useState<{id: string, cycleNumber: number} | null>(null)
  const [weeks, setWeeks] = useState<Array<{id: string, weekNumber: number, startDate: string, endDate: string, isCurrent: boolean}>>([])

  // Modal state
  const [showContributionModal, setShowContributionModal] = useState(false)
  const [showMemberDetailsModal, setShowMemberDetailsModal] = useState(false)
  const [selectedMemberForDetails, setSelectedMemberForDetails] = useState<Member | null>(null)
  const [showSharesListModal, setShowSharesListModal] = useState(false)
  const [selectedMemberId, setSelectedMemberId] = useState("")
  const [selectedCycleId, setSelectedCycleId] = useState("")
  const [selectedWeekId, setSelectedWeekId] = useState("")
  const [amount, setAmount] = useState<number>(0)
  const [expectedAmount, setExpectedAmount] = useState<number>(0)
  const [isLate, setIsLate] = useState(false)
  const [arrears, setArrears] = useState<number>(0)
  
  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteReason, setDeleteReason] = useState("")
  const [deleteContributionIds, setDeleteContributionIds] = useState<string[]>([])

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    fetchData()
    fetchIKIMINASettings()
    fetchActiveCycle()
  }, [])

  const fetchIKIMINASettings = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        setContributionAmountPerShare(data.contributionAmount || 20000)
        setCycleFrequency(data.cycleFrequency || "WEEKLY")
        setLateFeeBeforePayout(data.lateFeeBeforePayout || 0)
        setLateFeeAfterPayout(data.lateFeeAfterPayout || 0)
      }
    } catch (error) {
      console.error("Error fetching IKIMINA settings:", error)
    }
  }

  const fetchActiveCycle = async () => {
    try {
      const response = await fetch('/api/cycles?current=true')
      if (response.ok) {
        const cycles = await response.json()
        if (cycles && cycles.length > 0) {
          setActiveCycle({ id: cycles[0].id, cycleNumber: cycles[0].cycleNumber })
          setSelectedCycleId(cycles[0].id)
          await fetchWeeksForCycle(cycles[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching active cycle:', error)
    }
  }

  const fetchWeeksForCycle = async (cycleId: string, skipSetSelectedWeek = false) => {
    try {
      const response = await fetch(`/api/weeks?cycleId=${cycleId}`)
      if (response.ok) {
        const data = await response.json()
        const allWeeks = data.weeks || []
        
        const today = new Date()
        
        const weeksUpToCurrent = allWeeks.filter((w: any) => {
          const weekStart = new Date(w.startDate)
          return weekStart <= today
        })
        
        setWeeks(weeksUpToCurrent)
        
        // Fetch the current week from the API instead of calculating it here
        const currentWeekResponse = await fetch('/api/weeks?current=true')
        if (currentWeekResponse.ok) {
          const currentWeekData = await currentWeekResponse.json()
          const current = currentWeekData.week
          
          if (current) {
            setCurrentWeek(current)
            if (!skipSetSelectedWeek) {
              setSelectedWeekId(current.id)
            }
          } else if (weeksUpToCurrent.length > 0 && !skipSetSelectedWeek) {
            setSelectedWeekId(weeksUpToCurrent[weeksUpToCurrent.length - 1].id)
            setCurrentWeek(null)
          }
        }
      }
    } catch (error) {
      console.error('Error fetching weeks:', error)
    }
  }

  useEffect(() => {
    if (selectedMemberId) {
      const member = members.find(m => m.id === selectedMemberId)
      if (member) {
        const expected = member.shareCount * contributionAmountPerShare
        setExpectedAmount(expected)
        setAmount(expected)
      }
    } else {
      setExpectedAmount(0)
      setAmount(0)
    }
  }, [selectedMemberId, members, contributionAmountPerShare])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [cyclesRes, sharesRes, contributionsRes, payoutsRes] = await Promise.all([
        fetch("/api/cycles"),
        fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
        fetch("/api/contributions"),
        fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`),
      ])

      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json()
        setCycles(cyclesData.cycles || [])
      }
      
      if (sharesRes.ok) {
        const sharesData = await sharesRes.json()
        setShares(sharesData)
        
        const memberMap = new Map<string, Member>()
        sharesData.forEach((share: Share) => {
          if (share.member) {
            const memberId = share.member.id
            if (!memberMap.has(memberId)) {
              memberMap.set(memberId, {
                id: memberId,
                fullName: share.member.fullName,
                phone: share.member.phone,
                shareCount: 0,
                shares: []
              })
            }
            const member = memberMap.get(memberId)!
            member.shareCount++
            member.shares.push(share)
          }
        })
        setMembers(Array.from(memberMap.values()))
      }
      
      if (contributionsRes.ok) setContributions(await contributionsRes.json())
      if (payoutsRes.ok) setPayouts(await payoutsRes.json())
    } catch (error) {
      console.error("Error fetching data:", error)
      showError("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleRecordContribution = async () => {
    try {
      setLoading(true)

      const member = members.find(m => m.id === selectedMemberId)
      if (!member) {
        throw new Error("Member not found")
      }

      if (member.shares.length === 0) {
        throw new Error("Member has no shares")
      }

      // Fetch payouts to check if shares have been paid out in the current cycle
      const payoutsResponse = await fetch(`/api/payouts?ikiminaId=${session?.user?.ikiminaId}`)
      const payoutsData = payoutsResponse.ok ? await payoutsResponse.json() : []

      const shortfall = expectedAmount - amount
      const amountPerShare = amount / member.shareCount
      
      // Get selected week details to calculate how many weeks late
      const selectedWeek = weeks.find(w => w.id === selectedWeekId)

      const contributionPromises = member.shares.map(share => {
        // Check if this share has been paid out in the selected cycle (normal or double purchase)
        const hasPayout = payoutsData.some((p: any) => 
          p.share?.id === share.id && p.cycle?.id === selectedCycleId
        )
        
        // Automatically mark as late if member has been paid out
        const isActuallyLate = isLate || hasPayout
        
        // Apply late fee if marked as late OR if member has been paid out
        // Calculate penalty based on how many weeks late (currentWeek - selectedWeek)
        let lateFeePerShare = 0
        let weeksLate = 0
        if (isActuallyLate && selectedWeek && currentWeek) {
          weeksLate = currentWeek.weekNumber - selectedWeek.weekNumber
          const lateFeeRate = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
          lateFeePerShare = weeksLate * lateFeeRate
        }
        
        // Total arrears = shortfall + accumulated late fee
        const totalArrearsPerShare = (shortfall > 0 ? (shortfall / member.shareCount) : 0) + lateFeePerShare

        // Prepare penalties array if contribution is late and has late fees
        const penalties = []
        if (isActuallyLate && lateFeePerShare > 0 && selectedWeek) {
          penalties.push({
            amount: lateFeePerShare,
            reason: `Late fee for week ${selectedWeek.weekNumber} (${weeksLate} weeks late)`,
            penaltyType: 'LATE_CONTRIBUTION',
            isAutoCalculated: true,
            isPaid: true, // Paid with this contribution
          })
        }

        return fetch("/api/contributions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: share.id,
            cycleId: selectedCycleId,
            weekId: selectedWeekId || null,
            amount: amountPerShare,
            isLate: isActuallyLate, // Automatically true if paid out
            arrears: totalArrearsPerShare,
            penalties: penalties.length > 0 ? penalties : undefined, // Include penalties if any
          }),
        })
      })

      const responses = await Promise.all(contributionPromises)
      
      const failedResponses = responses.filter(r => !r.ok)
      if (failedResponses.length > 0) {
        const error = await failedResponses[0].json()
        throw new Error(error.error || "Failed to record contribution")
      }

      showSuccess("Contribution recorded successfully")
      setShowContributionModal(false)
      resetContributionForm()
      setCurrentPage(1) // Reset to first page after adding new contribution
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleShowMemberDetails = (memberId: string) => {
    const member = members.find(m => m.id === memberId)
    if (member) {
      setSelectedMemberForDetails(member)
      setShowMemberDetailsModal(true)
    }
  }

  const openDeleteModal = (contributionIds: string[]) => {
    setDeleteContributionIds(contributionIds)
    setDeleteReason("")
    setShowDeleteModal(true)
  }

  const handleDeleteContributionGroup = async () => {
    try {
      if (!deleteReason.trim()) {
        showError("Please provide a reason for deletion")
        return
      }

      setLoading(true)

      const deletePromises = deleteContributionIds.map(id =>
        fetch(`/api/contributions/${id}`, {
          method: "DELETE",
        })
      )

      const responses = await Promise.all(deletePromises)
      const failedResponses = responses.filter(r => !r.ok)

      if (failedResponses.length > 0) {
        throw new Error(`Failed to delete ${failedResponses.length} contribution(s)`)
      }

      showSuccess(`Successfully deleted ${deleteContributionIds.length} contribution(s). Reason: ${deleteReason}`)
      setShowDeleteModal(false)
      setDeleteReason("")
      setDeleteContributionIds([])
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resetContributionForm = () => {
    setSelectedMemberId("")
    setAmount(0)
    setExpectedAmount(0)
    setIsLate(false)
    setArrears(0)
    
    if (activeCycle) {
      setSelectedCycleId(activeCycle.id)
    }
    const currentWeekInList = weeks.find(w => w.isCurrent)
    if (currentWeekInList) {
      setSelectedWeekId(currentWeekInList.id)
    }
  }

  const generateContributionReport = () => {
    // Calculate summary statistics
    const totalContributions = contributions.length
    const onTimeContributions = contributions.filter(c => !c.isLate).length
    const lateContributions = contributions.filter(c => c.isLate).length
    const totalAmount = contributions.reduce((sum, c) => sum + c.amount, 0)
    const totalArrears = contributions.reduce((sum, c) => sum + c.arrears, 0)
    
    // Calculate amounts for on-time and late contributions
    const onTimeAmount = contributions.filter(c => !c.isLate).reduce((sum, c) => sum + c.amount, 0)
    const lateAmount = contributions.filter(c => c.isLate).reduce((sum, c) => sum + c.amount, 0)
    
    // Calculate total penalties (late fees paid)
    let totalPenalties = 0
    contributions.forEach(c => {
      if (c.isLate && c.arrears > 0) {
        const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
        const lateFee = c.arrears - shortfall
        if (lateFee > 0) {
          totalPenalties += lateFee
        }
      }
    })

    // Group contributions by member
    const memberStats = new Map<string, {
      memberName: string
      totalContributions: number
      onTimeCount: number
      lateCount: number
      totalAmount: number
      totalArrears: number
      totalPenalties: number
      totalPenaltiesDue: number
      shares: number
      weeks: Set<number>
    }>()

    contributions.forEach(contribution => {
      const memberId = contribution.share.member?.id || 'unassigned'
      const memberName = contribution.share.member?.fullName || 'Unassigned'
      
      if (!memberStats.has(memberId)) {
        const member = members.find(m => m.id === memberId)
        memberStats.set(memberId, {
          memberName,
          totalContributions: 0,
          onTimeCount: 0,
          lateCount: 0,
          totalAmount: 0,
          totalArrears: 0,
          totalPenalties: 0,
          totalPenaltiesDue: 0,
          shares: member?.shareCount || 0,
          weeks: new Set<number>()
        })
      }
      
      const stats = memberStats.get(memberId)!
      stats.totalContributions++
      if (contribution.isLate) {
        stats.lateCount++
      } else {
        stats.onTimeCount++
      }
      stats.totalAmount += contribution.amount
      stats.totalArrears += contribution.arrears
      
      // Calculate penalties (late fees) for this contribution
      if (contribution.isLate && contribution.arrears > 0) {
        const shortfall = Math.max(0, contributionAmountPerShare - contribution.amount)
        const lateFee = contribution.arrears - shortfall
        if (lateFee > 0) {
          stats.totalPenalties += lateFee
        }
      }
      
      if (contribution.week?.weekNumber) {
        stats.weeks.add(contribution.week.weekNumber)
      }
    })

    // Calculate actual current arrears for each member
    if (currentWeek && activeCycle) {
      memberStats.forEach((stats, memberId) => {
        const memberContribs = contributions.filter(c => 
          (c.share.member?.id || 'unassigned') === memberId && 
          c.cycle.id === activeCycle.id
        )
        const contributedWeeks = new Set(memberContribs.map(c => c.week?.weekNumber).filter(w => w))
        let arrearsAmount = 0
        
        // Calculate arrears from missing past weeks
        let missingWeeks = 0
        for (let i = 1; i < currentWeek.weekNumber; i++) {
          if (!contributedWeeks.has(i)) missingWeeks++
        }
        arrearsAmount = missingWeeks * contributionAmountPerShare * stats.shares
        
        // Add remaining balance from partial payment in current week
        const currentWeekContribs = memberContribs.filter(c => c.week?.weekNumber === currentWeek.weekNumber)
        const currentWeekTotal = currentWeekContribs.reduce((sum, c) => sum + c.amount, 0)
        const expectedForCurrentWeek = contributionAmountPerShare * stats.shares
        if (currentWeekTotal > 0 && currentWeekTotal < expectedForCurrentWeek) {
          arrearsAmount += (expectedForCurrentWeek - currentWeekTotal)
        }
        
        // Add shortfall from partial payments in past weeks (excluding late fees)
        memberContribs.forEach(c => {
          if (c.arrears > 0 && c.week && c.week.weekNumber < currentWeek.weekNumber) {
            const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
            arrearsAmount += shortfall
          }
        })
        
        // Update the stats with calculated arrears
        stats.totalArrears = arrearsAmount
        
        // Calculate penalties due (unpaid late fees)
        let totalPenaltyDue = 0
        if (currentWeek && activeCycle) {
          const hasPayout = payouts.some((p: any) => 
            members.find(m => m.id === memberId)?.shares.some((s: any) => s.shareNumber === p.share?.shareNumber) && 
            p.cycle?.id === activeCycle?.id
          )
          const lateFee = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
          
          // For each missing week, calculate accumulated penalty
          for (let i = 1; i < currentWeek.weekNumber; i++) {
            if (!contributedWeeks.has(i)) {
              const weeksLate = currentWeek.weekNumber - i
              totalPenaltyDue += weeksLate * lateFee * stats.shares
            }
          }
        }
        stats.totalPenaltiesDue = totalPenaltyDue
      })
    }

    // Group contributions by cycle
    const cycleStats = new Map<string, {
      cycleNumber: number
      totalContributions: number
      onTimeCount: number
      lateCount: number
      totalAmount: number
      totalArrears: number
    }>()

    contributions.forEach(contribution => {
      const cycleId = contribution.cycle.id
      const cycleNumber = contribution.cycle.cycleNumber
      
      if (!cycleStats.has(cycleId)) {
        cycleStats.set(cycleId, {
          cycleNumber,
          totalContributions: 0,
          onTimeCount: 0,
          lateCount: 0,
          totalAmount: 0,
          totalArrears: 0
        })
      }
      
      const stats = cycleStats.get(cycleId)!
      stats.totalContributions++
      if (contribution.isLate) {
        stats.lateCount++
      } else {
        stats.onTimeCount++
      }
      stats.totalAmount += contribution.amount
      stats.totalArrears += contribution.arrears
    })

    return {
      summary: {
        totalContributions,
        onTimeContributions,
        lateContributions,
        totalAmount,
        onTimeAmount,
        lateAmount,
        totalArrears: Array.from(memberStats.values()).reduce((sum, stat) => sum + stat.totalArrears, 0),
        totalPenalties,
        totalPenaltiesDue: Array.from(memberStats.values()).reduce((sum, stat) => sum + stat.totalPenaltiesDue, 0)
      },
      memberBreakdown: Array.from(memberStats.values()).map(stat => ({
        ...stat,
        weeks: stat.weeks.size
      })).sort((a, b) => 
        b.totalContributions - a.totalContributions
      ),
      cycleBreakdown: Array.from(cycleStats.values()).sort((a, b) => 
        a.cycleNumber - b.cycleNumber
      )
    }
  }

  const exportContributionReportToCSV = () => {
    const report = generateContributionReport()
    
    // Create workbook and worksheet
    const wb = XLSX.utils.book_new()
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    
    // Prepare data array
    const data: any[][] = []
    
    // Title row
    data.push([`CONTRIBUTION REPORT (${todayDate})`])
    data.push([]) // Empty row
    
    // Column headers
    data.push([
      'Member Name',
      'Total Contributions',
      'On-Time',
      'Late',
      'Weeks Paid',
      'Total Amount (RWF)',
      'Arrears (RWF)',
      'Penalties Paid (RWF)',
      'Penalties Due (RWF)',
      'Number of Shares',
      'Payment Rate (%)'
    ])
    
    // Data rows
    report.memberBreakdown.forEach(member => {
      const paymentRate = member.weeks > 0 ? ((member.onTimeCount / member.weeks) * 100).toFixed(1) : '0.0'
      data.push([
        member.memberName,
        member.totalContributions,
        member.onTimeCount,
        member.lateCount,
        member.weeks,
        member.totalAmount,
        member.totalArrears,
        member.totalPenalties,
        member.totalPenaltiesDue,
        member.shares,
        paymentRate
      ])
    })
    
    // Create worksheet from data
    const ws = XLSX.utils.aoa_to_sheet(data)
    
    // Set column widths
    ws['!cols'] = [
      { wch: 25 }, // Member Name
      { wch: 18 }, // Total Contributions
      { wch: 10 }, // On-Time
      { wch: 8 },  // Late
      { wch: 12 }, // Weeks Paid
      { wch: 18 }, // Total Amount
      { wch: 15 }, // Arrears
      { wch: 20 }, // Penalties Paid
      { wch: 18 }, // Penalties Due
      { wch: 16 }, // Number of Shares
      { wch: 16 }  // Payment Rate
    ]
    
    // Merge title cells (A1:K1)
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }]
    
    // Apply styles to title (row 1)
    if (ws['A1']) {
      ws['A1'].s = {
        font: { bold: true, sz: 24 },
        alignment: { horizontal: 'center', vertical: 'center' }
      }
    }
    
    // Apply styles to header row (row 3)
    const headerCells = ['A3', 'B3', 'C3', 'D3', 'E3', 'F3', 'G3', 'H3', 'I3', 'J3', 'K3']
    headerCells.forEach(cell => {
      if (ws[cell]) {
        ws[cell].s = {
          font: { bold: true },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      }
    })
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Contribution Report')
    
    // Generate Excel file and download
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]
    XLSX.writeFile(wb, `contribution-report-${activeCycle ? `cycle-${activeCycle.cycleNumber}-` : ''}${timestamp}.xlsx`)
  }

  const handlePrintReport = () => {
    const report = generateContributionReport()
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    
    // Create print window content
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Contribution Report - ${todayDate}</title>
          <style>
            @media print {
              @page { margin: 1cm; }
              body { margin: 0; }
            }
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              color: #333;
              line-height: 1.4;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 15px;
              border-bottom: 2px solid #1f2937;
            }
            .title {
              font-size: 24px;
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 5px;
            }
            .subtitle {
              font-size: 12px;
              color: #6b7280;
            }
            .section {
              margin-bottom: 25px;
              page-break-inside: avoid;
            }
            .section-title {
              font-size: 14px;
              font-weight: bold;
              color: #374151;
              margin-bottom: 10px;
              padding-bottom: 5px;
              border-bottom: 1px solid #d1d5db;
            }
            .stats-grid {
              display: grid;
              grid-template-columns: repeat(5, 1fr);
              gap: 10px;
              margin-bottom: 20px;
            }
            .stat-card {
              border: 1px solid #d1d5db;
              border-radius: 6px;
              padding: 10px;
              background-color: #f9fafb;
            }
            .stat-label {
              font-size: 9px;
              color: #6b7280;
              text-transform: uppercase;
              margin-bottom: 3px;
            }
            .stat-value {
              font-size: 16px;
              font-weight: bold;
              color: #1f2937;
            }
            .financial-grid {
              display: grid;
              grid-template-columns: repeat(6, 1fr);
              gap: 10px;
              margin-bottom: 20px;
              padding: 12px;
              background-color: #f3f4f6;
              border-radius: 6px;
            }
            .financial-item {
              text-align: center;
            }
            .financial-label {
              font-size: 9px;
              color: #4b5563;
              margin-bottom: 3px;
            }
            .financial-value {
              font-size: 11px;
              font-weight: bold;
              color: #1f2937;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }
            th {
              background-color: #f3f4f6;
              padding: 10px 8px;
              font-size: 9px;
              font-weight: bold;
              border: 1px solid #d1d5db;
              color: #374151;
            }
            td {
              padding: 8px;
              font-size: 9px;
              border: 1px solid #e5e7eb;
            }
            tr:nth-child(even) {
              background-color: #f9fafb;
            }
            .text-right {
              text-align: right;
            }
            .text-center {
              text-align: center;
            }
            .font-bold {
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">CONTRIBUTION REPORT</div>
            <div class="subtitle">Cycle ${activeCycle?.cycleNumber || 'N/A'} • ${todayDate}</div>
          </div>

          <div class="section">
            <div class="section-title">Summary Statistics</div>
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-label">Total Contributions</div>
                <div class="stat-value">${report.summary.totalContributions}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">On-Time</div>
                <div class="stat-value">${report.summary.onTimeContributions}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Late</div>
                <div class="stat-value">${report.summary.lateContributions}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Penalties Paid</div>
                <div class="stat-value">${report.summary.totalPenalties.toLocaleString()} RWF</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Penalties Due</div>
                <div class="stat-value">${report.summary.totalPenaltiesDue.toLocaleString()} RWF</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Financial Summary</div>
            <div class="financial-grid">
              <div class="financial-item">
                <div class="financial-label">Total Amount</div>
                <div class="financial-value">${report.summary.totalAmount.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">On-Time</div>
                <div class="financial-value">${report.summary.onTimeAmount.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Late</div>
                <div class="financial-value">${report.summary.lateAmount.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Total Arrears</div>
                <div class="financial-value">${report.summary.totalArrears.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Penalties Paid</div>
                <div class="financial-value">${report.summary.totalPenalties.toLocaleString()} RWF</div>
              </div>
              <div class="financial-item">
                <div class="financial-label">Penalties Due</div>
                <div class="financial-value">${report.summary.totalPenaltiesDue.toLocaleString()} RWF</div>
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
                  <th class="text-center">On-Time</th>
                  <th class="text-center">Late</th>
                  <th class="text-center">Weeks</th>
                  <th class="text-right">Total Amount (RWF)</th>
                  <th class="text-right">Arrears (RWF)</th>
                  <th class="text-right">Penalties Paid (RWF)</th>
                  <th class="text-right">Penalties Due (RWF)</th>
                  <th class="text-center">Shares</th>
                </tr>
              </thead>
              <tbody>
                ${report.memberBreakdown.map(member => `
                  <tr>
                    <td class="font-bold">${member.memberName}</td>
                    <td class="text-center font-bold">${member.totalContributions}</td>
                    <td class="text-center">${member.onTimeCount}</td>
                    <td class="text-center">${member.lateCount}</td>
                    <td class="text-center">${member.weeks}</td>
                    <td class="text-right font-bold">${member.totalAmount.toLocaleString()}</td>
                    <td class="text-right font-bold">${member.totalArrears.toLocaleString()}</td>
                    <td class="text-right font-bold">${member.totalPenalties.toLocaleString()}</td>
                    <td class="text-right font-bold">${member.totalPenaltiesDue.toLocaleString()}</td>
                    <td class="text-center font-bold">${member.shares}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </body>
      </html>
    `
    
    // Open print window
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

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Modern Hero Header with Current Week Banner */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded-2xl shadow-xl p-4 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              {/* Left Side - Title */}
              <div className="flex-1 min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-1">Contribution Management</h1>
                <p className="text-gray-300 text-sm sm:text-base">Track and manage member contributions with detailed analytics</p>
              </div>
              
              {/* Right Side - Current Week Banner */}
              <div className="flex-shrink-0">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 sm:p-3 md:p-4 border border-white/20">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] sm:text-xs text-gray-400 font-medium">Current Week</p>
                      <p className="text-sm sm:text-base md:text-lg font-bold text-white">Week 9</p>
                      <p className="text-[10px] sm:text-xs text-gray-300 truncate">Feb 3 - Feb 9</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contributions Content */}
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex-1">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent mb-3">Contribution Records</h2>
              
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowReportModal(true)}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                View Report
              </button>
              <button
                onClick={() => {
                  // Reset form to initial state before opening modal
                  setSelectedMemberId("")
                  setAmount(0)
                  setExpectedAmount(0)
                  setIsLate(false)
                  setArrears(0)
                  
                  // Set active cycle
                  if (activeCycle) {
                    setSelectedCycleId(activeCycle.id)
                  }
                  
                  // Set current week
                  if (currentWeek) {
                    setSelectedWeekId(currentWeek.id)
                  }
                  
                  setShowContributionModal(true)
                }}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Contribution
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-gray-600 to-gray-700">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Member</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Week</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Total Amount</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Arrears (Shortfalls)</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Penalty Due</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {contributions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <div className="w-20 h-20 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center mb-4">
                            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <p className="text-gray-500 text-lg font-medium mb-1">No contributions recorded yet</p>
                          <p className="text-gray-400 text-sm">Start by recording your first contribution</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      // Group by member and get their last paid week
                      const groupedContributions = contributions.reduce((acc, contribution) => {
                        const memberName = contribution.share.member?.fullName || "Unassigned"
                        const memberId = contribution.share.member?.id || "unassigned"
                        const key = memberId
                        
                        if (!acc[key]) {
                          acc[key] = {
                            memberName,
                            memberId,
                            paidAt: contribution.paidAt,
                            cycle: contribution.cycle,
                            week: contribution.week,
                            lastWeek: contribution.week,
                            contributions: [],
                            totalAmount: 0,
                            totalArrears: 0,
                            totalPenalty: 0,
                            totalPaidPenalties: 0,
                            isLate: contribution.isLate,
                            shareNumbers: new Set(),
                            shareCount: 0,
                            allWeeks: new Set()
                          }
                        }
                        
                        // Update last week if this contribution is more recent
                        const currentWeekNum = contribution.week?.weekNumber || 0
                        const lastWeekNum = acc[key].lastWeek?.weekNumber || 0
                        if (currentWeekNum > lastWeekNum) {
                          acc[key].lastWeek = contribution.week
                          acc[key].paidAt = contribution.paidAt
                        }
                        
                        acc[key].contributions.push(contribution)
                        acc[key].totalAmount += contribution.amount
                        acc[key].totalArrears += contribution.arrears
                        acc[key].shareNumbers.add(contribution.share.shareNumber)
                        if (contribution.week?.weekNumber) {
                          acc[key].allWeeks.add(contribution.week.weekNumber)
                        }
                        // Track paid penalties (late fees from contributions marked as late)
                        if (contribution.isLate && contribution.arrears > 0) {
                          // Extract the late fee portion from arrears
                          const shortfall = Math.max(0, contributionAmountPerShare - contribution.amount)
                          const lateFee = contribution.arrears - shortfall
                          if (lateFee > 0) {
                            acc[key].totalPaidPenalties += lateFee
                          }
                        }
                        
                        return acc
                      }, {} as Record<string, any>)
                      
                      // Convert sets to arrays and calculate share count
                      Object.values(groupedContributions).forEach((group: any) => {
                        group.shareNumbers = (Array.from(group.shareNumbers) as number[]).sort((a, b) => a - b)
                        group.shareCount = group.shareNumbers.length
                      })
                      
                      const sortedGroups = Object.values(groupedContributions)
                        .sort((a: any, b: any) => {
                          // Sort by last week number descending
                          const aWeekNum = a.lastWeek?.weekNumber || 0
                          const bWeekNum = b.lastWeek?.weekNumber || 0
                          if (aWeekNum !== bWeekNum) {
                            return bWeekNum - aWeekNum
                          }
                          return a.memberName.localeCompare(b.memberName)
                        })
                      
                      // Pagination logic
                      const totalPages = Math.ceil(sortedGroups.length / itemsPerPage)
                      const startIndex = (currentPage - 1) * itemsPerPage
                      const endIndex = startIndex + itemsPerPage
                      const paginatedGroups = sortedGroups.slice(startIndex, endIndex)
                      
                      return paginatedGroups.map((group: any) => (
                          <tr key={`${group.memberId}-${group.cycle.id}`} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {new Date(group.paidAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <button
                                onClick={() => handleShowMemberDetails(group.memberId)}
                                className="text-blue-600 hover:text-blue-800 font-medium hover:underline"
                              >
                                {group.memberName}
                              </button>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {group.lastWeek ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  Week {group.lastWeek.weekNumber}
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {group.totalAmount.toLocaleString()} RWF
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {(() => {
                                // Calculate arrears: total missing share contributions for past weeks
                                // Get all weeks for this member in the active cycle up to current week
                                const memberContributions = contributions.filter(c => 
                                  c.share.member?.id === group.memberId && 
                                  c.cycle.id === group.cycle.id
                                )
                                
                                // Get unique weeks this member has contributed to
                                const contributedWeeks = new Set(
                                  memberContributions
                                    .map(c => c.week?.weekNumber)
                                    .filter(w => w !== null && w !== undefined)
                                )
                                
                                // Calculate missing weeks (weeks before current week that don't have contributions)
                                let missingWeeks = 0
                                let arrearsAmount = 0
                                if (currentWeek && group.cycle.id === activeCycle?.id) {
                                  // Count weeks from 1 to current week-1 that are missing
                                  for (let i = 1; i < currentWeek.weekNumber; i++) {
                                    if (!contributedWeeks.has(i)) {
                                      missingWeeks++
                                    }
                                  }
                                  
                                  // Calculate arrears from missing past weeks
                                  arrearsAmount = missingWeeks * contributionAmountPerShare * group.shareCount
                                  
                                  // Add remaining balance from partial payment in current week
                                  const currentWeekContribs = memberContributions.filter(c => c.week?.weekNumber === currentWeek.weekNumber)
                                  const currentWeekTotal = currentWeekContribs.reduce((sum, c) => sum + c.amount, 0)
                                  const expectedForCurrentWeek = contributionAmountPerShare * group.shareCount
                                  if (currentWeekTotal > 0 && currentWeekTotal < expectedForCurrentWeek) {
                                    arrearsAmount += (expectedForCurrentWeek - currentWeekTotal)
                                  }
                                  
                                  // Add shortfall from partial payments in past weeks
                                  memberContributions.forEach(c => {
                                    if (c.arrears > 0 && c.week && c.week.weekNumber < currentWeek.weekNumber) {
                                      arrearsAmount += c.arrears
                                    }
                                  })
                                }
                                
                                return arrearsAmount > 0 ? (
                                  <span className="text-orange-600 font-medium">
                                    {arrearsAmount.toLocaleString()} RWF
                                    <span className="text-xs text-gray-500 ml-1">({missingWeeks} week{missingWeeks !== 1 ? 's' : ''})</span>
                                  </span>
                                ) : (
                                  "-"
                                )
                              })()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {(() => {
                                // Calculate cumulative penalty: For each missing week i, penalty += (currentWeek - i) * lateFee * shares
                                
                                if (!currentWeek || group.cycle.id !== activeCycle?.id) {
                                  return "-"
                                }
                                
                                // Get all weeks for this member in the active cycle up to current week
                                const memberContributions = contributions.filter(c => 
                                  c.share.member?.id === group.memberId && 
                                  c.cycle.id === group.cycle.id
                                )
                                
                                // Get unique weeks this member has contributed to
                                const contributedWeeks = new Set(
                                  memberContributions
                                    .map(c => c.week?.weekNumber)
                                    .filter(w => w !== null && w !== undefined)
                                )
                                
                                // Get member's shares to check payout status individually
                                const member = members.find(m => m.id === group.memberId)
                                
                                if (!member?.shares || member.shares.length === 0) {
                                  return "-"
                                }
                                
                                // Calculate accumulated penalties for each missing week
                                let totalPenalty = 0
                                let missingWeeksCount = 0
                                
                                // For each week from 1 to current week (exclusive)
                                for (let i = 1; i < currentWeek.weekNumber; i++) {
                                  if (!contributedWeeks.has(i)) {
                                    missingWeeksCount++
                                    // weeksLate = currentWeek - i
                                    const weeksLate = currentWeek.weekNumber - i
                                    
                                    // Calculate penalty for each share based on its individual payout status
                                    member.shares.forEach(share => {
                                      const hasPayout = payouts.some((p: any) => 
                                        p.share?.id === share.id && 
                                        p.cycle?.id === group.cycle.id
                                      )
                                      const lateFee = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
                                      // penalty += weeksLate * lateFee * shares
                                      totalPenalty += weeksLate * lateFee
                                    })
                                  }
                                }
                                
                                return totalPenalty > 0 ? (
                                  <span className="text-red-600 font-medium">
                                    {totalPenalty.toLocaleString()} RWF
                                    <span className="text-xs text-gray-500 ml-1">({missingWeeksCount} missed)</span>
                                  </span>
                                ) : (
                                  <span className="text-green-600 font-medium">-</span>
                                )
                              })()}
                            </td>
                          </tr>
                        ))
                    })()
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {contributions.length > 0 && (() => {
              const groupedContributions = contributions.reduce((acc, contribution) => {
                const memberName = contribution.share.member?.fullName || "Unassigned"
                const memberId = contribution.share.member?.id || "unassigned"
                const cycleId = contribution.cycle.id
                const weekId = contribution.week?.id || "no-week"
                const key = `${memberId}-${weekId}-${cycleId}`
                if (!acc[key]) {
                  acc[key] = true
                }
                return acc
              }, {} as Record<string, boolean>)
              
              const totalRecords = Object.keys(groupedContributions).length
              const totalPages = Math.ceil(totalRecords / itemsPerPage)
              
              if (totalPages <= 1) return null
              
              return (
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50">
                  <div className="text-xs sm:text-sm text-gray-600">
                    Showing {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, totalRecords)} of {totalRecords} records
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      First
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    
                    {/* Page Numbers - Desktop */}
                    <div className="hidden sm:flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(p => {
                          if (totalPages <= 5) return true;
                          if (p === 1 || p === totalPages) return true;
                          if (Math.abs(p - currentPage) <= 1) return true;
                          return false;
                        })
                        .map((p, idx, arr) => (
                          <span key={p}>
                            {idx > 0 && arr[idx - 1] !== p - 1 && (
                              <span className="px-1 text-gray-400">...</span>
                            )}
                            <button
                              onClick={() => setCurrentPage(p)}
                              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                                currentPage === p
                                  ? 'bg-gray-700 text-white'
                                  : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              {p}
                            </button>
                          </span>
                        ))}
                    </div>
                    
                    {/* Mobile page indicator */}
                    <span className="sm:hidden px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-lg">
                      {currentPage} / {totalPages}
                    </span>
                    
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={currentPage === totalPages}
                      className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Last
                    </button>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>

        <AddContributionModal
          isOpen={showContributionModal}
          onClose={() => {
            setShowContributionModal(false)
            resetContributionForm()
          }}
          onSubmit={handleRecordContribution}
          loading={loading}
          activeCycle={activeCycle}
          currentWeek={currentWeek}
          weeks={weeks}
          members={members}
          contributions={contributions}
          payouts={payouts}
          selectedMemberId={selectedMemberId}
          setSelectedMemberId={setSelectedMemberId}
          selectedWeekId={selectedWeekId}
          setSelectedWeekId={setSelectedWeekId}
          amount={amount}
          setAmount={setAmount}
          expectedAmount={expectedAmount}
          isLate={isLate}
          setIsLate={setIsLate}
          lateFeeBeforePayout={lateFeeBeforePayout}
          lateFeeAfterPayout={lateFeeAfterPayout}
          resetForm={resetContributionForm}
        />

        <MemberDetailsModal
          isOpen={showMemberDetailsModal}
          onClose={() => {
            setShowMemberDetailsModal(false)
            setSelectedMemberForDetails(null)
          }}
          member={selectedMemberForDetails}
          activeCycle={activeCycle}
          currentWeek={currentWeek}
          contributions={contributions}
          payouts={payouts}
          contributionAmountPerShare={contributionAmountPerShare}
          lateFeeBeforePayout={lateFeeBeforePayout}
          lateFeeAfterPayout={lateFeeAfterPayout}
          onDeleteContribution={(ids: string[]) => {
            openDeleteModal(ids)
            setShowMemberDetailsModal(false)
          }}
          onShowSharesList={() => setShowSharesListModal(true)}
          loading={loading}
        />

        <SharesListModal
          isOpen={showSharesListModal}
          onClose={() => setShowSharesListModal(false)}
          member={selectedMemberForDetails}
          activeCycle={activeCycle}
          payouts={payouts}
        />

        <DeleteContributionModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false)
            setDeleteReason("")
            setDeleteContributionIds([])
          }}
          onDelete={handleDeleteContributionGroup}
          deleteReason={deleteReason}
          setDeleteReason={setDeleteReason}
          contributionCount={deleteContributionIds.length}
          loading={loading}
        />

        <ContributionReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          report={generateContributionReport()}
          activeCycle={activeCycle}
          onPrint={handlePrintReport}
          onExportExcel={() => {
            exportContributionReportToCSV()
            setShowReportModal(false)
          }}
        />
      </div>
    </DashboardLayout>
  )
}
