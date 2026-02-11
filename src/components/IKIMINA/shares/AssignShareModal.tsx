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

interface AssignShareModalProps {
    showAssignModal: boolean
    setShowAssignModal: (show: boolean) => void
    shareToAssign: Share | null
    setShareToAssign: (share: Share | null) => void
    selectedMemberId: string
    setSelectedMemberId: (id: string) => void
    members: Member[]
    error: string
    setError: (error: string) => void
    handleAssignShare: () => void
}

export default function AssignShareModal({
    showAssignModal,
    setShowAssignModal,
    shareToAssign,
    setShareToAssign,
    selectedMemberId,
    setSelectedMemberId,
    members,
    error,
    setError,
    handleAssignShare,
}: AssignShareModalProps) {
    if (!showAssignModal || !shareToAssign) return null

    const handleClose = () => {
        setShowAssignModal(false)
        setShareToAssign(null)
        setSelectedMemberId("")
        setError("")
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                        <h3 className="text-xl font-semibold text-gray-900">
                            Assign Share #{shareToAssign.shareNumber}
                        </h3>
                        <button
                            onClick={handleClose}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {error && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    {shareToAssign.member && (
                        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800">
                                <strong>Currently assigned to:</strong> {shareToAssign.member.fullName}
                            </p>
                            <p className="text-xs text-blue-600 mt-1">{shareToAssign.member.phone}</p>
                        </div>
                    )}

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Select Member
                        </label>
                        <select
                            value={selectedMemberId}
                            onChange={(e) => setSelectedMemberId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                        >
                            <option value="">-- Unassign Share --</option>
                            {members.map((member) => (
                                <option key={member.id} value={member.id}>
                                    {member.fullName} - {member.phone}
                                </option>
                            ))}
                        </select>
                        <p className="mt-2 text-sm text-gray-600">
                            {selectedMemberId
                                ? "This share will be assigned to the selected member"
                                : "Leave unselected to unassign this share"}
                        </p>
                    </div>

                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
                        <p className="text-sm text-yellow-800">
                            <strong>Note:</strong> Members can own multiple shares. Each share represents a position in the payout rotation.
                        </p>
                    </div>

                    <div className="flex gap-3 justify-end">
                        <button
                            onClick={handleClose}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleAssignShare}
                            className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors"
                        >
                            {selectedMemberId ? "Assign Share" : "Unassign Share"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
