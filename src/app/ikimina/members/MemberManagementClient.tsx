"use client"

import { useState, useEffect } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import CurrentCycleWeekBanner from "@/components/CurrentCycleWeekBanner"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { MemberRole, getAllRoles, getRoleDisplayName } from "@/lib/permissions"
import { AddMemberModal, EditMemberModal, ViewMemberModal } from "@/components/IKIMINA/members"

interface Share {
  id: string
  shareNumber: number
  isActive: boolean
  isPaid: boolean
}

interface Member {
  id: string
  fullName: string
  email: string | null
  phone: string
  nid: string | null
  pid: string | null
  address: string | null
  role: MemberRole
  isActive: boolean
  isSuspended: boolean
  joinedAt: string
  ikimina: {
    id: string
    name: string
    location: string
  }
  shares: Share[]
  _count: {
    loans: number
    penalties: number
  }
}

export default function MemberManagementClient() {
  const [members, setMembers] = useState<Member[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)

  // Form state
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [nid, setNid] = useState("")
  const [pid, setPid] = useState("")
  const [address, setAddress] = useState("")
  const [role, setRole] = useState<MemberRole>("MEMBER")

  // Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  useEffect(() => {
    fetchMembers()
  }, [])

  const fetchMembers = async () => {
    try {
      setIsLoading(true)
      setError("")

      const response = await fetch("/api/members")
      if (!response.ok) throw new Error("Failed to fetch members")

      const data = await response.json()
      setMembers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFullName("")
    setEmail("")
    setPhone("")
    setNid("")
    setPid("")
    setAddress("")
    setRole("MEMBER")
    setError("")
  }

  const handleAddMember = async () => {
    try {
      setError("")
      setSuccessMessage("")

      if (!fullName || !phone) {
        setError("Full name and phone are required")
        return
      }

      const response = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: email || null,
          phone,
          nid: nid || null,
          pid: pid || null,
          address: address || null,
          role,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to add member")
      }

      setSuccessMessage("Member added successfully")
      setShowAddModal(false)
      resetForm()
      fetchMembers()
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    }
  }

  const handleEditMember = async () => {
    if (!selectedMember) return

    try {
      setError("")
      setSuccessMessage("")

      if (!fullName || !phone) {
        setError("Full name and phone are required")
        return
      }

      const response = await fetch(`/api/members/${selectedMember.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: email || null,
          phone,
          nid: nid || null,
          pid: pid || null,
          address: address || null,
          role,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update member")
      }

      setSuccessMessage("Member updated successfully")
      setShowEditModal(false)
      setSelectedMember(null)
      resetForm()
      fetchMembers()
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    }
  }

  const handleToggleStatus = async (member: Member) => {
    try {
      const response = await fetch(`/api/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle-status" }),
      })

      if (!response.ok) throw new Error("Failed to update member status")

      setSuccessMessage(
        `Member ${member.isActive ? "deactivated" : "activated"} successfully`
      )
      fetchMembers()
      setTimeout(() => setSuccessMessage(""), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    }
  }

  const openEditModal = (member: Member) => {
    setSelectedMember(member)
    setFullName(member.fullName)
    setEmail(member.email || "")
    setPhone(member.phone)
    setNid(member.nid || "")
    setPid(member.pid || "")
    setAddress(member.address || "")
    setRole(member.role || "MEMBER")
    setShowEditModal(true)
  }

  const openViewModal = (member: Member) => {
    setSelectedMember(member)
    setShowViewModal(true)
  }

  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      member.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.phone.includes(searchQuery) ||
      (member.email && member.email.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesStatus =
      statusFilter === "" ||
      (statusFilter === "active" && member.isActive) ||
      (statusFilter === "inactive" && !member.isActive)

    return matchesSearch && matchesStatus
  })

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Hero Header with Cycle/Week Info */}
        <div className="bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded-2xl shadow-xl p-6 sm:p-8 mb-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Member Management</h1>
              <p className="text-gray-100">Manage your IKIMINA members and track their activities</p>
              <div className="flex flex-wrap gap-3 mt-4">
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-white">
                  <div className="text-xs font-medium opacity-90">Total Members</div>
                  <div className="text-2xl font-bold">{members.length}</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-white">
                  <div className="text-xs font-medium opacity-90">Active</div>
                  <div className="text-2xl font-bold">{members.filter(m => m.isActive).length}</div>
                </div>
              </div>
            </div>
            
            {/* Cycle and Week Info */}
            <div className="flex flex-col sm:flex-row gap-4 lg:min-w-[320px]">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 flex-1">
                <div className="text-white/80 text-xs font-semibold mb-1">Current Cycle</div>
                <div className="text-white text-xl font-bold mb-1">Cycle #2</div>
                <div className="text-white/90 text-sm">Dec 13 - Dec 12, 2026</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 flex-1">
                <div className="text-white/80 text-xs font-semibold mb-1">Current Week</div>
                <div className="text-white text-xl font-bold mb-1">Week 9</div>
                <div className="text-white/90 text-sm">Feb 3 - Feb 9</div>
              </div>
            </div>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-green-500 text-green-800 px-6 py-4 rounded-lg shadow-md flex items-center gap-3">
            <svg className="w-6 h-6 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* Error Message */}
        {error && !showAddModal && !showEditModal && (
          <div className="mb-6 bg-gradient-to-r from-red-50 to-pink-50 border-l-4 border-red-500 text-red-800 px-6 py-4 rounded-lg shadow-md flex items-center gap-3">
            <svg className="w-6 h-6 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Filters and Actions */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-5 mb-6">
          <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              {/* Search */}
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-sm text-gray-900 bg-white transition-all"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-500 focus:border-transparent outline-none text-sm text-gray-900 bg-white transition-all min-w-[140px]"
              >
                <option value="">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            {/* Add Member Button */}
            <button
              onClick={() => {
                resetForm()
                setShowAddModal(true)
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 whitespace-nowrap font-medium"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Member
            </button>
          </div>
          
          {/* Quick Stats */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="text-sm text-gray-600">
              Showing <span className="font-semibold text-gray-900">{filteredMembers.length}</span> of <span className="font-semibold text-gray-900">{members.length}</span> members
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex flex-col justify-center items-center py-16 bg-white rounded-2xl shadow-xl border border-gray-100">
            <svg className="animate-spin h-12 w-12 text-gray-600 mb-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-gray-600 font-medium">Loading members...</p>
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
                        Member
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Shares
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Stats
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-16 text-center">
                          <div className="flex flex-col items-center">
                            <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <p className="text-gray-500 font-medium text-lg">No members found</p>
                            <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((member) => (
                        <tr key={member.id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                                {member.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-semibold text-gray-900">{member.fullName}</div>
                                {member.nid && (
                                  <div className="text-xs text-gray-500">ID: {member.nid}</div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex items-center gap-2 text-gray-900">
                              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              {member.phone}
                            </div>
                            {member.email && (
                              <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                {member.email}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {member.shares.slice(0, 3).map((share) => (
                                <span key={share.id} className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-lg ${
                                  share.isActive ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                                }`}>
                                  #{share.shareNumber}
                                  {share.isPaid && <svg className="w-3 h-3 ml-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                                </span>
                              ))}
                              {member.shares.length > 3 && (
                                <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-lg bg-gray-200 text-gray-700">
                                  +{member.shares.length - 3}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-3">
                              <div className="text-center">
                                <div className="text-xs text-gray-500">Loans</div>
                                <div className="text-sm font-bold text-gray-900">{member._count.loans}</div>
                              </div>
                              <div className="text-center">
                                <div className="text-xs text-gray-500">Penalties</div>
                                <div className="text-sm font-bold text-gray-900">{member._count.penalties}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full ${
                              member.isActive
                                ? "bg-gradient-to-r from-green-400 to-emerald-500 text-white shadow-md"
                                : "bg-gradient-to-r from-red-400 to-pink-500 text-white shadow-md"
                            }`}>
                              <div className={`w-2 h-2 rounded-full ${member.isActive ? "bg-white" : "bg-white"} animate-pulse`}></div>
                              {member.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {new Date(member.joinedAt).toLocaleDateString('en-US', { 
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => openViewModal(member)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="View Details"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => openEditModal(member)}
                                className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                title="Edit"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleToggleStatus(member)}
                                className={`p-2 rounded-lg transition-colors ${
                                  member.isActive
                                    ? "text-red-600 hover:bg-red-50"
                                    : "text-green-600 hover:bg-green-50"
                                }`}
                                title={member.isActive ? "Deactivate" : "Activate"}
                              >
                                {member.isActive ? (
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
              {filteredMembers.length === 0 ? (
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 text-center text-gray-500">
                  No members found
                </div>
              ) : (
                filteredMembers.map((member) => (
                  <div
                    key={member.id}
                    className="bg-white rounded-lg shadow-md border border-gray-200 p-4"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{member.fullName}</h3>
                        <p className="text-sm text-gray-600">{member.phone}</p>
                        {member.email && (
                          <p className="text-xs text-gray-500">{member.email}</p>
                        )}
                      </div>
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          member.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {member.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="space-y-2 text-sm mb-3">
                      <div>
                        <span className="font-medium text-gray-700">Shares:</span>{" "}
                        <span className="text-gray-900">
                          {member.shares.length} (#{member.shares.map((s) => s.shareNumber).join(", #")})
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Joined:</span>{" "}
                        <span className="text-gray-900">
                          {new Date(member.joinedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => openViewModal(member)}
                        className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                      >
                        View
                      </button>
                      <button
                        onClick={() => openEditModal(member)}
                        className="flex-1 px-3 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleToggleStatus(member)}
                        className={`flex-1 px-3 py-2 rounded-lg text-sm text-white ${
                          member.isActive
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-green-600 hover:bg-green-700"
                        }`}
                      >
                        {member.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* Add Member Modal */}
        <AddMemberModal
          showModal={showAddModal}
          onClose={() => {
            setShowAddModal(false)
            resetForm()
          }}
          fullName={fullName}
          setFullName={setFullName}
          email={email}
          setEmail={setEmail}
          phone={phone}
          setPhone={setPhone}
          nid={nid}
          setNid={setNid}
          pid={pid}
          setPid={setPid}
          address={address}
          setAddress={setAddress}
          role={role}
          setRole={setRole}
          error={error}
          onSubmit={handleAddMember}
        />

        {/* Edit Member Modal */}
        <EditMemberModal
          showModal={showEditModal}
          onClose={() => {
            setShowEditModal(false)
            setSelectedMember(null)
            resetForm()
          }}
          fullName={fullName}
          setFullName={setFullName}
          email={email}
          setEmail={setEmail}
          phone={phone}
          setPhone={setPhone}
          nid={nid}
          setNid={setNid}
          pid={pid}
          setPid={setPid}
          address={address}
          setAddress={setAddress}
          role={role}
          setRole={setRole}
          error={error}
          onSubmit={handleEditMember}
        />

        {/* View Member Modal */}
        <ViewMemberModal
          showModal={showViewModal}
          onClose={() => {
            setShowViewModal(false)
            setSelectedMember(null)
          }}
          member={selectedMember}
        />
      </div>
    </DashboardLayout>
  )
}
