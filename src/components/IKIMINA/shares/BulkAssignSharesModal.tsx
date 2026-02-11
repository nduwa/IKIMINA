"use client"

interface Member {
    id: string
    fullName: string
    phone: string
    email: string | null
    isActive: boolean
}

interface Share {
    id: string
    shareNumber: number
    isActive: boolean
    isPaid: boolean
    memberId: string | null
    cycleId: string | null
    cycle: Cycle | null
}

interface Cycle {
    id: string
    name: string
    startDate: string
    endDate: string
    isActive: boolean
    isCompleted: boolean
}

interface BulkAssignSharesModalProps {
    showBulkAssignModal: boolean
    setShowBulkAssignModal: (show: boolean) => void
    bulkAssignMemberId: string
    setBulkAssignMemberId: (id: string) => void
    shareNumbersInput: string
    setShareNumbersInput: (input: string) => void
    bulkAssignError: string
    setBulkAssignError: (error: string) => void
    members: Member[]
    shares: Share[]
    handleBulkAssignShares: () => void
}

export default function BulkAssignSharesModal({
    showBulkAssignModal,
    setShowBulkAssignModal,
    bulkAssignMemberId,
    setBulkAssignMemberId,
    shareNumbersInput,
    setShareNumbersInput,
    bulkAssignError,
    setBulkAssignError,
    members,
    shares,
    handleBulkAssignShares,
}: BulkAssignSharesModalProps) {
    if (!showBulkAssignModal) return null

    const handleClose = () => {
        setShowBulkAssignModal(false)
        setBulkAssignMemberId("")
        setShareNumbersInput("")
        setBulkAssignError("")
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <h3 className="text-xl font-semibold text-gray-900">
                                Bulk Assign Shares by Number
                            </h3>
                            <p className="text-sm text-gray-600 mt-1">
                                Assign multiple share numbers to one member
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

                    {bulkAssignError && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                            {bulkAssignError}
                        </div>
                    )}

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Select Member <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={bulkAssignMemberId}
                            onChange={(e) => setBulkAssignMemberId(e.target.value)}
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

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Share Numbers <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={shareNumbersInput}
                            onChange={(e) => setShareNumbersInput(e.target.value)}
                            placeholder="Enter share numbers separated by commas or spaces&#10;Example: 3, 4, 6, 38, 90"
                            rows={4}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white font-mono"
                        />
                        <p className="mt-2 text-sm text-gray-600">
                            Enter the share numbers you want to assign, separated by commas or spaces
                        </p>
                    </div>

                    <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="text-sm font-semibold text-blue-900 mb-2">System Validation:</h4>
                        <ul className="text-sm text-blue-800 space-y-1">
                            <li className="flex items-start gap-2">
                                <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>All numbers must be unique (no duplicates)</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>All numbers must exist in the system (range 1-{shares.length})</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>None of the shares can be assigned to other members</span>
                            </li>
                        </ul>
                    </div>

                    <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-sm text-yellow-800">
                            <strong>Note:</strong> You can reassign shares already assigned to this same member.
                        </p>
                    </div>

                    {bulkAssignMemberId && shareNumbersInput && (
                        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                            <p className="text-sm text-green-800">
                                <strong>Preview:</strong> Assigning {shareNumbersInput.split(/[,\s]+/).filter(n => n).length} share(s) to{" "}
                                {members.find(m => m.id === bulkAssignMemberId)?.fullName}
                            </p>
                        </div>
                    )}

                    <div className="flex gap-3 justify-end">
                        <button
                            onClick={handleClose}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleBulkAssignShares}
                            className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors font-medium"
                        >
                            Assign Shares
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
