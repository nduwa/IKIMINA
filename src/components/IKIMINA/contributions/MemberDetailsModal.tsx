"use client"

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
}

interface Contribution {
  id: string
  amount: number
  paidAt: string
  isLate: boolean
  arrears: number
  share: {
    member?: { id: string } | null
    shareNumber: number
  }
  week?: {
    weekNumber: number
  } | null
}

interface MemberDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  member: Member | null
  activeCycle: { id: string; cycleNumber: number } | null
  currentWeek: { id: string; weekNumber: number } | null
  contributions: Contribution[]
  payouts: any[]
  contributionAmountPerShare: number
  lateFeeBeforePayout: number
  lateFeeAfterPayout: number
  onShowSharesList: () => void
  onDeleteContribution: (ids: string[]) => void
  loading: boolean
}

export default function MemberDetailsModal({
  isOpen,
  onClose,
  member,
  activeCycle,
  currentWeek,
  contributions,
  payouts,
  contributionAmountPerShare,
  lateFeeBeforePayout,
  lateFeeAfterPayout,
  onShowSharesList,
  onDeleteContribution,
  loading,
}: MemberDetailsModalProps) {
  if (!isOpen || !member) return null

  const memberContribs = contributions.filter(c => c.share.member?.id === member.id)
  const contributedWeeks = new Set(memberContribs.map(c => c.week?.weekNumber).filter(w => w))

  // Calculate arrears
  const calculateArrears = () => {
    let arrearsAmount = 0
    if (currentWeek && activeCycle) {
      // Calculate arrears from missing past weeks
      let missingWeeks = 0
      for (let i = 1; i < currentWeek.weekNumber; i++) {
        if (!contributedWeeks.has(i)) missingWeeks++
      }
      arrearsAmount = missingWeeks * contributionAmountPerShare * member.shareCount
      
      // Add remaining balance from partial payment in current week
      const currentWeekContribs = memberContribs.filter(c => c.week?.weekNumber === currentWeek.weekNumber)
      const currentWeekTotal = currentWeekContribs.reduce((sum, c) => sum + c.amount, 0)
      const expectedForCurrentWeek = contributionAmountPerShare * member.shareCount
      if (currentWeekTotal > 0 && currentWeekTotal < expectedForCurrentWeek) {
        arrearsAmount += (expectedForCurrentWeek - currentWeekTotal)
      }
      
      // Add shortfall from partial payments in past weeks
      memberContribs.forEach(c => {
        if (c.arrears > 0 && c.week && c.week.weekNumber < currentWeek.weekNumber) {
          const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
          arrearsAmount += shortfall
        }
      })
    }
    return arrearsAmount
  }

  // Calculate penalties
  const calculatePenalties = () => {
    let totalPenalty = 0
    if (currentWeek && activeCycle) {
      const hasPayout = payouts.some((p: any) => 
        member.shares.some((s: any) => s.shareNumber === p.share?.shareNumber) && 
        p.cycle?.id === activeCycle?.id
      )
      const lateFee = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
      
      for (let i = 1; i < currentWeek.weekNumber; i++) {
        if (!contributedWeeks.has(i)) {
          const weeksLate = currentWeek.weekNumber - i
          totalPenalty += weeksLate * lateFee * member.shareCount
        }
      }
    }
    return totalPenalty
  }

  // Calculate paid penalties
  const calculatePaidPenalties = () => {
    let totalPaidPenalties = 0
    memberContribs.forEach(c => {
      if (c.isLate && c.arrears > 0) {
        const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
        const lateFee = c.arrears - shortfall
        if (lateFee > 0) {
          totalPaidPenalties += lateFee
        }
      }
    })
    return totalPaidPenalties
  }

  // Get weeks with penalties
  const getWeeksWithPenalties = () => {
    const lateWeeks = new Set<number>()
    memberContribs.forEach(c => {
      if (c.isLate && c.arrears > 0 && c.week?.weekNumber) {
        const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
        const lateFee = c.arrears - shortfall
        if (lateFee > 0) {
          lateWeeks.add(c.week.weekNumber)
        }
      }
    })
    return lateWeeks.size
  }

  // Group contributions by week
  const getWeeklyBreakdown = () => {
    const weeklyContribs: Record<number, any> = {}
    memberContribs.forEach(c => {
      const weekNum = c.week?.weekNumber || 0
      if (!weeklyContribs[weekNum]) {
        weeklyContribs[weekNum] = {
          week: c.week,
          paidAt: c.paidAt,
          contributions: [],
          totalAmount: 0,
          shareNumbers: new Set()
        }
      }
      weeklyContribs[weekNum].contributions.push(c)
      weeklyContribs[weekNum].totalAmount += c.amount
      weeklyContribs[weekNum].shareNumbers.add(c.share.shareNumber)
    })

    const allWeeks: any[] = []
    if (currentWeek) {
      for (let i = 1; i <= currentWeek.weekNumber; i++) {
        if (weeklyContribs[i]) {
          allWeeks.push({
            weekNumber: i,
            ...weeklyContribs[i],
            status: 'paid'
          })
        } else {
          allWeeks.push({
            weekNumber: i,
            week: null,
            paidAt: null,
            contributions: [],
            totalAmount: 0,
            shareNumbers: new Set(),
            status: i === currentWeek.weekNumber ? 'current' : 'missing'
          })
        }
      }
    }
    return allWeeks
  }

  const paidOutSharesCount = member.shares.filter((share: any) => 
    payouts.some((p: any) => 
      p.share?.shareNumber === share.shareNumber && 
      p.cycle?.id === activeCycle?.id
    )
  ).length

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6 rounded-t-2xl z-10">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-2xl font-bold mb-1">Member Contribution Details</h3>
              <p className="text-gray-100 text-sm">Cycle {activeCycle?.cycleNumber || 'N/A'} • {member.fullName}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        
        <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-6">
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-xl border border-gray-200">
              <h4 className="text-sm font-semibold text-gray-800 uppercase mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Personal Information
              </h4>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-gray-600 font-medium mb-1">Full Name</p>
                  <p className="text-lg font-semibold text-gray-900">{member.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-medium mb-1">Phone Number</p>
                  <p className="text-lg font-semibold text-gray-900">{member.phone}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-medium mb-1">Number of Shares</p>
                  <button
                    onClick={onShowSharesList}
                    className="text-lg font-semibold text-gray-900 hover:text-blue-600 hover:underline cursor-pointer transition-colors"
                  >
                    {member.shareCount} 
                    <span className="text-sm text-gray-600">
                      ({paidOutSharesCount} paid out)
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-200">
              <h4 className="text-sm font-semibold text-blue-800 uppercase mb-4 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Overall Summary
              </h4>
              <div className="grid grid-cols-5 gap-4">
                <div className="bg-white rounded-lg p-3 border border-blue-200">
                  <p className="text-xs text-gray-600 font-medium mb-1">Total Contributions</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {memberContribs.length}
                  </p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-blue-200">
                  <p className="text-xs text-gray-600 font-medium mb-1">Total Amount Paid</p>
                  <p className="text-xl font-bold text-green-700">
                    {memberContribs.reduce((sum, c) => sum + c.amount, 0).toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-orange-200">
                  <p className="text-xs text-gray-600 font-medium mb-1">Total Arrears</p>
                  <p className="text-xl font-bold text-orange-700">
                    {calculateArrears().toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-red-200">
                  <p className="text-xs text-gray-600 font-medium mb-1">Total Penalties</p>
                  <p className="text-xl font-bold text-red-700">
                    {calculatePenalties().toLocaleString()} RWF
                  </p>
                </div>
                <div className="bg-white rounded-lg p-3 border border-green-200">
                  <p className="text-xs text-gray-600 font-medium mb-1">Paid Penalties</p>
                  <p className="text-xl font-bold text-green-700">
                    {calculatePaidPenalties().toLocaleString()} RWF
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    {getWeeksWithPenalties()} week{getWeeksWithPenalties() !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>

            {/* Detailed Breakdown by Week */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-600 to-gray-700">
                <h4 className="text-lg font-bold text-white flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Weekly Contribution Breakdown
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Week</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date Paid</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Amount Paid</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Expected</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {getWeeklyBreakdown().length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                          No contribution records available
                        </td>
                      </tr>
                    ) : (
                      getWeeklyBreakdown().map((weekData) => {
                        const expectedAmount = contributionAmountPerShare * member.shareCount
                        const isPaid = weekData.status === 'paid'

                        return (
                          <tr key={weekData.weekNumber} className={`hover:bg-gray-50 ${!isPaid ? 'bg-red-50' : ''}`}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              Week {weekData.weekNumber}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {isPaid ? new Date(weekData.paidAt).toLocaleDateString() : '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {isPaid ? (
                                <div className="flex items-center gap-2">
                                  <span>{weekData.totalAmount.toLocaleString()} RWF</span>
                                  {weekData.contributions.some((c: any) => c.isLate) && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 border border-orange-300">
                                      ⚠️ Late
                                    </span>
                                  )}
                                </div>
                              ) : '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {expectedAmount.toLocaleString()} RWF
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {isPaid ? (
                                weekData.totalAmount >= expectedAmount ? (
                                  <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                                    Full Payment
                                  </span>
                                ) : (
                                  <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">
                                    Partial ({((weekData.totalAmount / expectedAmount) * 100).toFixed(0)}%)
                                  </span>
                                )
                              ) : weekData.status === 'current' ? (
                                <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                                  Current
                                </span>
                              ) : (
                                <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800">
                                  Missing
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              {isPaid ? (
                                <button
                                  onClick={() => {
                                    onDeleteContribution(weekData.contributions.map((c: any) => c.id))
                                    onClose()
                                  }}
                                  disabled={loading}
                                  className="text-red-600 hover:text-red-800 hover:bg-red-50 p-2 rounded transition-colors disabled:opacity-50"
                                  title="Delete contribution"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 rounded-b-2xl border-t border-gray-200">
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 shadow-md transition-all font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
