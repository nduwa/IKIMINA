"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import DashboardLayout from "@/components/DashboardLayout"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"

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
    seasonId: string | null
    member: Member | null
    season: Season | null
}

interface IKIMINAInfo {
    id: string
    name: string
    cycleType: string
    contributionAmount: number
}

interface Season {
    id: string
    name: string
    startDate: string
    endDate: string
    isActive: boolean
    isCompleted: boolean
    _count?: {
        shares: number
    }
}

export default function SharesManagementClient() {
    const { data: session } = useSession()
    const [shares, setShares] = useState<Share[]>([])
    const [members, setMembers] = useState<Member[]>([])
    const [ikiminaInfo, setIkiminaInfo] = useState<IKIMINAInfo | null>(null)
    const [activeSeason, setActiveSeason] = useState<Season | null>(null)
    const [seasons, setSeasons] = useState<Season[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState("")
    const [successMessage, setSuccessMessage] = useState("")

    // Modals
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [showAssignModal, setShowAssignModal] = useState(false)
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false)
    const [showMemberAssignModal, setShowMemberAssignModal] = useState(false)
    const [numberOfShares, setNumberOfShares] = useState(1)
    const [selectedSeasonId, setSelectedSeasonId] = useState("")
    const [shareToAssign, setShareToAssign] = useState<Share | null>(null)
    const [selectedMemberId, setSelectedMemberId] = useState("")
    
    // Bulk Assignment States
    const [bulkAssignMemberId, setBulkAssignMemberId] = useState("")
    const [shareNumbersInput, setShareNumbersInput] = useState("")
    const [bulkAssignError, setBulkAssignError] = useState("")
    
    // Member Assignment Modal States
    const [memberAssignMemberId, setMemberAssignMemberId] = useState("")
    const [selectedShareIds, setSelectedShareIds] = useState<string[]>([])
    const [memberAssignError, setMemberAssignError] = useState("")

    // Filters
    const [statusFilter, setStatusFilter] = useState("")
    const [assignmentFilter, setAssignmentFilter] = useState("")
    const [seasonFilter, setSeasonFilter] = useState("")
    const [searchTerm, setSearchTerm] = useState("")

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 10

    useEffect(() => {
        if (session) {
            fetchShares()
            fetchMembers()
            fetchIkiminaInfo()
            fetchActiveSeason()
            fetchSeasons()
        }
    }, [session])

    const fetchActiveSeason = async () => {
        try {
            const response = await fetch("/api/seasons/active")
            if (!response.ok) return

            const data = await response.json()
            setActiveSeason(data)
        } catch (err) {
            console.error("Failed to fetch active season:", err)
        }
    }

    const fetchSeasons = async () => {
        try {
            const response = await fetch("/api/seasons")
            if (!response.ok) return

            const data = await response.json()
            setSeasons(data)

            // Set default to active season if exists
            const active = data.find((s: Season) => s.isActive)
            if (active) {
                setSelectedSeasonId(active.id)
            }
        } catch (err) {
            console.error("Failed to fetch seasons:", err)
        }
    }

    const fetchIkiminaInfo = async () => {
        try {
            if (!session?.user?.ikiminaId) return

            const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
            if (!response.ok) return

            const data = await response.json()
            setIkiminaInfo(data)
        } catch (err) {
            console.error("Failed to fetch IKIMINA info:", err)
        }
    }

    const fetchShares = async () => {
        try {
            setIsLoading(true)
            setError("")

            const response = await fetch("/api/shares")
            if (!response.ok) throw new Error("Failed to fetch shares")

            const data = await response.json()
            setShares(data)
        } catch (err) {
            console.error("Error fetching shares:", err)
            setError(err instanceof Error ? err.message : "An error occurred")
        } finally {
            setIsLoading(false)
        }
    }

    const fetchMembers = async () => {
        try {
            const response = await fetch("/api/members")
            if (!response.ok) throw new Error("Failed to fetch members")

            const data = await response.json()
            setMembers(data.filter((m: Member) => m.isActive))
        } catch (err) {
            console.error("Failed to fetch members:", err)
        }
    }

    const handleCreateShares = async () => {
        try {
            setError("")
            setSuccessMessage("")

            if (numberOfShares < 1) {
                setError("Number of shares must be at least 1")
                return
            }

            if (!selectedSeasonId) {
                setError("Please select a season")
                return
            }

            const response = await fetch("/api/shares", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ numberOfShares, seasonId: selectedSeasonId }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to create shares")
            }

            const selectedSeason = seasons.find(s => s.id === selectedSeasonId)
            setSuccessMessage(`Successfully created ${numberOfShares} shares for ${selectedSeason?.name}`)
            setShowCreateModal(false)
            setNumberOfShares(1)
            fetchShares()
            fetchActiveSeason()
            fetchSeasons()
            setTimeout(() => setSuccessMessage(""), 3000)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const openAssignModal = (share: Share) => {
        setShareToAssign(share)
        setSelectedMemberId(share.memberId || "")
        setShowAssignModal(true)
    }

    const handleAssignShare = async () => {
        try {
            if (!shareToAssign) return

            setError("")
            setSuccessMessage("")

            const response = await fetch(`/api/shares/${shareToAssign.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ memberId: selectedMemberId || null }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to assign share")
            }

            const selectedMember = members.find(m => m.id === selectedMemberId)
            setSuccessMessage(
                selectedMemberId
                    ? `Share #${shareToAssign.shareNumber} assigned to ${selectedMember?.fullName}`
                    : `Share #${shareToAssign.shareNumber} unassigned`
            )
            setShowAssignModal(false)
            setShareToAssign(null)
            setSelectedMemberId("")
            fetchShares()
            setTimeout(() => setSuccessMessage(""), 3000)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const handleBulkAssignShares = async () => {
        try {
            setBulkAssignError("")
            setError("")
            setSuccessMessage("")

            if (!bulkAssignMemberId) {
                setBulkAssignError("Please select a member")
                return
            }

            if (!shareNumbersInput.trim()) {
                setBulkAssignError("Please enter share numbers")
                return
            }

            // Parse share numbers from input
            const inputNumbers = shareNumbersInput
                .split(/[,\s]+/)
                .map(num => num.trim())
                .filter(num => num !== "")
                .map(num => parseInt(num))

            // Validate all are numbers
            if (inputNumbers.some(num => isNaN(num))) {
                setBulkAssignError("All entries must be valid numbers")
                return
            }

            // Check for duplicates in input
            const uniqueNumbers = new Set(inputNumbers)
            if (uniqueNumbers.size !== inputNumbers.length) {
                setBulkAssignError("Duplicate share numbers entered")
                return
            }

            // Check if all share numbers exist in the active season
            const invalidNumbers = inputNumbers.filter(num => 
                !activeSeasonShares.some(share => share.shareNumber === num)
            )
            if (invalidNumbers.length > 0) {
                setBulkAssignError(`Invalid share numbers: ${invalidNumbers.join(", ")}. These shares don't exist in the active season (${activeSeason?.name}).`)
                return
            }

            // Check if any shares are already assigned to a different member
            const alreadyAssigned = inputNumbers.filter(num => {
                const share = activeSeasonShares.find(s => s.shareNumber === num)
                return share?.memberId && share.memberId !== bulkAssignMemberId
            })
            if (alreadyAssigned.length > 0) {
                setBulkAssignError(`Shares already assigned to other members: ${alreadyAssigned.join(", ")}`)
                return
            }

            // Assign all shares
            const assignPromises = inputNumbers.map(async (shareNumber) => {
                const share = activeSeasonShares.find(s => s.shareNumber === shareNumber)
                if (!share) return null

                const response = await fetch(`/api/shares/${share.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ memberId: bulkAssignMemberId }),
                })

                if (!response.ok) {
                    const data = await response.json()
                    throw new Error(data.error || `Failed to assign share #${shareNumber}`)
                }

                return response.json()
            })

            await Promise.all(assignPromises)

            const selectedMember = members.find(m => m.id === bulkAssignMemberId)
            setSuccessMessage(
                `Successfully assigned ${inputNumbers.length} shares (${inputNumbers.join(", ")}) to ${selectedMember?.fullName}`
            )
            setShowBulkAssignModal(false)
            setBulkAssignMemberId("")
            setShareNumbersInput("")
            fetchShares()
            setTimeout(() => setSuccessMessage(""), 5000)
        } catch (err) {
            setBulkAssignError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const handleMemberAssignShares = async () => {
        try {
            setMemberAssignError("")
            setError("")
            setSuccessMessage("")

            if (!memberAssignMemberId) {
                setMemberAssignError("Please select a member")
                return
            }

            if (selectedShareIds.length === 0) {
                setMemberAssignError("Please select at least one share")
                return
            }

            // Assign all selected shares
            const assignPromises = selectedShareIds.map(async (shareId) => {
                const response = await fetch(`/api/shares/${shareId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ memberId: memberAssignMemberId }),
                })

                if (!response.ok) {
                    const data = await response.json()
                    const share = shares.find(s => s.id === shareId)
                    throw new Error(data.error || `Failed to assign share #${share?.shareNumber}`)
                }

                return response.json()
            })

            await Promise.all(assignPromises)

            const selectedMember = members.find(m => m.id === memberAssignMemberId)
            const shareNumbers = selectedShareIds
                .map(id => shares.find(s => s.id === id)?.shareNumber)
                .filter(n => n !== undefined)
                .sort((a, b) => a - b)
                
            setSuccessMessage(
                `Successfully assigned ${selectedShareIds.length} share(s) (#${shareNumbers.join(", ")}) to ${selectedMember?.fullName}`
            )
            setShowMemberAssignModal(false)
            setMemberAssignMemberId("")
            setSelectedShareIds([])
            fetchShares()
            setTimeout(() => setSuccessMessage(""), 5000)
        } catch (err) {
            setMemberAssignError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const handleToggleShareStatus = async (share: Share) => {
        try {
            setError("")
            setSuccessMessage("")

            const response = await fetch(`/api/shares/${share.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isActive: !share.isActive }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to update share status")
            }

            setSuccessMessage(
                `Share #${share.shareNumber} ${!share.isActive ? "activated" : "deactivated"} successfully`
            )
            fetchShares()
            setTimeout(() => setSuccessMessage(""), 3000)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const toggleShareSelection = (shareId: string) => {
        setSelectedShareIds(prev => 
            prev.includes(shareId) 
                ? prev.filter(id => id !== shareId)
                : [...prev, shareId]
        )
    }

    const selectAllUnassignedShares = () => {
        const unassignedShares = activeSeasonShares.filter(s => !s.memberId)
        setSelectedShareIds(unassignedShares.map(s => s.id))
    }

    const clearShareSelection = () => {
        setSelectedShareIds([])
    }

    const filteredShares = shares.filter((share) => {
        const matchesStatus =
            statusFilter === "" ||
            (statusFilter === "active" && share.isActive) ||
            (statusFilter === "inactive" && !share.isActive)

        const matchesAssignment =
            assignmentFilter === "" ||
            (assignmentFilter === "assigned" && share.memberId !== null) ||
            (assignmentFilter === "unassigned" && share.memberId === null)

        const matchesSeason =
            seasonFilter === "" ||
            share.seasonId === seasonFilter

        const matchesSearch =
            searchTerm === "" ||
            share.shareNumber.toString().includes(searchTerm) ||
            share.member?.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            share.member?.phone.includes(searchTerm)

        return matchesStatus && matchesAssignment && matchesSeason && matchesSearch
    })

    // Pagination calculations
    const totalPages = Math.ceil(filteredShares.length / itemsPerPage)
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    const paginatedShares = filteredShares.slice(startIndex, endIndex)

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1)
    }, [statusFilter, assignmentFilter, seasonFilter, searchTerm])

    // Get shares for active season only
    const activeSeasonShares = activeSeason ? shares.filter((s) => s.seasonId === activeSeason.id) : []
    
    const stats = {
        total: shares.length,
        assigned: shares.filter((s) => s.memberId !== null).length,
        unassigned: shares.filter((s) => s.memberId === null).length,
        active: shares.filter((s) => s.isActive).length,
        activeMembers: members.length,
        activeSeasonShares: activeSeasonShares.length,
    }

    return (
        <DashboardLayout menuItems={ikiminaMenuItems}>
            <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
                {/* Hero Header */}
                <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-6 sm:p-8 mb-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Shares Management</h1>
                            <p className="text-gray-100">Create, manage, and assign IKIMINA shares to members</p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-white">
                                <div className="text-xs font-medium opacity-90">Total Shares</div>
                                <div className="text-2xl font-bold">{stats.total}</div>
                            </div>
                            <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-white">
                                <div className="text-xs font-medium opacity-90">Assigned</div>
                                <div className="text-2xl font-bold">{stats.assigned}</div>
                            </div>
                            <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-white">
                                <div className="text-xs font-medium opacity-90">Available</div>
                                <div className="text-2xl font-bold">{stats.unassigned}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <button
                        onClick={() => setShowMemberAssignModal(true)}
                        disabled={!activeSeason || activeSeasonShares.length === 0}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-lg hover:shadow-xl font-semibold whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Assign Shares
                    </button>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg hover:shadow-xl font-semibold whitespace-nowrap"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Create Shares
                    </button>
                </div>

                {/* Active Season Status Message */}
                {!activeSeason ? (
                    <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                            <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div className="flex-1">
                                <h3 className="text-sm font-semibold text-yellow-900 mb-1">No Active Season</h3>
                                <p className="text-sm text-yellow-800">
                                    Please create and activate a season first before creating and assigning shares. Go to <strong>Season Management</strong> to create a season.
                                </p>
                            </div>
                        </div>
                    </div>
                ) : activeSeasonShares.length === 0 ? (
                    <div className="mb-6 bg-orange-50 border border-orange-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                            <svg className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <div className="flex-1">
                                <h3 className="text-sm font-semibold text-orange-900 mb-1">No Shares in Active Season</h3>
                                <p className="text-sm text-orange-800">
                                    The active season <strong>{activeSeason.name}</strong> doesn't have any shares yet. Use the "Create Shares" button below to create shares for this season, then you can assign them to members.
                                </p>
                            </div>
                        </div>
                    </div>
                ) : null}

                {/* Information Banner */}
                <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-semibold text-blue-900">Understanding Shares & Cycles</h3>
                                <div className="flex items-center gap-3">
                                    {activeSeason && (
                                        <div className="flex items-center gap-1.5 bg-gradient-to-r from-purple-100 to-pink-100 px-3 py-1.5 rounded-full border border-purple-300">
                                            <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-purple-900 text-xs leading-tight">{activeSeason.name}</span>
                                                <span className="text-[10px] text-purple-700 leading-tight">
                                                    {new Date(activeSeason.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - {new Date(activeSeason.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                </span>
                                            </div>
                                            <svg className="w-3 h-3 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                        </div>
                                    )}
                                    {ikiminaInfo && (
                                        <>
                                            <div className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border border-blue-300">
                                                <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span className="font-semibold text-indigo-900">
                                                    {ikiminaInfo.cycleType === "WEEKLY" && "Weekly"}
                                                    {ikiminaInfo.cycleType === "MONTHLY" && "Monthly"}
                                                    {ikiminaInfo.cycleType === "BIWEEKLY" && "Bi-Weekly"}
                                                    {ikiminaInfo.cycleType === "QUARTERLY" && "Quarterly"}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border border-blue-300">
                                                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span className="font-semibold text-green-900 text-sm">
                                                    {new Intl.NumberFormat("en-RW", {
                                                        style: "currency",
                                                        currency: "RWF",
                                                        minimumFractionDigits: 0,
                                                    }).format(ikiminaInfo.contributionAmount)}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-2 text-sm text-blue-800">
                                <p>
                                    <strong>Season:</strong> The overall period (e.g., Dec 2025 - Dec 2026 = 52 weeks) during which
                                    shares are active and the rotation system operates. All shares created belong to the active season.
                                </p>
                                <p>
                                    <strong>Shares:</strong> Each share represents a member's position in the payout rotation order.
                                    Share #1 receives payout first, Share #2 second, and so on. Members can own multiple shares to
                                    receive payouts multiple times during the season.
                                </p>
                                <p>
                                    <strong>Cycle:</strong> The interval period (weekly, monthly, etc.) within the season when
                                    contributions are collected and payouts are distributed. Each cycle, the next share number in
                                    sequence receives the payout until all shares complete their rotation in the season.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Success Message */}
                {successMessage && (
                    <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                        {successMessage}
                    </div>
                )}

                {/* Error Message */}
                {error && !showCreateModal && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 mb-1">Total Shares</p>
                                <p className="text-2xl font-bold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent">{stats.total}</p>
                                {activeSeason && stats.activeSeasonShares > 0 && (
                                    <p className="text-xs text-purple-600 font-medium mt-1">
                                        {stats.activeSeasonShares} in {activeSeason.name}
                                    </p>
                                )}
                            </div>
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 mb-1">Assigned</p>
                                <p className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">{stats.assigned}</p>
                            </div>
                            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 mb-1">Unassigned</p>
                                <p className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">{stats.unassigned}</p>
                            </div>
                            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
                                <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 mb-1">Active Members</p>
                                <p className="text-2xl font-bold text-purple-600">{stats.activeMembers}</p>
                            </div>
                            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters and Actions */}
                <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-5 mb-6">
                    <div className="flex flex-col gap-4">
                        {/* Search */}
                        <div className="relative w-full">
                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by share #, member name, or phone..."
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-sm text-gray-900 bg-white transition-all"
                            />
                        </div>

                        {/* Filters */}
                        <div className="flex flex-col sm:flex-row gap-3">
                            {/* Season Filter */}
                            <select
                                value={seasonFilter}
                                onChange={(e) => setSeasonFilter(e.target.value)}
                                className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-sm text-gray-900 bg-white transition-all"
                            >
                                <option value="">All Seasons</option>
                                {seasons.map((season) => (
                                    <option key={season.id} value={season.id}>
                                        {season.name} ({season._count?.shares || 0} shares)
                                    </option>
                                ))}
                            </select>

                            {/* Status Filter */}
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-sm text-gray-900 bg-white transition-all"
                            >
                                <option value="">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                            {/* Assignment Filter */}
                            <select
                                value={assignmentFilter}
                                onChange={(e) => setAssignmentFilter(e.target.value)}
                                className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-sm text-gray-900 bg-white transition-all"
                            >
                                <option value="">All Shares</option>
                                <option value="assigned">Assigned</option>
                                <option value="unassigned">Unassigned</option>
                            </select>
                        </div>
                        
                        {/* Results Count */}
                        {filteredShares.length > 0 && (
                            <div className="text-sm text-gray-600 pt-3 border-t border-gray-100">
                                Showing <span className="font-semibold text-gray-900">{filteredShares.length}</span> of <span className="font-semibold text-gray-900">{shares.length}</span> shares
                            </div>
                        )}
                    </div>
                </div>

                {/* Shares List */}
                <div className="mb-4">
                    <h2 className="text-xl font-bold bg-gradient-to-r from-gray-700 to-gray-800 bg-clip-text text-transparent">Share Assignments</h2>
                </div>

                {shares.length === 0 && !isLoading && (
                    <div className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-lg p-5">
                        <div className="flex items-start gap-3">
                            <svg className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <div className="flex-1">
                                <p className="text-base font-bold text-blue-900 mb-2">📋 How to Assign Shares to Members</p>
                                <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
                                    <li><strong>Create a Season first</strong> using the "Create Season" button above</li>
                                    <li><strong>Create Shares</strong> using the "Create Shares" button and select your season</li>
                                    <li><strong>Assign buttons will appear</strong> in the table below in the "Actions" column</li>
                                    <li>Click <span className="inline-flex items-center px-2 py-1 bg-[#0B2C4D] text-white text-xs rounded font-semibold">Assign</span> button to assign a share to a member</li>
                                </ol>
                                <div className="mt-3 p-3 bg-white border border-blue-200 rounded">
                                    <p className="text-xs text-gray-700 font-medium mb-2">Example table row after creating shares:</p>
                                    <div className="text-xs text-gray-600 font-mono">
                                        <span className="font-bold text-[#0B2C4D]">#1</span> | Season 2025 | <span className="text-orange-600">Unassigned</span> | Active | <span className="bg-[#0B2C4D] text-white px-2 py-1 rounded">Assign</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* Loading State */}
                {isLoading ? (
                    <div className="flex flex-col justify-center items-center py-16 bg-white rounded-2xl shadow-xl border border-gray-100">
                        <svg className="animate-spin h-12 w-12 text-gray-600 mb-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="text-gray-600 font-medium">Loading shares...</p>
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead>
                                        <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
                                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                                Share #
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                                Season
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                                Assigned To
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {filteredShares.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center">
                                                        <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                        <p className="text-gray-500 font-medium text-lg">
                                                            {searchTerm || seasonFilter || assignmentFilter || statusFilter
                                                                ? "No shares match your filters"
                                                                : "No shares found"}
                                                        </p>
                                                        <p className="text-gray-400 text-sm mt-1">
                                                            {searchTerm || seasonFilter || assignmentFilter || statusFilter
                                                                ? "Try adjusting your search or filters"
                                                                : "Create shares to get started"}
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            paginatedShares.map((share) => (
                                                    <tr key={share.id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all">
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-8 h-8 bg-gradient-to-br from-gray-500 to-gray-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
                                                                    {share.shareNumber}
                                                                </div>
                                                                <span className="text-sm font-bold text-gray-900">
                                                                    Share #{share.shareNumber}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {share.season?.name || 'N/A'}
                                                            </div>
                                                            {share.season && (
                                                                <div className="text-xs text-gray-500">
                                                                    {new Date(share.season.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            {share.member ? (
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                                                                        {share.member.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                                                    </div>
                                                                    <div>
                                                                        <div className="text-sm font-medium text-gray-900">
                                                                            {share.member.fullName}
                                                                        </div>
                                                                        <div className="text-xs text-gray-500">
                                                                            {share.member.phone}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-orange-400 to-red-500 text-white shadow-md">
                                                                    <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
                                                                    Unassigned
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full ${
                                                                share.isActive
                                                                    ? "bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-md"
                                                                    : "bg-gradient-to-r from-red-400 to-pink-500 text-white shadow-md"
                                                            }`}>
                                                                <div className={`w-2 h-2 rounded-full ${share.isActive ? "bg-white" : "bg-white"} animate-pulse`}></div>
                                                                {share.isActive ? "Active" : "Inactive"}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center justify-center gap-2">
                                                                <button
                                                                    onClick={() => openAssignModal(share)}
                                                                    className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-medium text-sm"
                                                                >
                                                                    {share.member ? (
                                                                        <>
                                                                            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                                                            </svg>
                                                                            Reassign
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                                            </svg>
                                                                            Assign
                                                                        </>
                                                                    )}
                                                                </button>
                                                                <button
                                                                    onClick={() => handleToggleShareStatus(share)}
                                                                    title={share.isActive ? "Deactivate share" : "Activate share"}
                                                                    className={`p-2 rounded-xl transition-all ${
                                                                        share.isActive
                                                                            ? "text-red-600 hover:bg-red-50"
                                                                            : "text-green-600 hover:bg-green-50"
                                                                    }`}
                                                                >
                                                                    {share.isActive ? (
                                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                                                        </svg>
                                                                    ) : (
                                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                        </svg>                                                                    )}
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Mobile Cards */}
                        <div className="md:hidden space-y-4">
                            {filteredShares.length === 0 ? (
                                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 text-center text-gray-500">
                                    {searchTerm || seasonFilter || assignmentFilter || statusFilter
                                        ? "No shares match your filters"
                                        : "No shares found. Create shares in Shares Management first."}
                                </div>
                            ) : (
                                paginatedShares.map((share) => (
                                        <div
                                            key={share.id}
                                            className="bg-white rounded-lg shadow-md border border-gray-200 p-4"
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <h3 className="font-semibold text-[#0B2C4D] text-lg">
                                                            Share #{share.shareNumber}
                                                        </h3>
                                                        <span
                                                            className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                                                share.isActive
                                                                    ? "bg-green-100 text-green-800"
                                                                    : "bg-red-100 text-red-800"
                                                            }`}
                                                        >
                                                            {share.isActive ? "Active" : "Inactive"}
                                                        </span>
                                                    </div>
                                                    {share.season && (
                                                        <p className="text-xs text-gray-500 mb-2">
                                                            {share.season.name} • {new Date(share.season.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                        </p>
                                                    )}
                                                    {share.member ? (
                                                        <div className="mt-1">
                                                            <p className="text-sm font-medium text-gray-900">
                                                                {share.member.fullName}
                                                            </p>
                                                            <p className="text-xs text-gray-500">{share.member.phone}</p>
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                            Unassigned
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => openAssignModal(share)}
                                                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-[#0B2C4D] text-white text-sm rounded-lg hover:bg-[#083454] transition-colors font-medium"
                                                >
                                                    {share.member ? (
                                                        <>
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                                            </svg>
                                                            Reassign
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                            </svg>
                                                            Assign
                                                        </>
                                                    )}
                                                </button>
                                                <button
                                                    onClick={() => handleToggleShareStatus(share)}
                                                    title={share.isActive ? "Deactivate" : "Activate"}
                                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                                        share.isActive
                                                            ? "bg-red-100 text-red-700 hover:bg-red-200"
                                                            : "bg-green-100 text-green-700 hover:bg-green-200"
                                                    }`}
                                                >
                                                    {share.isActive ? (
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                ))
                            )}
                        </div>

                        {/* Pagination Controls */}
                        {filteredShares.length > itemsPerPage && (
                            <div className="mt-6 flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg">
                                <div className="flex flex-1 justify-between sm:hidden">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={currentPage === totalPages}
                                        className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Next
                                    </button>
                                </div>
                                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                                    <div>
                                        <p className="text-sm text-gray-700">
                                            Showing <span className="font-medium">{startIndex + 1}</span> to{" "}
                                            <span className="font-medium">{Math.min(endIndex, filteredShares.length)}</span> of{" "}
                                            <span className="font-medium">{filteredShares.length}</span> results
                                        </p>
                                    </div>
                                    <div>
                                        <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                                disabled={currentPage === 1}
                                                className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                <span className="sr-only">Previous</span>
                                                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                                    <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                                                </svg>
                                            </button>
                                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                                // Show first page, last page, current page, and pages around current
                                                if (
                                                    page === 1 ||
                                                    page === totalPages ||
                                                    (page >= currentPage - 1 && page <= currentPage + 1)
                                                ) {
                                                    return (
                                                        <button
                                                            key={page}
                                                            onClick={() => setCurrentPage(page)}
                                                            className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                                                                page === currentPage
                                                                    ? "z-10 bg-[#0B2C4D] text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2C4D]"
                                                                    : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                                                            }`}
                                                        >
                                                            {page}
                                                        </button>
                                                    )
                                                } else if (
                                                    (page === currentPage - 2 && page > 1) ||
                                                    (page === currentPage + 2 && page < totalPages)
                                                ) {
                                                    return (
                                                        <span
                                                            key={page}
                                                            className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-inset ring-gray-300 focus:outline-offset-0"
                                                        >
                                                            ...
                                                        </span>
                                                    )
                                                }
                                                return null
                                            })}
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                                disabled={currentPage === totalPages}
                                                className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                <span className="sr-only">Next</span>
                                                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                                    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                                                </svg>
                                            </button>
                                        </nav>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* Create Shares Modal */}
                {showCreateModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">Create New Shares</h3>
                                    <button
                                        onClick={() => {
                                            setShowCreateModal(false)
                                            setNumberOfShares(1)
                                            setSelectedSeasonId("")
                                            setError("")
                                        }}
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
                                        Select Season <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={selectedSeasonId}
                                        onChange={(e) => setSelectedSeasonId(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                                    >
                                        <option value="">Choose a season...</option>
                                        {seasons.map((season) => (
                                            <option key={season.id} value={season.id}>
                                                {season.name} ({new Date(season.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - {new Date(season.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})
                                                {season.isActive && " - Active"}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="mt-2 text-sm text-gray-600">
                                        Select the season for these shares. Create seasons in Season Management.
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
                                        onClick={() => {
                                            setShowCreateModal(false)
                                            setNumberOfShares(1)
                                            setSelectedSeasonId("")
                                            setError("")
                                        }}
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
                )}

                {/* Assign Share Modal */}
                {showAssignModal && shareToAssign && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">
                                        Assign Share #{shareToAssign.shareNumber}
                                    </h3>
                                    <button
                                        onClick={() => {
                                            setShowAssignModal(false)
                                            setShareToAssign(null)
                                            setSelectedMemberId("")
                                            setError("")
                                        }}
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
                                        onClick={() => {
                                            setShowAssignModal(false)
                                            setShareToAssign(null)
                                            setSelectedMemberId("")
                                            setError("")
                                        }}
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
                )}

                {/* Bulk Assign Shares Modal */}
                {showBulkAssignModal && (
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
                                        onClick={() => {
                                            setShowBulkAssignModal(false)
                                            setBulkAssignMemberId("")
                                            setShareNumbersInput("")
                                            setBulkAssignError("")
                                        }}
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
                                        onClick={() => {
                                            setShowBulkAssignModal(false)
                                            setBulkAssignMemberId("")
                                            setShareNumbersInput("")
                                            setBulkAssignError("")
                                        }}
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
                )}

                {/* Member Assign Shares Modal */}
                {showMemberAssignModal && (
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
                                        onClick={() => {
                                            setShowMemberAssignModal(false)
                                            setMemberAssignMemberId("")
                                            setSelectedShareIds([])
                                            setMemberAssignError("")
                                        }}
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
                                            {activeSeasonShares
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
                                                                    {share.season?.name || 'No Season'}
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
                                        onClick={() => {
                                            setShowMemberAssignModal(false)
                                            setMemberAssignMemberId("")
                                            setSelectedShareIds([])
                                            setMemberAssignError("")
                                        }}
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
                )}
            </div>
        </DashboardLayout>
    )
}
