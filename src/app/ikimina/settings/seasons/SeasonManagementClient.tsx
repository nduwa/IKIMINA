"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import DashboardLayout from "@/components/DashboardLayout"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"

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

interface IKIMINAInfo {
    id: string
    name: string
    cycleType: string
    contributionAmount: number
}

export default function SeasonManagementClient() {
    const { data: session } = useSession()
    const [seasons, setSeasons] = useState<Season[]>([])
    const [ikiminaInfo, setIkiminaInfo] = useState<IKIMINAInfo | null>(null)
    const [activeSeason, setActiveSeason] = useState<Season | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState("")
    const [successMessage, setSuccessMessage] = useState("")

    // Modals
    const [showCreateSeasonModal, setShowCreateSeasonModal] = useState(false)
    const [showActivateModal, setShowActivateModal] = useState(false)
    const [seasonToActivate, setSeasonToActivate] = useState<Season | null>(null)

    // Season Creation States
    const [seasonName, setSeasonName] = useState("")
    const [seasonYear, setSeasonYear] = useState(new Date().getFullYear())
    const [startMonth, setStartMonth] = useState(12) // December
    const [endMonth, setEndMonth] = useState(12) // December of next year

    useEffect(() => {
        if (session) {
            fetchSeasons()
            fetchActiveSeason()
            fetchIkiminaInfo()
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
            setIsLoading(true)
            const response = await fetch("/api/seasons")
            if (!response.ok) throw new Error("Failed to fetch seasons")

            const data = await response.json()
            setSeasons(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred")
        } finally {
            setIsLoading(false)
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

    const handleCreateSeason = async () => {
        try {
            setError("")
            setSuccessMessage("")

            if (!seasonName.trim()) {
                setError("Season name is required")
                return
            }

            const startDate = new Date(seasonYear, startMonth - 1, 1)
            const endYear = endMonth < startMonth ? seasonYear + 1 : seasonYear
            const endDate = new Date(endYear, endMonth, 0, 23, 59, 59) // Last day of month

            const response = await fetch("/api/seasons", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: seasonName,
                    year: seasonYear,
                    startDate: startDate.toISOString(),
                    endDate: endDate.toISOString(),
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to create season")
            }

            setSuccessMessage(`Successfully created season: ${seasonName}`)
            setShowCreateSeasonModal(false)
            setSeasonName("")
            setSeasonYear(new Date().getFullYear())
            setStartMonth(12)
            setEndMonth(12)
            fetchSeasons()
            fetchActiveSeason()
            setTimeout(() => setSuccessMessage(""), 3000)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const handleActivateSeason = async () => {
        try {
            if (!seasonToActivate) return

            setError("")
            const response = await fetch(`/api/seasons/${seasonToActivate.id}/activate`, {
                method: "PATCH",
            })

            if (!response.ok) throw new Error("Failed to activate season")

            setSuccessMessage("Season activated successfully")
            setShowActivateModal(false)
            setSeasonToActivate(null)
            fetchSeasons()
            fetchActiveSeason()
            setTimeout(() => setSuccessMessage(""), 3000)
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred")
        }
    }

    const openActivateModal = (season: Season) => {
        setSeasonToActivate(season)
        setShowActivateModal(true)
    }

    const months = [
        { value: 1, label: "January" },
        { value: 2, label: "February" },
        { value: 3, label: "March" },
        { value: 4, label: "April" },
        { value: 5, label: "May" },
        { value: 6, label: "June" },
        { value: 7, label: "July" },
        { value: 8, label: "August" },
        { value: 9, label: "September" },
        { value: 10, label: "October" },
        { value: 11, label: "November" },
        { value: 12, label: "December" },
    ]

    return (
        <DashboardLayout menuItems={ikiminaMenuItems}>
            <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
                {/* Hero Header */}
                <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-8 mb-8">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                        <div className="text-white">
                            <h1 className="text-3xl md:text-4xl font-bold mb-2">
                                Season Management
                            </h1>
                            <p className="text-gray-100 text-lg">Create and manage IKIMINA seasons and cycles</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <button
                                onClick={() => setShowCreateSeasonModal(true)}
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-gray-700 rounded-xl hover:bg-gray-50 transition-all shadow-lg hover:shadow-xl font-semibold whitespace-nowrap"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Create Season
                            </button>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                        <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 border border-white/30">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-100 text-sm mb-1">Total Seasons</p>
                                    <p className="text-3xl font-bold text-white">{seasons.length}</p>
                                </div>
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center">
                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 border border-white/30">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-100 text-sm mb-1">Active Season</p>
                                    <p className="text-3xl font-bold text-white">{activeSeason ? '1' : '0'}</p>
                                </div>
                                <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-600 rounded-xl flex items-center justify-center">
                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 border border-white/30">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-100 text-sm mb-1">Total Shares</p>
                                    <p className="text-3xl font-bold text-white">{activeSeason?._count?.shares || 0}</p>
                                </div>
                                <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-600 rounded-xl flex items-center justify-center">
                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Success Message */}
                {successMessage && (
                    <div className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-green-500 text-green-700 px-6 py-4 rounded-xl shadow-md">
                        <div className="flex items-center gap-3">
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="font-medium">{successMessage}</span>
                        </div>
                    </div>
                )}

                {/* Error Message */}
                {error && !showCreateSeasonModal && (
                    <div className="mb-6 bg-gradient-to-r from-red-50 to-pink-50 border-l-4 border-red-500 text-red-700 px-6 py-4 rounded-xl shadow-md">
                        <div className="flex items-center gap-3">
                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="font-medium">{error}</span>
                        </div>
                    </div>
                )}

                {/* Information Banner */}
                <div className="mb-8 bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
                    <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 mt-1">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                        </div>
                        <div className="flex-1">
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
                                <h3 className="text-lg font-bold text-gray-900">Understanding Seasons</h3>
                                <div className="flex flex-wrap items-center gap-3">
                                    {activeSeason && (
                                        <div className="flex items-center gap-2 bg-gradient-to-r from-purple-50 to-pink-50 px-4 py-2 rounded-xl border border-purple-200 shadow-sm">
                                            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-purple-900 text-xs leading-tight">Active: {activeSeason.name}</span>
                                                <span className="text-xs text-purple-600 leading-tight">
                                                    {activeSeason._count?.shares || 0} shares
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    {ikiminaInfo && (
                                        <div className="flex items-center gap-2 bg-gradient-to-r from-green-50 to-emerald-50 px-4 py-2 rounded-xl border border-green-200 shadow-sm">
                                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-green-900 text-xs leading-tight capitalize">{ikiminaInfo.cycleType.toLowerCase()}</span>
                                                <span className="text-xs text-green-600 leading-tight">cycle type</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-3 text-sm text-gray-600">
                                <p className="leading-relaxed">
                                    <strong className="text-gray-900">Season:</strong> The overall period (e.g., Dec 2025 - Dec 2026 = 52 weeks) during which
                                    shares are active and the rotation system operates. Only one season can be active at a time.
                                </p>
                                <p className="leading-relaxed">
                                    <strong className="text-gray-900">Creating Seasons:</strong> Set a name, year, start month, and end month. Each season will contain
                                    the shares for that period. After creating a season, you can create shares for it in Shares Management.
                                </p>
                                <p className="leading-relaxed">
                                    <strong className="text-gray-900">Activating Seasons:</strong> Click "Set Active" on any inactive season to make it the current
                                    active season. This will deactivate the previously active season automatically.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Seasons Management Section */}
                <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900">All Seasons</h2>
                    </div>

                    {isLoading ? (
                        <div className="flex flex-col justify-center items-center py-16">
                            <svg className="animate-spin h-12 w-12 text-gray-600 mb-4" fill="none" viewBox="0 0 24 24">
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                ></circle>
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                ></path>
                            </svg>
                            <p className="text-gray-500 font-medium">Loading seasons...</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {seasons.length === 0 ? (
                                <div className="col-span-full flex flex-col items-center py-16 text-gray-500">
                                    <svg className="w-20 h-20 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <p className="text-gray-500 font-medium text-lg mb-1">
                                        No seasons found
                                    </p>
                                    <p className="text-gray-400 text-sm">
                                        Create your first season to get started
                                    </p>
                                </div>
                            ) : (
                                seasons.map((season) => (
                                    <div
                                        key={season.id}
                                        className={`rounded-2xl p-6 transition-all shadow-md hover:shadow-xl ${
                                            season.isActive
                                                ? "bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300"
                                                : "bg-white border border-gray-200 hover:border-gray-300"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between mb-4">
                                            <h3 className="text-xl font-bold text-gray-900">{season.name}</h3>
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full shadow-sm ${
                                                    season.isActive
                                                        ? "bg-gradient-to-r from-green-400 to-emerald-500 text-white"
                                                        : season.isCompleted
                                                        ? "bg-gradient-to-r from-gray-400 to-gray-500 text-white"
                                                        : "bg-gradient-to-r from-yellow-400 to-orange-500 text-white"
                                                }`}
                                            >
                                                <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
                                                {season.isActive ? "Active" : season.isCompleted ? "Completed" : "Inactive"}
                                            </span>
                                        </div>
                                        <div className="space-y-3 text-sm mb-5">
                                            <div className="flex items-center gap-2 text-gray-700">
                                                <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center">
                                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                    </svg>
                                                </div>
                                                <span className="font-medium">
                                                    {new Date(season.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - {new Date(season.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 text-gray-700">
                                                <div className="w-8 h-8 bg-gradient-to-br from-purple-100 to-purple-200 rounded-lg flex items-center justify-center">
                                                    <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                    </svg>
                                                </div>
                                                <span className="font-medium">{season._count?.shares || 0} shares</span>
                                            </div>
                                        </div>
                                        {!season.isActive && (
                                            <button
                                                onClick={() => openActivateModal(season)}
                                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-semibold"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Set Active
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>

                {/* Create Season Modal */}
                {showCreateSeasonModal && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl flex items-center justify-center">
                                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                            </svg>
                                        </div>
                                        <h3 className="text-2xl font-bold text-gray-900">Create New Season</h3>
                                    </div>
                                    <button
                                        onClick={() => {
                                            setShowCreateSeasonModal(false)
                                            setError("")
                                        }}
                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <svg
                                            className="w-6 h-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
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
                                    <div className="mb-4 bg-gradient-to-r from-red-50 to-pink-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-xl">
                                        <div className="flex items-center gap-2">
                                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span className="text-sm font-medium">{error}</span>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-5">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-900 mb-2">
                                            Season Name
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                </svg>
                                            </div>
                                            <input
                                                type="text"
                                                value={seasonName}
                                                onChange={(e) => setSeasonName(e.target.value)}
                                                placeholder="e.g., Season 2025-2026"
                                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-gray-900 bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-900 mb-2">
                                            Year
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <input
                                                type="number"
                                                value={seasonYear}
                                                onChange={(e) => setSeasonYear(parseInt(e.target.value) || new Date().getFullYear())}
                                                min={2020}
                                                max={2050}
                                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-gray-900 bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-900 mb-2">
                                                Start Month
                                            </label>
                                            <select
                                                value={startMonth}
                                                onChange={(e) => setStartMonth(parseInt(e.target.value))}
                                                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-gray-900 bg-white"
                                            >
                                                {months.map((month) => (
                                                    <option key={month.value} value={month.value}>
                                                        {month.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-bold text-gray-900 mb-2">
                                                End Month
                                            </label>
                                            <select
                                                value={endMonth}
                                                onChange={(e) => setEndMonth(parseInt(e.target.value))}
                                                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-gray-900 bg-white"
                                            >
                                                {months.map((month) => (
                                                    <option key={month.value} value={month.value}>
                                                        {month.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl">
                                        <div className="flex items-start gap-2">
                                            <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                            <div>
                                                <p className="text-sm font-semibold text-blue-900 mb-1">Preview:</p>
                                                <p className="text-sm text-blue-800">
                                                    <strong>{seasonName || "Season Name"}</strong> will run from{" "}
                                                    <strong>{months.find(m => m.value === startMonth)?.label} {seasonYear}</strong> to{" "}
                                                    <strong>{months.find(m => m.value === endMonth)?.label} {endMonth < startMonth ? seasonYear + 1 : seasonYear}</strong>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-3 justify-end mt-6">
                                    <button
                                        onClick={() => {
                                            setShowCreateSeasonModal(false)
                                            setError("")
                                        }}
                                        className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleCreateSeason}
                                        className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-semibold"
                                    >
                                        Create Season
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Activate Season Modal */}
                {showActivateModal && seasonToActivate && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <h3 className="text-2xl font-bold text-gray-900">Activate Season</h3>
                                    </div>
                                    <button
                                        onClick={() => {
                                            setShowActivateModal(false)
                                            setSeasonToActivate(null)
                                            setError("")
                                        }}
                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <svg
                                            className="w-6 h-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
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
                                    <div className="mb-4 bg-gradient-to-r from-red-50 to-pink-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-xl">
                                        <div className="flex items-center gap-2">
                                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span className="text-sm font-medium">{error}</span>
                                        </div>
                                    </div>
                                )}

                                <div className="mb-6">
                                    <p className="text-gray-700 mb-5 text-base">
                                        Are you sure you want to activate <strong className="text-gray-900">{seasonToActivate.name}</strong>?
                                    </p>

                                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 mb-4">
                                        <div className="flex items-start gap-3">
                                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-blue-900 mb-2 text-sm">Season Details:</h4>
                                                <ul className="text-sm text-blue-800 space-y-1.5">
                                                    <li className="flex items-center gap-2">
                                                        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                        </svg>
                                                        {new Date(seasonToActivate.startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} - {new Date(seasonToActivate.endDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                                    </li>
                                                    <li className="flex items-center gap-2">
                                                        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                        </svg>
                                                        {seasonToActivate._count?.shares || 0} shares
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>

                                    {activeSeason && (
                                        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-4">
                                            <div className="flex items-start gap-3">
                                                <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-yellow-900 mb-1">Important Note:</p>
                                                    <p className="text-sm text-yellow-800">
                                                        This will deactivate the currently active season: <strong>{activeSeason.name}</strong>
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-3 justify-end">
                                    <button
                                        onClick={() => {
                                            setShowActivateModal(false)
                                            setSeasonToActivate(null)
                                            setError("")
                                        }}
                                        className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleActivateSeason}
                                        className="px-6 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg font-semibold"
                                    >
                                        Activate Season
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
