"use client"

interface Cycle {
  id: string
  cycleNumber: number
}

interface Member {
  id: string
  fullName: string
  phone: string
}

interface Season {
  id: string
  name: string
}

interface Share {
  id: string
  shareNumber: number
  member: Member | null
  season: Season | null
}

interface Week {
  id: string
  weekNumber: number
  startDate: string
  endDate: string
  isCurrent: boolean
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

interface RecordPayoutModalProps {
  showModal: boolean
  onClose: () => void
  recordPastPayout: boolean
  onRecordPastPayoutChange: (value: boolean) => void
  editingPayoutId: string | null
  selectedShareId: string
  onShareIdChange: (value: string) => void
  selectedCycleId: string
  onCycleIdChange: (value: string) => void
  selectedWeekId: string
  onWeekIdChange: (value: string) => void
  amount: number
  onAmountChange: (value: number) => void
  payoutType: "REGULAR" | "BONUS" | "EMERGENCY"
  onPayoutTypeChange: (value: "REGULAR" | "BONUS" | "EMERGENCY") => void
  cycles: Cycle[]
  shares: Share[]
  weeks: Week[]
  currentWeek: Week | null
  activeCycle: { id: string; cycleNumber: number } | null
  cycleFrequency: "WEEKLY" | "MONTHLY"
  payouts: Payout[]
  loading: boolean
  onSubmit: () => void
}

export default function RecordPayoutModal({
  showModal,
  onClose,
  recordPastPayout,
  onRecordPastPayoutChange,
  editingPayoutId,
  selectedShareId,
  onShareIdChange,
  selectedCycleId,
  onCycleIdChange,
  selectedWeekId,
  onWeekIdChange,
  amount,
  onAmountChange,
  cycles,
  shares,
  weeks,
  currentWeek,
  activeCycle,
  cycleFrequency,
  payouts,
  loading,
  onSubmit,
}: RecordPayoutModalProps) {
  if (!showModal) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-semibold text-gray-900">{editingPayoutId ? "Edit Payout" : "Record Payout"}</h3>
        <hr className="my-4"/>
        
        {!editingPayoutId && (
          <div className="mb-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="recordPastPayout"
                checked={recordPastPayout}
                onChange={(e) => onRecordPastPayoutChange(e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded"
              />
              <label htmlFor="recordPastPayout" className="text-sm font-medium text-gray-700 cursor-pointer">
                Record Past Payout
              </label>
            </div>
            {recordPastPayout && (
              <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">
                Historical Mode
              </span>
            )}
          </div>
        )}

        <div className="space-y-4">
          {editingPayoutId && (
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500 rounded-full p-2">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-medium text-purple-600 uppercase">Editing Payout</p>
                  <p className="text-lg font-bold text-purple-900">
                    Cycle {cycles.find(c => c.id === selectedCycleId)?.cycleNumber} - {cycleFrequency === "WEEKLY" ? "Week" : "Month"} {weeks.find(w => w.id === selectedWeekId)?.weekNumber || "N/A"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeCycle && !recordPastPayout && !editingPayoutId && (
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

          {currentWeek && !recordPastPayout && !editingPayoutId && (
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500 rounded-full p-2">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-blue-600 uppercase">Current {cycleFrequency === "WEEKLY" ? "Week" : "Month"}</p>
                  <p className="text-lg font-bold text-blue-900">{cycleFrequency === "WEEKLY" ? `Week ${currentWeek.weekNumber}` : `Month ${currentWeek.weekNumber}`}</p>
                  <p className="text-xs text-blue-700 mt-1">
                    {new Date(currentWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentWeek.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {recordPastPayout && !editingPayoutId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Cycle</label>
              <select
                value={selectedCycleId}
                onChange={(e) => onCycleIdChange(e.target.value)}
                className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
              >
                <option value="">Select Cycle</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>Cycle {cycle.cycleNumber}</option>
                ))}
              </select>
            </div>
          )}

          {recordPastPayout && !editingPayoutId && weeks.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {cycleFrequency === "WEEKLY" ? "Week" : "Month"}
              </label>
              <select
                value={selectedWeekId}
                onChange={(e) => onWeekIdChange(e.target.value)}
                className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select {cycleFrequency === "WEEKLY" ? "Week" : "Month"}</option>
                {weeks.map((week) => (
                  <option key={week.id} value={week.id}>
                    {cycleFrequency === "WEEKLY" ? "Week" : "Month"} {week.weekNumber} - {new Date(week.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to {new Date(week.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Share {editingPayoutId ? (
                `(Cycle ${cycles.find(c => c.id === selectedCycleId)?.cycleNumber} - ${cycleFrequency === "WEEKLY" ? "Week" : "Month"} ${weeks.find(w => w.id === selectedWeekId)?.weekNumber})`
              ) : (
                !recordPastPayout && currentWeek && `(${cycleFrequency === "WEEKLY" ? "Week" : "Month"} ${currentWeek.weekNumber} Payouts)`
              )}
            </label>
            {editingPayoutId ? (
              <div className="w-full px-4 py-2 bg-gray-100 text-gray-700 border border-gray-300 rounded-lg">
                #{shares.find(s => s.id === selectedShareId)?.shareNumber} - {shares.find(s => s.id === selectedShareId)?.member?.fullName}
              </div>
            ) : (
              <select
                value={selectedShareId}
                onChange={(e) => onShareIdChange(e.target.value)}
                className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
              >
                <option value="">Select Share</option>
                {(() => {
                  const sortedShares = [...shares].filter(s => s.member).sort((a, b) => a.shareNumber - b.shareNumber)
                  const normalMaxPeriod = cycleFrequency === "WEEKLY" ? 49 : 10
                  const overflowPeriod = cycleFrequency === "WEEKLY" ? 50 : 11
                  
                  if (recordPastPayout) {
                    const selectedPeriod = weeks.find(w => w.id === selectedWeekId)?.weekNumber
                    
                    if (!selectedPeriod) {
                      return <option value="" disabled>Please select a {cycleFrequency === "WEEKLY" ? "week" : "month"} first</option>
                    }
                    
                    return sortedShares
                      .filter((share, index) => {
                        let period = (index % normalMaxPeriod) + 1
                        if (period > normalMaxPeriod || index >= normalMaxPeriod) {
                          period = overflowPeriod
                        }
                        return period === selectedPeriod
                      })
                      .map((share) => {
                        const alreadyPaid = payouts.some(p => 
                          p.share.id === share.id && 
                          p.cycle.id === selectedCycleId &&
                          p.week?.id === selectedWeekId
                        )
                        return (
                          <option key={share.id} value={share.id} disabled={alreadyPaid}>
                            #{share.shareNumber} - {share.member?.fullName} {alreadyPaid ? '(Already Paid)' : ''}
                          </option>
                        )
                      })
                  } else {
                    const currentPeriod = currentWeek?.weekNumber || 1
                    
                    return sortedShares
                      .filter((share, index) => {
                        let period = (index % normalMaxPeriod) + 1
                        if (period > normalMaxPeriod || index >= normalMaxPeriod) {
                          period = overflowPeriod
                        }
                        return period === currentPeriod
                      })
                      .map((share) => {
                        const alreadyPaid = payouts.some(p => p.share.id === share.id && p.cycle.id === activeCycle?.id)
                        return (
                          <option key={share.id} value={share.id} disabled={alreadyPaid}>
                            #{share.shareNumber} - {share.member?.fullName} {alreadyPaid ? '(Already Paid)' : ''}
                          </option>
                        )
                      })
                  }
                })()}
              </select>
            )}
            {!recordPastPayout && currentWeek && (
              <p className="mt-2 text-xs text-gray-600">
                Only showing shares scheduled for {cycleFrequency === "WEEKLY" ? "week" : "month"} {currentWeek.weekNumber}
              </p>
            )}
            {recordPastPayout && selectedWeekId && (
              <p className="mt-2 text-xs text-orange-600">
                Showing shares scheduled for {cycleFrequency === "WEEKLY" ? "week" : "month"} {weeks.find(w => w.id === selectedWeekId)?.weekNumber}
              </p>
            )}
            {recordPastPayout && !selectedWeekId && (
              <p className="mt-2 text-xs text-red-600">
                Please select a {cycleFrequency === "WEEKLY" ? "week" : "month"} to see available shares
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Amount (RWF)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => onAmountChange(Number(e.target.value))}
              className="w-full px-4 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg"
              placeholder="Enter amount"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white border border-gray-300 rounded-lg hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={!selectedShareId || !selectedCycleId || !amount || loading}
            className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#0A2540] disabled:opacity-50"
          >
            {loading ? (editingPayoutId ? "Updating..." : "Recording...") : (editingPayoutId ? "Update" : "Record")}
          </button>
        </div>
      </div>
    </div>
  )
}
