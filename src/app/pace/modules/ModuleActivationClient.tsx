"use client"

import { useState, useEffect } from "react"
import DashboardLayout from "@/components/DashboardLayout"

interface ModuleStatus {
  moduleName: string
  isActive: boolean
  activatedAt?: string
}

interface IKIMINAModule {
  id: string
  name: string
  location: string
  modules: ModuleStatus[]
}

const AVAILABLE_MODULES = [
  { name: "CONTRIBUTIONS", label: "Contributions Management", description: "Track member contributions and cycles" },
  { name: "LOANS", label: "Loan Management", description: "Manage loan requests and repayments" },
  { name: "PAYOUTS", label: "Payout Management", description: "Handle payout distributions and rotations" },
  { name: "DOUBLE_PURCHASE", label: "Double Purchase", description: "Manage double purchase requests" },
  { name: "PENALTIES", label: "Penalty Management", description: "Track and manage penalties" },
  { name: "REPORTS", label: "Reports & Analytics", description: "Generate financial reports and analytics" },
]

export default function ModuleActivationClient() {
  const [ikiminaGroups, setIkiminaGroups] = useState<IKIMINAModule[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [selectedIkiminaId, setSelectedIkiminaId] = useState<string>("")

  useEffect(() => {
    fetchModules()
  }, [])

  useEffect(() => {
    // Auto-select first IKIMINA when data loads
    if (ikiminaGroups.length > 0 && !selectedIkiminaId) {
      setSelectedIkiminaId(ikiminaGroups[0].id)
    }
  }, [ikiminaGroups, selectedIkiminaId])

  const fetchModules = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/modules")
      if (!response.ok) throw new Error("Failed to fetch modules")
      const data = await response.json()
      setIkiminaGroups(data)
    } catch (err) {
      console.error("Error fetching modules:", err)
      setError("Failed to load module configurations")
    } finally {
      setIsLoading(false)
    }
  }

  const toggleModule = async (ikiminaId: string, moduleName: string, currentStatus: boolean) => {
    try {
      const response = await fetch("/api/modules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ikiminaId,
          moduleName,
          isActive: !currentStatus,
        }),
      })

      if (!response.ok) throw new Error("Failed to update module")

      setSuccessMessage(`Module ${!currentStatus ? "activated" : "deactivated"} successfully`)
      fetchModules()
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      console.error("Error updating module:", err)
      setError("Failed to update module status")
      setTimeout(() => setError(""), 3000)
    }
  }

  const activateAllModules = async (ikiminaId: string) => {
    try {
      const response = await fetch("/api/modules/activate-all", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ikiminaId }),
      })

      if (!response.ok) throw new Error("Failed to activate all modules")

      setSuccessMessage("All modules activated successfully")
      fetchModules()
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      console.error("Error activating all modules:", err)
      setError("Failed to activate all modules")
      setTimeout(() => setError(""), 3000)
    }
  }

  return (
    <DashboardLayout>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Module Activation</h1>
          <p className="text-gray-600">Activate or deactivate modules for IKIMINA groups</p>
        </div>

        {/* Success/Error Messages */}
        {successMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <svg className="animate-spin h-8 w-8 text-[#0B2C4D]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          </div>
        ) : ikiminaGroups.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <p className="text-gray-500 mb-4">No IKIMINA groups found</p>
            <a
              href="/pace/ikimina"
              className="inline-block px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#083454]"
            >
              Create IKIMINA
            </a>
          </div>
        ) : (
          <>
            {/* IKIMINA Selector */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4 mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select IKIMINA Group
              </label>
              <select
                value={selectedIkiminaId}
                onChange={(e) => setSelectedIkiminaId(e.target.value)}
                className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent outline-none text-gray-900"
              >
                {ikiminaGroups.map((ikimina) => (
                  <option key={ikimina.id} value={ikimina.id}>
                    {ikimina.name} - {ikimina.location}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected IKIMINA Modules */}
            {selectedIkiminaId && (() => {
              const selectedIkimina = ikiminaGroups.find((g) => g.id === selectedIkiminaId)
              if (!selectedIkimina) return null

              return (
                <div className="bg-white rounded-lg shadow-md border border-gray-200">
                  {/* IKIMINA Header */}
                  <div className="p-4 md:p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg md:text-xl font-semibold text-gray-900">
                        {selectedIkimina.name}
                      </h3>
                      <p className="text-sm text-gray-500">{selectedIkimina.location}</p>
                    </div>
                    <button
                      onClick={() => activateAllModules(selectedIkimina.id)}
                      className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Activate All Modules
                    </button>
                  </div>

                  {/* Modules Grid */}
                  <div className="p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {AVAILABLE_MODULES.map((module) => {
                      const moduleStatus = selectedIkimina.modules.find((m) => m.moduleName === module.name)
                      const isActive = moduleStatus?.isActive || false

                      return (
                        <div
                          key={module.name}
                          className={`p-4 rounded-lg border-2 transition-all ${
                            isActive
                              ? "border-green-500 bg-green-50"
                              : "border-gray-200 bg-gray-50"
                          }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1 pr-2">
                              <h4 className="font-semibold text-gray-900 text-sm">{module.label}</h4>
                              <p className="text-xs text-gray-600 mt-1">{module.description}</p>
                            </div>
                            <button
                              onClick={() => toggleModule(selectedIkimina.id, module.name, isActive)}
                              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0B2C4D] focus:ring-offset-2 ${
                                isActive ? "bg-green-600" : "bg-gray-300"
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                  isActive ? "translate-x-5" : "translate-x-0"
                                }`}
                              />
                            </button>
                          </div>
                          {moduleStatus?.activatedAt && (
                            <p className="text-xs text-gray-500 mt-2">
                              Activated: {new Date(moduleStatus.activatedAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
