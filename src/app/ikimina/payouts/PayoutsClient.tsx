"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import CurrentCycleWeekBanner from "@/components/CurrentCycleWeekBanner"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"
import {
  RecordPayoutModal,
  PayoutReportModal,
  DeletePayoutModal,
} from "@/components/IKIMINA/payouts"

interface Cycle {
  id: string
  cycleNumber: number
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

interface Payout {
  id: string
  amount: number
  paidAt: string
  payoutType: string
  share: Share
  cycle: Cycle
  week?: {
    id: string
    weekNumber: number
  } | null
}

export default function PayoutsClient() {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)

  const [cycles, setCycles] = useState<Cycle[]>([])
  const [shares, setShares] = useState<Share[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [doublePayouts, setDoublePayouts] = useState<any[]>([])
  const [cycleFrequency, setCycleFrequency] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [defaultPayoutAmount, setDefaultPayoutAmount] = useState<number>(0)
  const [currentWeek, setCurrentWeek] = useState<{id: string, weekNumber: number, startDate: string, endDate: string, isCurrent: boolean} | null>(null)
  const [activeCycle, setActiveCycle] = useState<{id: string, cycleNumber: number} | null>(null)
  const [weeks, setWeeks] = useState<Array<{id: string, weekNumber: number, startDate: string, endDate: string, isCurrent: boolean}>>([])

  const [showPayoutModal, setShowPayoutModal] = useState(false)
  const [recordPastPayout, setRecordPastPayout] = useState(false)
  const [editingPayoutId, setEditingPayoutId] = useState<string | null>(null)
  const [selectedShareId, setSelectedShareId] = useState("")
  const [selectedCycleId, setSelectedCycleId] = useState("")
  const [selectedWeekId, setSelectedWeekId] = useState("")
  const [amount, setAmount] = useState<number>(0)
  const [payoutType, setPayoutType] = useState<"REGULAR" | "BONUS" | "EMERGENCY">("REGULAR")

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false)

  // Delete confirmation modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [payoutToDelete, setPayoutToDelete] = useState<{id: string, share: Share, amount: number} | null>(null)
  const [deleteReason, setDeleteReason] = useState("")

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 21

  useEffect(() => {
    fetchData()
    fetchIKIMINASettings()
    fetchActiveCycle()
  }, [])

  useEffect(() => {
    if (selectedCycleId && editingPayoutId) {
      fetchWeeksForCycle(selectedCycleId, true)
    }
  }, [selectedCycleId, editingPayoutId])

  const fetchIKIMINASettings = async () => {
    if (!session?.user?.ikiminaId) return
    try {
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        setCycleFrequency(data.cycleFrequency || "WEEKLY")
      }
      
      // Fetch active payout amount
      const payoutAmountsResponse = await fetch(`/api/payout-amounts?ikiminaId=${session.user.ikiminaId}`)
      if (payoutAmountsResponse.ok) {
        const payoutAmounts = await payoutAmountsResponse.json()
        const activeAmount = payoutAmounts.find((p: any) => p.isActive)
        setDefaultPayoutAmount(activeAmount?.amount || 0)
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
            setCurrentWeek({ ...current, isCurrent: true })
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

  const generatePayoutReport = () => {
    // Calculate statistics
    const totalPayouts = payouts.length
    const totalAmount = payouts.reduce((sum, p) => sum + p.amount, 0)
    
    const regularPayouts = payouts.filter(p => p.payoutType === 'REGULAR')
    const regularAmount = regularPayouts.reduce((sum, p) => sum + p.amount, 0)

    // Double payout stats from payouts table (payoutType = 'DOUBLE_PURCHASE')
    const doublePayoutsFromTable = payouts.filter(p => p.payoutType === 'DOUBLE_PURCHASE')
    const totalDoublePayouts = doublePayoutsFromTable.length
    const totalDoubleAmount = doublePayoutsFromTable.reduce((sum, p) => sum + p.amount, 0)

    // Group by member
    const memberStats = new Map<string, {
      member: { id: string, fullName: string, phone: string },
      totalPayouts: number,
      regularCount: number,
      doublePayoutCount: number,
      totalAmount: number,
      regularAmount: number,
      doublePayoutAmount: number,
      shares: number[]
    }>()

    payouts.forEach(payout => {
      const member = payout.share.member
      if (!member) return

      const memberId = member.id
      if (!memberStats.has(memberId)) {
        memberStats.set(memberId, {
          member,
          totalPayouts: 0,
          regularCount: 0,
          doublePayoutCount: 0,
          totalAmount: 0,
          regularAmount: 0,
          doublePayoutAmount: 0,
          shares: []
        })
      }

      const stats = memberStats.get(memberId)!
      stats.totalPayouts++
      stats.totalAmount += payout.amount
      if (!stats.shares.includes(payout.share.shareNumber)) {
        stats.shares.push(payout.share.shareNumber)
      }

      if (payout.payoutType === 'REGULAR') {
        stats.regularCount++
        stats.regularAmount += payout.amount
      } else if (payout.payoutType === 'DOUBLE_PURCHASE') {
        stats.doublePayoutCount++
        stats.doublePayoutAmount += payout.amount
      }
    })

    // Group by cycle
    const cycleStats = new Map<number, {
      cycleNumber: number,
      totalPayouts: number,
      totalAmount: number
    }>()

    payouts.forEach(payout => {
      const cycleNumber = payout.cycle.cycleNumber
      if (!cycleStats.has(cycleNumber)) {
        cycleStats.set(cycleNumber, {
          cycleNumber,
          totalPayouts: 0,
          totalAmount: 0
        })
      }

      const stats = cycleStats.get(cycleNumber)!
      stats.totalPayouts++
      stats.totalAmount += payout.amount
    })

    return {
      summary: {
        totalPayouts,
        totalAmount,
        regularCount: regularPayouts.length,
        regularAmount,
        doublePayoutCount: totalDoublePayouts,
        doublePayoutAmount: totalDoubleAmount
      },
      memberStats: Array.from(memberStats.values()).sort((a, b) => 
        a.member.fullName.localeCompare(b.member.fullName)
      ),
      cycleStats: Array.from(cycleStats.values()).sort((a, b) => b.cycleNumber - a.cycleNumber)
    }
  }

  const exportPayoutReportToCSV = () => {
    const report = generatePayoutReport()
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    
    let csv = `PAYOUT REPORT (${todayDate.toUpperCase()})\n\n`
    
    // Member Breakdown
    csv += 'Member Name,Total Payouts,Regular,Double Payouts,Total Amount (RWF),Regular Amount (RWF),Double Amount (RWF),Shares\n'
    report.memberStats.forEach(stat => {
      csv += `"${stat.member.fullName}",${stat.totalPayouts},${stat.regularCount},${stat.doublePayoutCount},${stat.totalAmount},${stat.regularAmount},${stat.doublePayoutAmount},${stat.shares.length}\n`
    })
    
    // Create and download CSV file
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `payout_report_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    showSuccess('Payout report exported successfully')
  }

  const handlePrintPayoutReport = () => {
    const report = generatePayoutReport()
    const todayDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payout Report</title>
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
            font-size: 12px;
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
          <h1>PAYOUT REPORT</h1>
          <p><strong>Cycle ${activeCycle?.cycleNumber || 'N/A'}</strong></p>
          <p>Generated on ${todayDate}</p>
        </div>

        <div class="section">
          <div class="section-title">Summary Statistics</div>
          <div class="summary-cards">
            <div class="summary-card">
              <div class="summary-card-title">Total Payouts</div>
              <div class="summary-card-value">${report.summary.totalPayouts}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Regular</div>
              <div class="summary-card-value">${report.summary.regularCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-card-title">Double Payouts</div>
              <div class="summary-card-value">${report.summary.doublePayoutCount}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Financial Summary</div>
          <div class="financial-summary">
            <div class="financial-item">
              <div class="financial-label">Total Amount</div>
              <div class="financial-value">${report.summary.totalAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Regular</div>
              <div class="financial-value">${report.summary.regularAmount.toLocaleString()} RWF</div>
            </div>
            <div class="financial-item">
              <div class="financial-label">Double</div>
              <div class="financial-value">${report.summary.doublePayoutAmount.toLocaleString()} RWF</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Member Breakdown</div>
          <table>
            <thead>
              <tr>
                <th>Member Name</th>
                <th class="text-right">Total</th>
                <th class="text-right">Regular</th>
                <th class="text-right">Double</th>
                <th class="text-right">Total Amount</th>
                <th class="text-right">Regular Amount</th>
                <th class="text-right">Double Amount</th>
                <th class="text-right">Shares</th>
              </tr>
            </thead>
            <tbody>
              ${report.memberStats.map(stat => `
                <tr>
                  <td>${stat.member.fullName}</td>
                  <td class="text-right">${stat.totalPayouts}</td>
                  <td class="text-right">${stat.regularCount}</td>
                  <td class="text-right">${stat.doublePayoutCount}</td>
                  <td class="text-right">${stat.totalAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.regularAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.doublePayoutAmount.toLocaleString()}</td>
                  <td class="text-right">${stat.shares.length}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>Payout Report | Generated automatically from Ikimina PACE</p>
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

  const fetchData = async () => {
    try {
      setLoading(true)
      const [cyclesRes, sharesRes, payoutsRes, doublePayoutsRes] = await Promise.all([
        fetch("/api/cycles"),
        fetch(`/api/shares?ikiminaId=${session?.user?.ikiminaId}`),
        fetch("/api/payouts"),
        fetch(`/api/double-purchases?ikiminaId=${session?.user?.ikiminaId}`),
      ])

      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json()
        setCycles(cyclesData.cycles || [])
      }
      
      if (sharesRes.ok) setShares(await sharesRes.json())
      if (payoutsRes.ok) setPayouts(await payoutsRes.json())
      if (doublePayoutsRes.ok) {
        const allDoubles = await doublePayoutsRes.json()
        // Filter only paid out double purchases
        const paidDoubles = allDoubles.filter((d: any) => d.status === 'PAID_OUT')
        setDoublePayouts(paidDoubles)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
      showError("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleRecordPayout = async () => {
    try {
      setLoading(true)

      if (editingPayoutId) {
        const response = await fetch(`/api/payouts/${editingPayoutId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount, payoutType }),
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || "Failed to update payout")
        }
        showSuccess("Payout updated successfully")
      } else {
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
        showSuccess("Payout recorded successfully")
      }

      setShowPayoutModal(false)
      resetPayoutForm()
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleEditPayout = async (payout: Payout) => {
    setEditingPayoutId(payout.id)
    setSelectedShareId(payout.share.id)
    setSelectedCycleId(payout.cycle.id)
    setAmount(payout.amount)
    setPayoutType(payout.payoutType as "REGULAR" | "BONUS" | "EMERGENCY")
    
    try {
      const response = await fetch(`/api/weeks?cycleId=${payout.cycle.id}`)
      if (response.ok) {
        const data = await response.json()
        const cycleWeeks = data.weeks || []
        setWeeks(cycleWeeks)
        
        const paidDate = new Date(payout.paidAt)
        const payoutWeek = cycleWeeks.find((w: any) => {
          const weekStart = new Date(w.startDate)
          const weekEnd = new Date(w.endDate)
          return paidDate >= weekStart && paidDate <= weekEnd
        })
        
        if (payoutWeek) {
          setTimeout(() => setSelectedWeekId(payoutWeek.id), 50)
        }
      }
    } catch (error) {
      console.error('Error fetching week for payout:', error)
    }
    
    setShowPayoutModal(true)
  }

  const handleDeletePayout = async (payout: {id: string, share: Share, amount: number}) => {
    setPayoutToDelete(payout)
    setShowDeleteModal(true)
  }

  const confirmDeletePayout = async () => {
    if (!payoutToDelete || !deleteReason.trim()) return

    try {
      setLoading(true)

      const response = await fetch(`/api/payouts/${payoutToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: deleteReason.trim(),
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete payout")
      }

      showSuccess("Payout deleted successfully")
      setShowDeleteModal(false)
      setPayoutToDelete(null)
      setDeleteReason("")
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resetPayoutForm = () => {
    setSelectedShareId("")
    if (!recordPastPayout && activeCycle) {
      setSelectedCycleId(activeCycle.id)
    } else {
      setSelectedCycleId("")
    }
    setAmount(defaultPayoutAmount)
    setPayoutType("REGULAR")
    setRecordPastPayout(false)
    setEditingPayoutId(null)
  }

  const openPayoutModal = () => {
    // Reset form to initial state
    setSelectedShareId("")
    setAmount(defaultPayoutAmount)
    setPayoutType("REGULAR")
    setRecordPastPayout(false)
    
    // Set active cycle
    if (activeCycle) {
      setSelectedCycleId(activeCycle.id)
    }
    
    // Set current week
    if (currentWeek) {
      setSelectedWeekId(currentWeek.id)
    }
    
    setShowPayoutModal(true)
  }

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Modern Hero Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Payouts Management</h1>
                <p className="text-gray-100 text-lg">Track and manage member payouts with detailed scheduling</p>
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
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex-1">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent mb-2">Payout Schedule</h2>
            {activeCycle && (
              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl font-semibold text-sm shadow-lg">
                  Cycle {activeCycle.cycleNumber}
                </span>
              </div>
            )}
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
              onClick={openPayoutModal}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Record Payout
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 p-6">
          <div className="mb-6">
            <h3 className="text-xl font-bold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent mb-3">
              Payout Schedule - {cycleFrequency === "WEEKLY" ? "Weekly" : "Monthly"} Distribution
            </h3>
            <div className="bg-gray-50 border-l-4 border-gray-500 rounded-r-lg p-4">
              <p className="text-sm text-gray-700 leading-relaxed">
                Shares are distributed across {cycleFrequency === "WEEKLY" ? "weeks" : "months"}. 
                All remaining shares after {cycleFrequency === "WEEKLY" ? "week 49" : "month 10"} are scheduled for {cycleFrequency === "WEEKLY" ? "week 50" : "month 11"}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(() => {
              const sortedShares = [...shares].sort((a, b) => a.shareNumber - b.shareNumber)
              const normalMaxPeriod = cycleFrequency === "WEEKLY" ? 49 : 10
              const overflowPeriod = cycleFrequency === "WEEKLY" ? 50 : 11
              
              const periodMap: Record<number, typeof sortedShares> = {}
              
              sortedShares.forEach((share, index) => {
                let period = (index % normalMaxPeriod) + 1
                if (period > normalMaxPeriod || index >= normalMaxPeriod) {
                  period = overflowPeriod
                }
                if (!periodMap[period]) periodMap[period] = []
                periodMap[period].push(share)
              })
              
              const periodsWithShares = Object.keys(periodMap).map(Number).sort((a, b) => a - b)
              
              // Calculate which page should contain the current week
              let currentWeekPeriodIndex = -1
              if (currentWeek && cycleFrequency === "WEEKLY") {
                currentWeekPeriodIndex = periodsWithShares.findIndex(p => p === currentWeek.weekNumber)
              }
              
              // Set current page to show the current week if not already set and currentWeekPeriodIndex found
              if (currentWeekPeriodIndex !== -1 && currentPage === 1) {
                const calculatedPage = Math.floor(currentWeekPeriodIndex / itemsPerPage) + 1
                if (calculatedPage !== currentPage) {
                  setTimeout(() => setCurrentPage(calculatedPage), 0)
                }
              }
              
              // Pagination
              const totalPages = Math.ceil(periodsWithShares.length / itemsPerPage)
              const startIndex = (currentPage - 1) * itemsPerPage
              const endIndex = startIndex + itemsPerPage
              const paginatedPeriods = periodsWithShares.slice(startIndex, endIndex)
              
              return paginatedPeriods.map((period) => {
                const periodShares = periodMap[period]
                const hasPayout = periodShares.some(share => payouts.some(p => p.share.id === share.id))
                const hasDoublePurchasePayout = periodShares.some(share => 
                  payouts.some(p => p.share.id === share.id && p.payoutType === 'DOUBLE_PURCHASE')
                )
                const isCurrentPeriod = currentWeek && cycleFrequency === "WEEKLY" && period === currentWeek.weekNumber
                
                return (
                  <div 
                    key={period} 
                    className={`rounded-lg p-4 ${
                      isCurrentPeriod 
                        ? 'bg-gradient-to-br from-blue-100 to-blue-50 border-4 border-blue-500 shadow-lg ring-4 ring-blue-300/50' 
                        : hasDoublePurchasePayout
                          ? 'bg-indigo-50 border-2 border-indigo-400 shadow-sm'
                          : hasPayout 
                            ? 'bg-green-50 border-2 border-green-400 shadow-sm' 
                            : 'bg-gray-50 border border-gray-200'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-2">
                        <h4 className={`font-semibold ${isCurrentPeriod ? 'text-blue-900 text-lg' : hasDoublePurchasePayout ? 'text-indigo-900' : hasPayout ? 'text-green-900' : 'text-gray-900'}`}>
                          {cycleFrequency === "WEEKLY" ? `Week ${period}` : `Month ${period}`}
                        </h4>
                        {isCurrentPeriod && (
                          <span className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full font-bold animate-pulse">
                            ⬤ CURRENT
                          </span>
                        )}
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        isCurrentPeriod
                          ? 'bg-blue-600 text-white'
                          : hasDoublePurchasePayout
                            ? 'bg-indigo-600 text-white'
                            : hasPayout 
                            ? 'bg-green-200 text-green-800' 
                            : 'bg-gray-200 text-gray-700'
                      }`}>
                        {periodShares.length} share{periodShares.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      {periodShares.map((share) => {
                        const sharePayout = payouts.find(p => p.share.id === share.id)
                        
                        return (
                          <div 
                            key={share.id} 
                            className={`flex items-center justify-between p-3 rounded-lg ${
                              isCurrentPeriod && !sharePayout
                                ? 'bg-yellow-200 border-3 border-yellow-500 shadow-md'
                                : isCurrentPeriod && sharePayout
                                  ? sharePayout.payoutType === 'DOUBLE_PURCHASE'
                                    ? 'bg-indigo-50 border-3 border-indigo-500 shadow-sm'
                                    : 'bg-green-50 border-3 border-green-500 shadow-sm'
                                  : sharePayout 
                                    ? sharePayout.payoutType === 'DOUBLE_PURCHASE'
                                      ? 'bg-indigo-50 border-2 border-indigo-400'
                                      : 'bg-green-50 border-2 border-green-400'
                                    : 'bg-white border border-gray-200'
                            }`}
                          >
                            <div className="flex-1">
                              <p className={`text-sm font-bold ${isCurrentPeriod ? 'text-blue-900 text-base' : 'text-gray-900'}`}>
                                Share #{share.shareNumber}
                              </p>
                              <p className={`text-xs font-medium ${isCurrentPeriod ? 'text-blue-800' : 'text-gray-600'}`}>
                                {share.member?.fullName || "Unassigned"}
                              </p>
                            </div>
                            
                            {sharePayout ? (
                              <div className="flex items-center gap-2">
                                <div className="text-right">
                                  <p className={`text-sm font-bold ${isCurrentPeriod ? 'text-blue-700' : sharePayout.payoutType === 'DOUBLE_PURCHASE' ? 'text-indigo-700' : 'text-green-700'}`}>
                                    {sharePayout.amount.toLocaleString()} RWF
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {new Date(sharePayout.paidAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </p>
                                  {sharePayout.payoutType === 'DOUBLE_PURCHASE' && (
                                    <span className="inline-block text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-medium mt-1">
                                      Double
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-col gap-1">
                                  <button
                                    onClick={() => handleEditPayout(sharePayout)}
                                    className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                    title="Edit payout"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => handleDeletePayout({id: sharePayout.id, share, amount: sharePayout.amount})}
                                    className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                    title="Delete payout"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                                isCurrentPeriod ? 'bg-red-500 text-white' : 'text-gray-400'
                              }`}>
                                {isCurrentPeriod ? '⚠ DUE NOW' : 'Pending'}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })
            })()}
          </div>
          
          {/* Pagination Controls */}
          {shares.length > 0 && (() => {
            const sortedShares = [...shares].sort((a, b) => a.shareNumber - b.shareNumber)
            const normalMaxPeriod = cycleFrequency === "WEEKLY" ? 49 : 10
            const overflowPeriod = cycleFrequency === "WEEKLY" ? 50 : 11
            
            const periodMap: Record<number, typeof sortedShares> = {}
            
            sortedShares.forEach((share, index) => {
              let period = (index % normalMaxPeriod) + 1
              if (period > normalMaxPeriod || index >= normalMaxPeriod) {
                period = overflowPeriod
              }
              if (!periodMap[period]) periodMap[period] = []
              periodMap[period].push(share)
            })
            
            const periodsWithShares = Object.keys(periodMap).map(Number).sort((a, b) => a - b)
            const totalRecords = periodsWithShares.length
            const totalPages = Math.ceil(totalRecords / itemsPerPage)
            
            if (totalPages <= 1) return null
            
            return (
              <div className="mt-6 px-0 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50 rounded-b-lg">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between px-4">
                  <div>
                    <p className="text-sm text-gray-700">
                      Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                      <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalRecords)}</span> of{' '}
                      <span className="font-medium">{totalRecords}</span> periods
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="sr-only">Previous</span>
                        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      {totalPages <= 7 ? (
                        [...Array(totalPages)].map((_, idx) => (
                          <button
                            key={idx + 1}
                            onClick={() => setCurrentPage(idx + 1)}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              currentPage === idx + 1
                                ? 'z-10 bg-[#0B2C4D] border-[#0B2C4D] text-white'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))
                      ) : (
                        <>
                          {currentPage > 3 && (
                            <>
                              <button
                                onClick={() => setCurrentPage(1)}
                                className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                              >
                                1
                              </button>
                              {currentPage > 4 && (
                                <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                                  ...
                                </span>
                              )}
                            </>
                          )}
                          {[...Array(totalPages)].map((_, idx) => {
                            const pageNum = idx + 1
                            if (
                              pageNum === currentPage ||
                              pageNum === currentPage - 1 ||
                              pageNum === currentPage + 1 ||
                              (currentPage <= 2 && pageNum <= 3) ||
                              (currentPage >= totalPages - 1 && pageNum >= totalPages - 2)
                            ) {
                              return (
                                <button
                                  key={pageNum}
                                  onClick={() => setCurrentPage(pageNum)}
                                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                    currentPage === pageNum
                                      ? 'z-10 bg-[#0B2C4D] border-[#0B2C4D] text-white'
                                      : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                  }`}
                                >
                                  {pageNum}
                                </button>
                              )
                            }
                            return null
                          })}
                          {currentPage < totalPages - 2 && (
                            <>
                              {currentPage < totalPages - 3 && (
                                <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                                  ...
                                </span>
                              )}
                              <button
                                onClick={() => setCurrentPage(totalPages)}
                                className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                              >
                                {totalPages}
                              </button>
                            </>
                          )}
                        </>
                      )}
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="sr-only">Next</span>
                        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )
          })()}
          
          {shares.length === 0 && (
            <p className="text-center text-gray-500 py-8">No shares available for payout schedule</p>
          )}
        </div>

        <RecordPayoutModal
          showModal={showPayoutModal}
          onClose={() => {
            setShowPayoutModal(false)
            resetPayoutForm()
          }}
          recordPastPayout={recordPastPayout}
          onRecordPastPayoutChange={setRecordPastPayout}
          editingPayoutId={editingPayoutId}
          selectedShareId={selectedShareId}
          onShareIdChange={setSelectedShareId}
          selectedCycleId={selectedCycleId}
          onCycleIdChange={setSelectedCycleId}
          selectedWeekId={selectedWeekId}
          onWeekIdChange={setSelectedWeekId}
          amount={amount}
          onAmountChange={setAmount}
          payoutType={payoutType}
          onPayoutTypeChange={setPayoutType}
          cycles={cycles}
          shares={shares}
          weeks={weeks}
          currentWeek={currentWeek}
          activeCycle={activeCycle}
          cycleFrequency={cycleFrequency}
          payouts={payouts}
          loading={loading}
          onSubmit={handleRecordPayout}
        />

        <PayoutReportModal
          showModal={showReportModal}
          onClose={() => setShowReportModal(false)}
          report={generatePayoutReport()}
          activeCycle={activeCycle}
          onPrintReport={handlePrintPayoutReport}
          onExportCSV={() => {
            exportPayoutReportToCSV()
            setShowReportModal(false)
          }}
        />

        <DeletePayoutModal
          showModal={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false)
            setPayoutToDelete(null)
            setDeleteReason("")
          }}
          payoutToDelete={payoutToDelete}
          deleteReason={deleteReason}
          onDeleteReasonChange={setDeleteReason}
          loading={loading}
          onConfirmDelete={confirmDeletePayout}
        />
      </div>
    </DashboardLayout>
  )
}
