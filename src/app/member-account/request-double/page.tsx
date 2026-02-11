"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

interface Share {
  id: string
  shareNumber: number
  hasDoublePurchase: boolean
  isPaidOut: boolean
}

export default function RequestDoublePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [shares, setShares] = useState<Share[]>([])
  const [payoutAmount, setPayoutAmount] = useState(0)
  const [selectedShareIds, setSelectedShareIds] = useState<string[]>([])
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [memberName, setMemberName] = useState("")
  const [memberEmail, setMemberEmail] = useState("")

  useEffect(() => {
    const token = localStorage.getItem("memberToken")
    
    if (!token) {
      router.push("/login")
      return
    }

    fetchData(token)
  }, [router])

  const fetchData = async (token: string) => {
    try {
      const memberId = localStorage.getItem("memberId")
      const ikiminaId = localStorage.getItem("ikiminaId")

      // Fetch member profile and update info
      const profileRes = await fetch(
        `/api/member-portal/profile?memberId=${memberId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (profileRes.ok) {
        const profile = await profileRes.json()
        setMemberName(profile.fullName)
        setMemberEmail(profile.email || "")
        // Update localStorage with latest info
        localStorage.setItem("memberName", profile.fullName)
        localStorage.setItem("ikiminaName", profile.ikiminaName)
      }

      // Fetch member's shares
      const sharesRes = await fetch(
        `/api/member-portal/shares?memberId=${memberId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (sharesRes.ok) {
        const sharesData = await sharesRes.json()
        setShares(sharesData.shares || [])
      }

      // Fetch payout amount from settings
      const payoutRes = await fetch(
        `/api/ikimina/${ikiminaId}/payout-amount`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (payoutRes.ok) {
        const payoutData = await payoutRes.json()
        setPayoutAmount(payoutData.amount || 0)
      }
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleToggleShare = (shareId: string, isPaidOut: boolean, hasDoublePurchase: boolean) => {
    // Don't allow selecting paid out or shares with existing double purchase
    if (isPaidOut || hasDoublePurchase) return
    
    setSelectedShareIds(prev => 
      prev.includes(shareId) 
        ? prev.filter(id => id !== shareId)
        : [...prev, shareId]
    )
  }

  const handleSelectAll = () => {
    if (selectedShareIds.length === availableShares.length) {
      setSelectedShareIds([])
    } else {
      setSelectedShareIds(availableShares.map(s => s.id))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (selectedShareIds.length === 0) {
      setError("Please select at least one share")
      return
    }

    setSubmitting(true)

    try {
      const token = localStorage.getItem("memberToken")
      const response = await fetch("/api/member-portal/double-purchases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shareIds: selectedShareIds,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit request")
      }

      setSuccess(`Double purchase request submitted successfully for ${selectedShareIds.length} share(s)!`)
      setSelectedShareIds([])
      
      // Refresh shares list
      const storedToken = localStorage.getItem("memberToken")
      if (storedToken) {
        fetchData(storedToken)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit request")
    } finally {
      setSubmitting(false)
    }
  }

  // Show all shares, but we'll disable paid out and those with double purchase
  const availableShares = shares.filter((s) => !s.hasDoublePurchase && !s.isPaidOut)
  const allShares = shares // Keep all shares for display

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/member-account/dashboard"
            className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-semibold transition-colors group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 transform group-hover:-translate-x-1 transition-transform"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
                clipRule="evenodd"
              />
            </svg>
            Back to Dashboard
          </Link>
        </div>

        {/* Form Card */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 md:p-10 border border-gray-200">
          {/* Header with Icon */}
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Request Double Purchase
              </h1>
              <p className="text-gray-600 mt-1">
                Welcome, <span className="font-semibold text-gray-800">{memberName}</span>
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-6 bg-gradient-to-r from-red-50 to-rose-50 border-l-4 border-red-500 text-red-700 px-6 py-4 rounded-xl shadow-md flex items-start gap-3">
              <svg className="w-6 h-6 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-medium">{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-green-500 text-green-700 px-6 py-4 rounded-xl shadow-md flex items-start gap-3">
              <svg className="w-6 h-6 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-medium">{success}</span>
            </div>
          )}

          {allShares.length === 0 ? (
            <div className="text-center py-12">
              <div className="mb-6">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-24 w-24 mx-auto text-gray-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M20 12H4"
                  />
                </svg>
              </div>
              <p className="text-gray-600 text-lg font-semibold mb-3">No shares available for double purchase</p>
              <div className="text-gray-500 text-sm max-w-md mx-auto space-y-2">
                <p className="font-medium">Shares are not available if they:</p>
                <ul className="text-left list-disc list-inside space-y-1">
                  <li>Already have a pending or approved double purchase request</li>
                  <li>Have been paid out (completed payout cycle)</li>
                  <li>Don't meet the requirements for double purchase</li>
                </ul>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Share Selection */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-bold text-gray-700">
                    Select Shares ({selectedShareIds.length} selected)
                  </label>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                  >
                    {selectedShareIds.length === availableShares.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {allShares.map((share) => {
                    const isDisabled = share.isPaidOut || share.hasDoublePurchase
                    const isSelected = selectedShareIds.includes(share.id)
                    
                    return (
                      <label
                        key={share.id}
                        className={`relative flex flex-col items-center justify-center p-4 border-2 rounded-xl transition-all ${
                          isDisabled
                            ? "border-gray-300 bg-gray-100 cursor-not-allowed opacity-60"
                            : isSelected
                            ? "border-indigo-500 bg-gradient-to-r from-indigo-50 to-purple-50 shadow-md cursor-pointer"
                            : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50 cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleShare(share.id, share.isPaidOut, share.hasDoublePurchase)}
                            disabled={isDisabled}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 rounded mr-2 disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                          <span className={`font-bold ${
                            isDisabled ? "text-gray-500" : "text-gray-900"
                          }`}>#{share.shareNumber}</span>
                        </div>
                        {share.isPaidOut && (
                          <span className="mt-2 text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded-full border border-red-200">
                            Paid Out
                          </span>
                        )}
                        {share.hasDoublePurchase && !share.isPaidOut && (
                          <span className="mt-2 text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-1 rounded-full border border-orange-200">
                            Requested
                          </span>
                        )}
                      </label>
                    )
                  })}
                </div>
                {allShares.some(s => s.isPaidOut) && (
                  <div className="mt-4 bg-amber-50 border-l-4 border-amber-500 p-4 rounded-lg">
                    <div className="flex items-start gap-2">
                      <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <div>
                        <p className="text-sm font-semibold text-amber-800">Paid Out Shares Cannot Be Selected</p>
                        <p className="text-xs text-amber-700 mt-1">Shares that have been paid out are displayed but disabled. They cannot be selected for double purchase requests.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Payout Amount Display */}
              {payoutAmount > 0 && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border-2 border-blue-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 font-medium mb-1">Base Payout Amount (per share)</p>
                      <p className="text-3xl font-bold text-blue-600">{payoutAmount.toLocaleString()} <span className="text-xl">RWF</span></p>
                      <p className="text-xs text-gray-500 mt-2">This is your current payout rate per share</p>
                    </div>
                    <div className="p-4 bg-blue-100 rounded-full">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                </div>
              )}

              {/* Info Box */}
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-l-4 border-indigo-500 rounded-xl p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-indigo-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <h4 className="font-bold text-indigo-900 mb-3 text-lg">Important Information</h4>
                    <ul className="text-sm text-indigo-800 space-y-2">
                      <li className="flex items-start gap-2">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>You must have no unpaid penalties to request a double purchase</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>Double purchase requests require approval from administrators</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>The double rate will be determined and assigned upon approval</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>Payment of the approved amount is required to activate the double purchase</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>Your final payout will include the base amount plus the approved double rate</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting || selectedShareIds.length === 0}
                className={`w-full py-4 px-6 text-white font-bold rounded-xl transition-all transform text-lg shadow-lg ${
                  submitting || selectedShareIds.length === 0
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 hover:scale-105 hover:shadow-2xl"
                }`}
              >
                {submitting ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Submitting...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Submit Request for {selectedShareIds.length} {selectedShareIds.length === 1 ? 'Share' : 'Shares'}
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
