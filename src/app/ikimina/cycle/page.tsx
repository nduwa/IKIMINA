"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import CurrentCycleWeekBanner from "@/components/CurrentCycleWeekBanner"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"

interface Cycle {
  id: string
  cycleNumber: number
  name: string | null
  startDate: string
  endDate: string
  isActive: boolean
  totalWeeks: number | null
  totalMonths: number | null
  bankBalance: number
  createdAt: string
  updatedAt: string
  _count?: {
    payouts: number
    weeks: number
    contributions: number
  }
}

interface IkiminaSettings {
  id: string
  name: string
  cycleFrequency: "WEEKLY" | "MONTHLY"
  contributionAmount: number
  defaultPayoutAmount: number
}

export default function CycleSettingsPage() {
  const { data: session, status } = useSession()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [settings, setSettings] = useState<IkiminaSettings | null>(null)
  const [activeCycle, setActiveCycle] = useState<Cycle | null>(null)
  
  // New cycle form
  const [showNewCycleModal, setShowNewCycleModal] = useState(false)
  const [newCycleName, setNewCycleName] = useState("")
  const [newCycleStartDate, setNewCycleStartDate] = useState("")
  const [newCycleEndDate, setNewCycleEndDate] = useState("")
  const [newCycleTotalWeeks, setNewCycleTotalWeeks] = useState<number>(0)
  const [newCycleTotalMonths, setNewCycleTotalMonths] = useState<number>(0)
  
  // Edit cycle form
  const [showEditCycleModal, setShowEditCycleModal] = useState(false)
  const [editingCycle, setEditingCycle] = useState<Cycle | null>(null)
  const [editName, setEditName] = useState("")
  const [editStartDate, setEditStartDate] = useState("")
  const [editEndDate, setEditEndDate] = useState("")
  const [editTotalWeeks, setEditTotalWeeks] = useState<number>(0)
  const [editTotalMonths, setEditTotalMonths] = useState<number>(0)

  useEffect(() => {
    if (session?.user?.ikiminaId) {
      fetchData()
    }
  }, [session?.user?.ikiminaId])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      const [cyclesRes, settingsRes] = await Promise.all([
        fetch(`/api/cycles?ikiminaId=${session?.user?.ikiminaId}`),
        fetch(`/api/ikimina/${session?.user?.ikiminaId}`),
      ])
      
      if (cyclesRes.ok) {
        const data = await cyclesRes.json()
        setCycles(data)
        const active = data.find((c: Cycle) => c.isActive)
        setActiveCycle(active || null)
      }

      if (settingsRes.ok) {
        const data = await settingsRes.json()
        setSettings(data)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCycle = async () => {
    try {
      if (!newCycleStartDate || !newCycleEndDate) {
        showError("Start and end dates are required")
        return
      }

      setSaving(true)

      const response = await fetch("/api/cycles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ikiminaId: session?.user?.ikiminaId,
          name: newCycleName || undefined,
          startDate: newCycleStartDate,
          endDate: newCycleEndDate,
          totalWeeks: newCycleTotalWeeks || undefined,
          totalMonths: newCycleTotalMonths || undefined,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create cycle")
      }

      showSuccess("Cycle created successfully")
      setShowNewCycleModal(false)
      resetNewCycleForm()
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateCycle = async () => {
    try {
      if (!editingCycle) return
      
      if (!editStartDate || !editEndDate) {
        showError("Start and end dates are required")
        return
      }

      setSaving(true)

      const response = await fetch(`/api/cycles/${editingCycle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName || undefined,
          startDate: editStartDate,
          endDate: editEndDate,
          totalWeeks: editTotalWeeks || undefined,
          totalMonths: editTotalMonths || undefined,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to update cycle")
      }

      showSuccess("Cycle updated successfully")
      setShowEditCycleModal(false)
      setEditingCycle(null)
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleActivateCycle = async (cycleId: string) => {
    try {
      if (!confirm("Are you sure you want to activate this cycle? The current active cycle will be deactivated.")) {
        return
      }

      setSaving(true)

      const response = await fetch(`/api/cycles/${cycleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to activate cycle")
      }

      showSuccess("Cycle activated successfully")
      fetchData()
    } catch (error: any) {
      showError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const openEditModal = (cycle: Cycle) => {
    setEditingCycle(cycle)
    setEditName(cycle.name || "")
    setEditStartDate(cycle.startDate.split("T")[0])
    setEditEndDate(cycle.endDate.split("T")[0])
    setEditTotalWeeks(cycle.totalWeeks || 0)
    setEditTotalMonths(cycle.totalMonths || 0)
    setShowEditCycleModal(true)
  }

  const resetNewCycleForm = () => {
    setNewCycleName("")
    setNewCycleStartDate("")
    setNewCycleEndDate("")
    setNewCycleTotalWeeks(0)
    setNewCycleTotalMonths(0)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (status === "loading" || loading) {
    return (
      <DashboardLayout menuItems={ikiminaMenuItems}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <CurrentCycleWeekBanner />
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Cycle Settings
          </h1>
          <p className="text-gray-600 mt-1">
            Configure cycle dates and periods. The cycle period replaces the fixed season.
          </p>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">About Cycle Configuration</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Start and end dates can be flexibly configured (not fixed to specific months)</li>
                <li>Week calculation follows Tuesday to Monday (7 full days)</li>
                <li>Cycle frequency: <span className="font-medium">{settings?.cycleFrequency || "WEEKLY"}</span></li>
                <li>Only one cycle can be active at a time</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Active Cycle Summary */}
        {activeCycle && (
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 mb-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs font-medium">ACTIVE</span>
                  <span className="text-lg font-bold">
                    Cycle {activeCycle.cycleNumber}
                    {activeCycle.name && ` - ${activeCycle.name}`}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  <div>
                    <div className="text-indigo-200 text-xs">Start Date</div>
                    <div className="font-semibold">{formatDate(activeCycle.startDate)}</div>
                  </div>
                  <div>
                    <div className="text-indigo-200 text-xs">End Date</div>
                    <div className="font-semibold">{formatDate(activeCycle.endDate)}</div>
                  </div>
                  <div>
                    <div className="text-indigo-200 text-xs">Total Weeks</div>
                    <div className="font-semibold">{activeCycle.totalWeeks || "Auto"}</div>
                  </div>
                  <div>
                    <div className="text-indigo-200 text-xs">Bank Balance</div>
                    <div className="font-semibold">{activeCycle.bankBalance.toLocaleString()} RWF</div>
                  </div>
                </div>
              </div>
              <button
                onClick={() => openEditModal(activeCycle)}
                className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              >
                Edit
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold text-gray-900">All Cycles</h2>
          <button
            onClick={() => setShowNewCycleModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium rounded-lg hover:from-indigo-700 hover:to-purple-700 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Cycle
          </button>
        </div>

        {/* Cycles Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Cycle</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Start Date</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">End Date</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Weeks</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {cycles.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      No cycles found. Create your first cycle to get started.
                    </td>
                  </tr>
                ) : (
                  cycles.map((cycle) => (
                    <tr key={cycle.id} className={`hover:bg-gray-50 ${cycle.isActive ? "bg-indigo-50" : ""}`}>
                      <td className="px-6 py-4">
                        <span className="text-lg font-bold text-indigo-700">#{cycle.cycleNumber}</span>
                      </td>
                      <td className="px-6 py-4 text-gray-900">
                        {cycle.name || "-"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {formatDate(cycle.startDate)}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {formatDate(cycle.endDate)}
                      </td>
                      <td className="px-6 py-4 text-center font-medium text-gray-900">
                        {cycle.totalWeeks || "-"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                          cycle.isActive 
                            ? "bg-green-100 text-green-800" 
                            : "bg-gray-100 text-gray-600"
                        }`}>
                          {cycle.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => openEditModal(cycle)}
                            className="px-3 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            Edit
                          </button>
                          {!cycle.isActive && (
                            <button
                              onClick={() => handleActivateCycle(cycle.id)}
                              disabled={saving}
                              className="px-3 py-1 text-sm font-medium text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* New Cycle Modal */}
        {showNewCycleModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Create New Cycle</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cycle Name (optional)
                  </label>
                  <input
                    type="text"
                    value={newCycleName}
                    onChange={(e) => setNewCycleName(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., Year 2025 Cycle"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={newCycleStartDate}
                      onChange={(e) => setNewCycleStartDate(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={newCycleEndDate}
                      onChange={(e) => setNewCycleEndDate(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total Weeks (optional)
                    </label>
                    <input
                      type="number"
                      value={newCycleTotalWeeks || ""}
                      onChange={(e) => setNewCycleTotalWeeks(Number(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Auto-calculate"
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total Months (optional)
                    </label>
                    <input
                      type="number"
                      value={newCycleTotalMonths || ""}
                      onChange={(e) => setNewCycleTotalMonths(Number(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Auto-calculate"
                      min="1"
                    />
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
                  <p className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Cycle number will be auto-assigned. Weeks run Tuesday to Monday.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowNewCycleModal(false)
                    resetNewCycleForm()
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateCycle}
                  disabled={saving}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium rounded-lg hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Cycle"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Cycle Modal */}
        {showEditCycleModal && editingCycle && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Edit Cycle #{editingCycle.cycleNumber}
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cycle Name (optional)
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., Year 2025 Cycle"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={editEndDate}
                      onChange={(e) => setEditEndDate(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total Weeks
                    </label>
                    <input
                      type="number"
                      value={editTotalWeeks || ""}
                      onChange={(e) => setEditTotalWeeks(Number(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Auto-calculate"
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total Months
                    </label>
                    <input
                      type="number"
                      value={editTotalMonths || ""}
                      onChange={(e) => setEditTotalMonths(Number(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Auto-calculate"
                      min="1"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowEditCycleModal(false)
                    setEditingCycle(null)
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateCycle}
                  disabled={saving}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium rounded-lg hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
