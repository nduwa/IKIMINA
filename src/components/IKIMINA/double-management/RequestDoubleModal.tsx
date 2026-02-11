"use client"

import { useState, useEffect } from "react"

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
  isPaidOut: boolean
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

interface RequestDoubleModalProps {
  isOpen: boolean
  onClose: () => void
  members: Member[]
  shares: Share[]
  doubleRequests: DoubleRequest[]
  activeCycle: { id: string; cycleNumber: number } | null
  defaultPayoutAmount: number
  loading: boolean
  onSubmit: (memberId: string, shareIds: string[], cost: number) => Promise<void>
  onCheckMemberStatus: (memberId: string) => Promise<void>
  memberArrears: number
  memberPenalties: number
  checkingMemberStatus: boolean
}

export default function RequestDoubleModal({
  isOpen,
  onClose,
  members,
  shares,
  doubleRequests,
  activeCycle,
  defaultPayoutAmount,
  loading,
  onSubmit,
  onCheckMemberStatus,
  memberArrears,
  memberPenalties,
  checkingMemberStatus
}: RequestDoubleModalProps) {
  const [selectedMemberId, setSelectedMemberId] = useState("")
  const [selectedShareIds, setSelectedShareIds] = useState<string[]>([])
  const [requestCost, setRequestCost] = useState<number>(0)
  const [memberShares, setMemberShares] = useState<Share[]>([])

  useEffect(() => {
    if (isOpen) {
      setRequestCost(defaultPayoutAmount)
    }
  }, [isOpen, defaultPayoutAmount])

  useEffect(() => {
    if (selectedMemberId && activeCycle) {
      onCheckMemberStatus(selectedMemberId)
      
      // Show all shares for the selected member (including paid-out ones)
      const filteredShares = shares.filter((s) => {
        if (!s.member || s.member.id !== selectedMemberId) return false
        return true
      })

      setMemberShares(filteredShares)
      
      // Only keep selected shares that are still available and not paid out
      setSelectedShareIds(prevSelected => 
        prevSelected.filter(id => {
          const share = filteredShares.find(s => s.id === id)
          return share && !share.isPaidOut
        })
      )
    }
  }, [selectedMemberId, activeCycle, shares])

  const handleReset = () => {
    setSelectedMemberId("")
    setSelectedShareIds([])
    setRequestCost(0)
    setMemberShares([])
  }

  const handleClose = () => {
    handleReset()
    onClose()
  }

  const handleSubmit = async () => {
    await onSubmit(selectedMemberId, selectedShareIds, requestCost)
    handleReset()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-auto relative max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-4 rounded-t-2xl border-b border-gray-800 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Request Double Purchase</h2>
          <button
            onClick={handleClose}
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
                  ({memberShares.length} available share{memberShares.length !== 1 ? 's' : ''})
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
                  No available shares for this member
                </p>
              ) : (
                memberShares.map(share => {
                  const hasDoubleRequest = doubleRequests.some(
                    dr => dr.share.id === share.id && 
                    dr.status !== 'REJECTED' &&
                    dr.cycle?.id === activeCycle?.id
                  )
                  const isDisabled = share.isPaidOut || hasDoubleRequest
                  
                  return (
                    <label
                      key={share.id}
                      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                        isDisabled
                          ? 'bg-gray-100 opacity-60 cursor-not-allowed' 
                          : 'hover:bg-gray-50 cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedShareIds.includes(share.id)}
                        onChange={(e) => {
                          if (isDisabled) return
                          if (e.target.checked) {
                            setSelectedShareIds([...selectedShareIds, share.id])
                          } else {
                            setSelectedShareIds(selectedShareIds.filter(id => id !== share.id))
                          }
                        }}
                        disabled={isDisabled}
                        className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className={`font-semibold ${
                            isDisabled ? 'text-gray-500' : 'text-gray-900'
                          }`}>
                            Share #{share.shareNumber}
                          </span>
                          <div className="flex items-center gap-2">
                            {share.isPaidOut && (
                              <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full font-semibold border border-red-200">
                                Paid Out
                              </span>
                            )}
                            {hasDoubleRequest && !share.isPaidOut && (
                              <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full font-semibold">
                                Already Requested
                              </span>
                            )}
                          </div>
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
            {memberShares.some(s => s.isPaidOut) && (
              <div className="mt-3 bg-amber-50 border-l-4 border-amber-500 p-3 rounded-lg">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-amber-800">Paid Out Shares Cannot Be Selected</p>
                    <p className="text-xs text-amber-700 mt-1">Shares marked as "Paid Out" have been paid and cannot be selected for double purchase requests.</p>
                  </div>
                </div>
              </div>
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
            onClick={handleClose}
            className="px-5 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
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
  )
}
