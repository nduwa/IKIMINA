"use client"

interface Cycle {
  id: string
  cycleNumber: number
}

interface Member {
  id: string
  fullName: string
  shareCount: number
  shares: Share[]
}

interface Share {
  id: string
  shareNumber: number
}

interface Week {
  id: string
  weekNumber: number
  startDate: string
  endDate: string
  isCurrent: boolean
}

interface Contribution {
  week?: {
    weekNumber: number
  } | null
}

interface AddContributionModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: () => void
  loading: boolean
  activeCycle: { id: string; cycleNumber: number } | null
  currentWeek: { id: string; weekNumber: number; startDate: string; endDate: string } | null
  weeks: Week[]
  members: Member[]
  contributions: Contribution[]
  payouts: any[]
  selectedMemberId: string
  setSelectedMemberId: (id: string) => void
  selectedWeekId: string
  setSelectedWeekId: (id: string) => void
  amount: number
  setAmount: (amount: number) => void
  expectedAmount: number
  isLate: boolean
  setIsLate: (isLate: boolean) => void
  lateFeeBeforePayout: number
  lateFeeAfterPayout: number
  resetForm: () => void
}

export default function AddContributionModal({
  isOpen,
  onClose,
  onSubmit,
  loading,
  activeCycle,
  currentWeek,
  weeks,
  members,
  contributions,
  payouts,
  selectedMemberId,
  setSelectedMemberId,
  selectedWeekId,
  setSelectedWeekId,
  amount,
  setAmount,
  expectedAmount,
  isLate,
  setIsLate,
  lateFeeBeforePayout,
  lateFeeAfterPayout,
  resetForm,
}: AddContributionModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white backdrop-blur-md rounded-lg max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-semibold text-gray-900">Add Contribution</h3>
        <hr className="my-4"/>
        <div className="space-y-4">
          {activeCycle && (
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-500 rounded-full p-2">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-medium text-indigo-600 uppercase">Active Cycle</p>
                  <p className="text-lg font-bold text-indigo-900">Cycle {activeCycle.cycleNumber}</p>
                </div>
              </div>
            </div>
          )}

          {currentWeek && (
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500 rounded-full p-2">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-blue-600 uppercase">Current Week</p>
                  <p className="text-lg font-bold text-blue-900">Week {currentWeek.weekNumber}</p>
                  <p className="text-xs text-blue-700 mt-1">
                    {new Date(currentWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentWeek.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {weeks.length > 0 && selectedMemberId && (() => {
            // Get member's contribution history
            const memberContribs = contributions.filter((c: any) => c.share?.member?.id === selectedMemberId)
            const contributedWeeks = new Set(memberContribs.map(c => c.week?.weekNumber).filter(w => w))
            
            return (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Week for Contribution
                </label>
                <select
                  value={selectedWeekId}
                  onChange={(e) => setSelectedWeekId(e.target.value)}
                  className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a week</option>
                  {weeks.map((week) => {
                    const isMissing = !contributedWeeks.has(week.weekNumber)
                    const statusText = week.isCurrent ? '✓ CURRENT' : isMissing ? '⚠️ MISSING' : '✓ PAID'
                    return (
                      <option key={week.id} value={week.id}>
                        Week {week.weekNumber} [{statusText}] - {new Date(week.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to {new Date(week.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </option>
                    )
                  })}
                </select>
                
                {/* Week Status Summary */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-2">
                    <p className="text-xs text-green-600 font-medium">Current Week</p>
                    <p className="text-lg font-bold text-green-800">
                      {weeks.find(w => w.isCurrent)?.weekNumber || '-'}
                    </p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-2">
                    <p className="text-xs text-red-600 font-medium">Missing Weeks</p>
                    <p className="text-lg font-bold text-red-800">
                      {(() => {
                        const currentWeekNum = weeks.find(w => w.isCurrent)?.weekNumber
                        return weeks.filter(w => 
                          !w.isCurrent && 
                          !contributedWeeks.has(w.weekNumber) &&
                          (!currentWeekNum || w.weekNumber < currentWeekNum)
                        ).length
                      })()}
                    </p>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                    <p className="text-xs text-blue-600 font-medium">Paid Weeks</p>
                    <p className="text-lg font-bold text-blue-800">
                      {contributedWeeks.size}
                    </p>
                  </div>
                </div>

                {selectedWeekId && (() => {
                  const selectedWeek = weeks.find(w => w.id === selectedWeekId)
                  const isMissing = selectedWeek && !contributedWeeks.has(selectedWeek.weekNumber)
                  const member = members.find(m => m.id === selectedMemberId)
                  
                  if (!member || !selectedWeek || !currentWeek) return null
                  
                  // Calculate penalty per share based on each share's payout status
                  let totalPenalty = 0
                  let weeksLate = 0
                  if ((isMissing || !selectedWeek?.isCurrent)) {
                    weeksLate = currentWeek.weekNumber - selectedWeek.weekNumber
                    
                    // Calculate penalty for each share based on its payout status
                    member.shares.forEach(share => {
                      const hasPayout = payouts.some((p: any) => 
                        p.share?.id === share.id && p.cycle?.id === activeCycle?.id
                      )
                      const lateFeeRate = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
                      totalPenalty += weeksLate * lateFeeRate
                    })
                  }
                  
                  return (
                    <div className={`mt-2 p-3 rounded-lg ${
                      selectedWeek?.isCurrent
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-orange-50 border border-orange-200'
                    }`}>
                      <p className={`text-sm ${
                        selectedWeek?.isCurrent
                          ? 'text-green-800'
                          : 'text-orange-800'
                      }`}>
                        <span className="font-semibold">Selected:</span> Week {selectedWeek?.weekNumber}
                        {!selectedWeek?.isCurrent && (
                          <>
                            <span className="block mt-1 text-xs">⚠️ This is a past week ({weeksLate} {weeksLate === 1 ? 'week' : 'weeks'} late)</span>
                            {totalPenalty > 0 && isLate && (
                              <span className="block mt-2 text-sm font-semibold text-red-600">
                                Penalty Fee: {totalPenalty.toLocaleString()} RWF
                                <span className="text-xs font-normal text-red-500 ml-1">
                                  ({weeksLate} weeks × penalty rate × {member?.shareCount} shares)
                                </span>
                              </span>
                            )}
                          </>
                        )}
                      </p>
                    </div>
                  )
                })()}
              </div>
            )
          })()}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Member</label>
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
            >
              <option value="">Select Member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName} ({member.shareCount} {member.shareCount === 1 ? 'share' : 'shares'})
                </option>
              ))}
            </select>
          </div>

          {selectedMemberId && (
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="text-sm text-gray-600">
                <p><span className="font-medium">Member:</span> {members.find(m => m.id === selectedMemberId)?.fullName}</p>
                <p><span className="font-medium">Total Shares:</span> {members.find(m => m.id === selectedMemberId)?.shareCount}</p>
                <p className="text-lg font-semibold text-[#0B2C4D] mt-2">
                  Expected Amount: {expectedAmount.toLocaleString()} RWF
                </p>
                
                {/* Check if member has been paid out in selected cycle */}
                {(() => {
                  const member = members.find(m => m.id === selectedMemberId)
                  if (!member || !activeCycle) return null
                  
                  const hasPaidOutShares = member.shares.some(share => 
                    payouts.some((p: any) => 
                      p.share?.id === share.id && p.cycle?.id === activeCycle.id
                    )
                  )
                  
                  if (hasPaidOutShares) {
                    return (
                      <div className="mt-3 bg-yellow-50 border border-yellow-300 rounded-md p-2">
                        <div className="flex items-start gap-2">
                          <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          <div className="flex-1">
                            <p className="text-xs font-semibold text-yellow-800">Already Paid Out</p>
                            <p className="text-xs text-yellow-700 mt-1">
                              This member has been paid out in the current cycle. Contributions will be automatically marked as late with higher penalty fees.
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  }
                  return null
                })()}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Amount Paid (RWF)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent"
              placeholder="Enter amount paid"
            />
            {amount < expectedAmount && amount > 0 && (
              <p className="mt-1 text-sm text-red-600">
                Arrears: {(expectedAmount - amount).toLocaleString()} RWF
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={isLate}
                onChange={(e) => setIsLate(e.target.checked)}
                className="mr-2 h-4 w-4"
              />
              <label className="text-sm text-gray-700 font-medium">Mark as Late Payment</label>
            </div>
            {isLate && (() => {
              const member = members.find(m => m.id === selectedMemberId)
              const selectedWeek = weeks.find(w => w.id === selectedWeekId)
              if (!member || !selectedWeek || !currentWeek) return null
              
              const weeksLate = currentWeek.weekNumber - selectedWeek.weekNumber
              
              // Calculate penalty for each share based on its payout status
              let totalPenalty = 0
              member.shares.forEach(share => {
                const hasPayout = payouts.some((p: any) => 
                  p.share?.id === share.id && p.cycle?.id === activeCycle?.id
                )
                const lateFeeRate = hasPayout ? lateFeeAfterPayout : lateFeeBeforePayout
                totalPenalty += weeksLate * lateFeeRate
              })
              
              // Calculate contribution rate
              const contributionRate = expectedAmount > 0 ? ((amount / expectedAmount) * 100).toFixed(1) : 0
              
              return (
                <div className="mt-1 ml-6 space-y-1">
                  {totalPenalty > 0 && (
                    <p className="text-xs text-red-600">
                      ⚠️ Penalty of {totalPenalty.toLocaleString()} RWF will be applied ({weeksLate} weeks × penalty rate × {member.shareCount} shares)
                    </p>
                  )}
                  <p className="text-xs text-blue-600">
                    📊 Contribution Rate: {contributionRate}% ({amount.toLocaleString()} / {expectedAmount.toLocaleString()} RWF)
                  </p>
                </div>
              )
            })()}
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={() => {
              onClose()
              resetForm()
            }}
            className="px-4 py-2 border bg-gray-600 text-white border-gray-500 rounded-lg hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={!selectedMemberId || !selectedWeekId || !amount || loading}
            className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50"
          >
            {loading ? "Recording..." : "Record"}
          </button>
        </div>
      </div>
    </div>
  )
}
