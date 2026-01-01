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
                {/* Header */}
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                            Season Management
                        </h1>
                        <p className="text-gray-600">Create and manage IKIMINA seasons and cycles</p>
                    </div>
                    <button
                        onClick={() => setShowCreateSeasonModal(true)}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[#0B2C4D] to-[#083454] text-white rounded-lg hover:from-[#083454] hover:to-[#062b47] transition-all shadow-md hover:shadow-lg font-semibold whitespace-nowrap"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Create Season
                    </button>
                </div>

                {/* Success Message */}
                {successMessage && (
                    <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                        {successMessage}
                    </div>
                )}

                {/* Error Message */}
                {error && !showCreateSeasonModal && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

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
                                <h3 className="text-sm font-semibold text-blue-900">Understanding Seasons</h3>
                                <div className="flex items-center gap-3">
                                    {activeSeason && (
                                        <div className="flex items-center gap-1.5 bg-gradient-to-r from-purple-100 to-pink-100 px-3 py-1.5 rounded-full border border-purple-300">
                                            <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-purple-900 text-xs leading-tight">Active: {activeSeason.name}</span>
                                                <span className="text-[10px] text-purple-700 leading-tight">
                                                    {activeSeason._count?.shares || 0} shares
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    {ikiminaInfo && (
                                        <div className="flex items-center gap-1.5 bg-gradient-to-r from-green-100 to-emerald-100 px-3 py-1.5 rounded-full border border-green-300">
                                            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-green-900 text-xs leading-tight capitalize">{ikiminaInfo.cycleType.toLowerCase()}</span>
                                                <span className="text-[10px] text-green-700 leading-tight">cycle type</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="space-y-2 text-sm text-blue-800">
                                <p>
                                    <strong>Season:</strong> The overall period (e.g., Dec 2025 - Dec 2026 = 52 weeks) during which
                                    shares are active and the rotation system operates. Only one season can be active at a time.
                                </p>
                                <p>
                                    <strong>Creating Seasons:</strong> Set a name, year, start month, and end month. Each season will contain
                                    the shares for that period. After creating a season, you can create shares for it in Shares Management.
                                </p>
                                <p>
                                    <strong>Activating Seasons:</strong> Click "Set Active" on any inactive season to make it the current
                                    active season. This will deactivate the previously active season automatically.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Seasons Management Section */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold text-gray-900">All Seasons</h2>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center items-center py-12">
                            <svg className="animate-spin h-8 w-8 text-[#0B2C4D]" fill="none" viewBox="0 0 24 24">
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
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {seasons.length === 0 ? (
                                <div className="col-span-full text-center py-8 text-gray-500">
                                    No seasons found. Create your first season to get started.
                                </div>
                            ) : (
                                seasons.map((season) => (
                                    <div
                                        key={season.id}
                                        className={`border rounded-lg p-4 transition-all ${
                                            season.isActive
                                                ? "border-green-300 bg-green-50"
                                                : "border-gray-200 hover:border-blue-300"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between mb-3">
                                            <h3 className="text-lg font-semibold text-gray-900">{season.name}</h3>
                                            <span
                                                className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                                    season.isActive
                                                        ? "bg-green-100 text-green-800"
                                                        : season.isCompleted
                                                        ? "bg-gray-100 text-gray-800"
                                                        : "bg-yellow-100 text-yellow-800"
                                                }`}
                                            >
                                                {season.isActive ? "Active" : season.isCompleted ? "Completed" : "Inactive"}
                                            </span>
                                        </div>
                                        <div className="space-y-2 text-sm mb-4">
                                            <div className="flex items-center gap-2 text-gray-600">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span>
                                                    {new Date(season.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - {new Date(season.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 text-gray-600">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                </svg>
                                                <span>{season._count?.shares || 0} shares</span>
                                            </div>
                                        </div>
                                        {!season.isActive && (
                                            <button
                                                onClick={() => openActivateModal(season)}
                                                className="w-full px-4 py-2 text-sm bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors"
                                            >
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
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">Create New Season</h3>
                                    <button
                                        onClick={() => {
                                            setShowCreateSeasonModal(false)
                                            setError("")
                                        }}
                                        className="text-gray-400 hover:text-gray-600"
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
                                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Season Name
                                        </label>
                                        <input
                                            type="text"
                                            value={seasonName}
                                            onChange={(e) => setSeasonName(e.target.value)}
                                            placeholder="e.g., Season 2025-2026"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Year
                                        </label>
                                        <input
                                            type="number"
                                            value={seasonYear}
                                            onChange={(e) => setSeasonYear(parseInt(e.target.value) || new Date().getFullYear())}
                                            min={2020}
                                            max={2050}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Start Month
                                            </label>
                                            <select
                                                value={startMonth}
                                                onChange={(e) => setStartMonth(parseInt(e.target.value))}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                                            >
                                                {months.map((month) => (
                                                    <option key={month.value} value={month.value}>
                                                        {month.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                End Month
                                            </label>
                                            <select
                                                value={endMonth}
                                                onChange={(e) => setEndMonth(parseInt(e.target.value))}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900 bg-white"
                                            >
                                                {months.map((month) => (
                                                    <option key={month.value} value={month.value}>
                                                        {month.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                        <p className="text-sm text-blue-800">
                                            <strong>Preview:</strong> {seasonName || "Season Name"} will run from{" "}
                                            {months.find(m => m.value === startMonth)?.label} {seasonYear} to{" "}
                                            {months.find(m => m.value === endMonth)?.label} {endMonth < startMonth ? seasonYear + 1 : seasonYear}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-3 justify-end mt-6">
                                    <button
                                        onClick={() => {
                                            setShowCreateSeasonModal(false)
                                            setError("")
                                        }}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleCreateSeason}
                                        className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors"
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
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">Activate Season</h3>
                                    <button
                                        onClick={() => {
                                            setShowActivateModal(false)
                                            setSeasonToActivate(null)
                                            setError("")
                                        }}
                                        className="text-gray-400 hover:text-gray-600"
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
                                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                                        {error}
                                    </div>
                                )}

                                <div className="mb-6">
                                    <p className="text-gray-700 mb-4">
                                        Are you sure you want to activate <strong>{seasonToActivate.name}</strong>?
                                    </p>

                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                        <h4 className="font-semibold text-blue-900 mb-2">Season Details:</h4>
                                        <ul className="text-sm text-blue-800 space-y-1">
                                            <li>
                                                • Period: {new Date(seasonToActivate.startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} - {new Date(seasonToActivate.endDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                            </li>
                                            <li>• Shares: {seasonToActivate._count?.shares || 0}</li>
                                        </ul>
                                    </div>

                                    {activeSeason && (
                                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                            <p className="text-sm text-yellow-800">
                                                <strong>Note:</strong> This will deactivate the currently active season:{" "}
                                                <strong>{activeSeason.name}</strong>
                                            </p>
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
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleActivateSeason}
                                        className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454] transition-colors"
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
