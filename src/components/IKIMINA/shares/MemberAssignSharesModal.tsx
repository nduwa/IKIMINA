"use client"

interface Member {
    id: string
    fullName: string
    phone: string
    email: string | null
    isActive: boolean
}

interface Cycle {
    id: string
    name: string
    startDate: string
    endDate: string
    isActive: boolean
    isCompleted: boolean
}

interface Share {
    id: string
    shareNumber: number
    isActive: boolean
    isPaid: boolean
    memberId: string | null
    cycleId: string | null
    member: Member | null
    cycle: Cycle | null
}

interface MemberAssignSharesModalProps {
    showMemberAssignModal: boolean
    setShowMemberAssignModal: (show: boolean) => void
    memberAssignMemberId: string
    setMemberAssignMemberId: (id: string) => void
    selectedShareIds: string[]
    setSelectedShareIds: (ids: string[]) => void
    memberAssignError: string
    setMemberAssignError: (error: string) => void
    members: Member[]
    shares: Share[]
    activeCycleShares: Share[]
    handleMemberAssignShares: () => void
    toggleShareSelection: (shareId: string) => void
    selectAllUnassignedShares: () => void
    clearShareSelection: () => void
}

export default function MemberAssignSharesModal({
    showMemberAssignModal,
    setShowMemberAssignModal,
    memberAssignMemberId,
    setMemberAssignMemberId,
    selectedShareIds,
    setSelectedShareIds,
    memberAssignError,
    setMemberAssignError,
    members,
    shares,
    activeCycleShares,
    handleMemberAssignShares,
    toggleShareSelection,
    selectAllUnassignedShares,
    clearShareSelection,
}: MemberAssignSharesModalProps) {
    if (!showMemberAssignModal) return null

    const handleClose = () => {
        setShowMemberAssignModal(false)
        setMemberAssignMemberId("")
        setSelectedShareIds([])
        setMemberAssignError("")
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-start justify-between">
                        <div>
                            <h3 className="text-xl font-semibold text-gray-900">
                                Assign Shares to Member
                            </h3>
                            <p className="text-sm text-gray-600 mt-1">
                                Select a member and choose shares to assign
                            </p>
                        </div>
                        <button
                            onClick={handleClose}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    {memberAssignError && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                            {memberAssignError}
                        </div>
                    )}

                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Select Member <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={memberAssignMemberId}
                            onChange={(e) => {
                                setMemberAssignMemberId(e.target.value)
                                setSelectedShareIds([])
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                        >
                            <option value="">-- Select a Member --</option>
                            {members.map((member) => (
                                <option key={member.id} value={member.id}>
                                    {member.fullName} - {member.phone}
                                </option>
                            ))}
                        </select>
                    </div>

                    {memberAssignMemberId && (
                        <>
                            <div className="mb-4 flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-gray-900">
                                    Select Shares ({selectedShareIds.length} selected)
                                </h4>
                                <div className="flex gap-2">
                                    <button
                                        onClick={selectAllUnassignedShares}
                                        className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        Select All Unassigned
                                    </button>
                                    <span className="text-gray-300">|</span>
                                    <button
                                        onClick={clearShareSelection}
                                        className="text-sm text-gray-600 hover:text-gray-800 font-medium"
                                    >
                                        Clear Selection
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                                {activeCycleShares
                                    .sort((a, b) => a.shareNumber - b.shareNumber)
                                    .map((share) => {
                                        const isAlreadyAssignedToOther = !!(share.memberId && share.memberId !== memberAssignMemberId)
                                        const isSelected = selectedShareIds.includes(share.id)
                                        
                                        return (
                                            <label
                                                key={share.id}
                                                className={`relative flex items-start p-3 border rounded-lg cursor-pointer transition-all ${
                                                    isAlreadyAssignedToOther
                                                        ? "bg-gray-100 border-gray-300 cursor-not-allowed opacity-60"
                                                        : isSelected
                                                        ? "bg-blue-50 border-blue-500 shadow-sm"
                                                        : "bg-white border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => !isAlreadyAssignedToOther && toggleShareSelection(share.id)}
                                                    disabled={isAlreadyAssignedToOther}
                                                    className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                                />
                                                <div className="ml-3 flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-bold text-[#0B2C4D]">
                                                            #{share.shareNumber}
                                                        </span>
                                                        {share.isActive ? (
                                                            <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-800 rounded">Active</span>
                                                        ) : (
                                                            <span className="px-1.5 py-0.5 text-xs bg-red-100 text-red-800 rounded">Inactive</span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-gray-600">
                                                        {share.cycle?.name || 'No Cycle'}
                                                    </div>
                                                    {share.member && (
                                                        <div className="text-xs text-gray-500 mt-1">
                                                            {share.memberId === memberAssignMemberId ? (
                                                                <span className="text-blue-600 font-medium">Already assigned to this member</span>
                                                            ) : (
                                                                <span className="text-red-600">Assigned to {share.member.fullName}</span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </label>
                                        )
                                    })}
                            </div>

                            {selectedShareIds.length > 0 && (
                                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                                    <p className="text-sm text-green-800">
                                        <strong>Selected:</strong> {selectedShareIds.length} share(s) will be assigned to{" "}
                                        {members.find(m => m.id === memberAssignMemberId)?.fullName}
                                    </p>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="p-6 border-t border-gray-200 bg-gray-50">
                    <div className="flex gap-3 justify-end">
                        <button
                            onClick={handleClose}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleMemberAssignShares}
                            disabled={!memberAssignMemberId || selectedShareIds.length === 0}
                            className="px-6 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Assign {selectedShareIds.length > 0 ? `${selectedShareIds.length} Share${selectedShareIds.length > 1 ? 's' : ''}` : 'Shares'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
