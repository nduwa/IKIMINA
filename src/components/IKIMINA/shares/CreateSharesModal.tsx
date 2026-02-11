"use client"

import { useState } from "react"

interface Cycle {
    id: string
    name: string
    startDate: string
    endDate: string
    isActive: boolean
    isCompleted: boolean
}

interface CreateSharesModalProps {
    showCreateModal: boolean
    setShowCreateModal: (show: boolean) => void
    numberOfShares: number
    setNumberOfShares: (num: number) => void
    selectedCycleId: string
    setSelectedCycleId: (id: string) => void
    cycles: Cycle[]
    shares: any[]
    error: string
    setError: (error: string) => void
    handleCreateShares: () => void
}

export default function CreateSharesModal({
    showCreateModal,
    setShowCreateModal,
    numberOfShares,
    setNumberOfShares,
    selectedCycleId,
    setSelectedCycleId,
    cycles,
    shares,
    error,
    setError,
    handleCreateShares,
}: CreateSharesModalProps) {
    if (!showCreateModal) return null

    const handleClose = () => {
        setShowCreateModal(false)
        setNumberOfShares(1)
        setSelectedCycleId("")
        setError("")
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                        <h3 className="text-xl font-semibold text-gray-900">Create New Shares</h3>
                        <button
                            onClick={handleClose}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>

                    {error && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Select Active Cycle <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={selectedCycleId}
                            onChange={(e) => setSelectedCycleId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                        >
                            <option value="">Choose an active cycle...</option>
                            {cycles.map((cycle) => (
                                <option key={cycle.id} value={cycle.id}>
                                    {cycle.name} ({new Date(cycle.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - {new Date(cycle.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})
                                    {cycle.isActive && " - Active"}
                                </option>
                            ))}
                        </select>
                        <p className="mt-2 text-sm text-gray-600">
                            Select the active cycle for these shares. Create cycles in Cycle Settings.
                        </p>
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Number of Shares <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            value={numberOfShares}
                            onChange={(e) => setNumberOfShares(parseInt(e.target.value) || 1)}
                            min="1"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                        />
                        <p className="mt-2 text-sm text-gray-600">
                            Shares will be numbered sequentially starting from{" "}
                            <span className="font-semibold">#{shares.length + 1}</span>
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Each share represents one position in the payout rotation cycle
                        </p>
                    </div>

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                        <p className="text-sm text-blue-800">
                            <strong>Note:</strong> Created shares will be unassigned. Assign them to members
                            in Activity Management to include them in the rotation cycle.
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
                            onClick={handleCreateShares}
                            className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors"
                        >
                            Create Shares
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
