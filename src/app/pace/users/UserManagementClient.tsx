"use client"

import { useState, useEffect } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import { useSession } from "next-auth/react"

interface User {
  id: string
  email: string
  phone: string | null
  fullName: string
  nid: string | null
  pid: string | null
  role: string
  scope: string
  isActive: boolean
  createdAt: string
  ikiminaId: string | null
  ikimina: {
    id: string
    name: string
  } | null
}

interface IKIMINA {
  id: string
  name: string
  location: string
  isActive: boolean
}

export default function UserManagementClient() {
  const { data: session } = useSession()
  const [users, setUsers] = useState<User[]>([])
  const [ikiminas, setIkiminas] = useState<IKIMINA[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  
  // Search and filters
  const [searchTerm, setSearchTerm] = useState("")
  const [filterRole, setFilterRole] = useState("all")
  const [filterScope, setFilterScope] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  
  // Form data
  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    fullName: "",
    nid: "",
    pid: "",
    password: "",
    role: "IKIMINA_MEMBER",
    scope: "IKIMINA",
    ikiminaId: "",
  })

  useEffect(() => {
    fetchUsers()
    fetchIkiminas()
  }, [])

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      const res = await fetch("/api/users")
      const data = await res.json()
      
      if (!res.ok) throw new Error(data.error || "Failed to fetch users")
      
      setUsers(data.users)
      setError("")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchIkiminas = async () => {
    try {
      const res = await fetch("/api/ikimina")
      const data = await res.json()
      
      if (res.ok) {
        setIkiminas(data.filter((g: IKIMINA) => g.isActive))
      }
    } catch (err) {
      console.error("Failed to fetch IKIMINA groups:", err)
    }
  }

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccessMessage("")

    try {
      const payload = {
        ...formData,
        phone: formData.phone || null,
        nid: formData.nid || null,
        pid: formData.pid || null,
        ikiminaId: formData.scope === "IKIMINA" ? formData.ikiminaId : null,
      }

      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Failed to create user")

      setSuccessMessage("User created successfully!")
      setShowAddModal(false)
      setFormData({
        email: "",
        phone: "",
        fullName: "",
        nid: "",
        pid: "",
        password: "",
        role: "IKIMINA_MEMBER",
        scope: "IKIMINA",
        ikiminaId: "",
      })
      fetchUsers()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) return

    setError("")
    setSuccessMessage("")

    try {
      const payload = {
        fullName: formData.fullName,
        phone: formData.phone || null,
        nid: formData.nid || null,
        pid: formData.pid || null,
        role: formData.role,
        scope: formData.scope,
        ikiminaId: formData.scope === "IKIMINA" ? formData.ikiminaId : null,
      }

      const res = await fetch(`/api/users/${selectedUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Failed to update user")

      setSuccessMessage("User updated successfully!")
      setShowEditModal(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleToggleStatus = async (user: User) => {
    const action = user.isActive ? "deactivate" : "activate"
    if (!confirm(`Are you sure you want to ${action} ${user.fullName}?`)) return

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || `Failed to ${action} user`)

      setSuccessMessage(`User ${action}d successfully!`)
      fetchUsers()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const openEditModal = (user: User) => {
    setSelectedUser(user)
    setFormData({
      email: user.email,
      phone: user.phone || "",
      fullName: user.fullName,
      nid: user.nid || "",
      pid: user.pid || "",
      password: "",
      role: user.role,
      scope: user.scope,
      ikiminaId: user.ikiminaId || "",
    })
    setShowEditModal(true)
  }

  const openViewModal = (user: User) => {
    setSelectedUser(user)
    setShowViewModal(true)
  }

  // Filter users
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.phone && user.phone.includes(searchTerm))
    const matchesRole = filterRole === "all" || user.role === filterRole
    const matchesScope = filterScope === "all" || user.scope === filterScope
    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "active" && user.isActive) ||
      (filterStatus === "inactive" && !user.isActive)
    return matchesSearch && matchesRole && matchesScope && matchesStatus
  })

  const roleLabels: Record<string, string> = {
    SUPER_ADMIN: "Super Admin",
    PACE_ADMIN: "PACE Admin",
    IKIMINA_ADMIN: "IKIMINA Admin",
    IKIMINA_TREASURER: "IKIMINA Treasurer",
    IKIMINA_MEMBER: "IKIMINA Member",
  }

  const scopeColors: Record<string, string> = {
    PACE: "bg-purple-100 text-purple-800",
    IKIMINA: "bg-blue-100 text-blue-800",
  }

  return (
    <DashboardLayout>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8">
        <div className="max-w-8xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
              User & Role Management
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Manage user accounts, roles, and permissions
            </p>
          </div>

          {/* Messages */}
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          {successMessage && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              {successMessage}
            </div>
          )}

          {/* Action Bar */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Search */}
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by name, email, or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent outline-none text-gray-900"
                  />
                  <svg
                    className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap gap-2">
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-sm text-gray-900"
                >
                  <option value="all">All Roles</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                  <option value="PACE_ADMIN">PACE Admin</option>
                  <option value="IKIMINA_ADMIN">IKIMINA Admin</option>
                  <option value="IKIMINA_TREASURER">IKIMINA Treasurer</option>
                  <option value="IKIMINA_MEMBER">IKIMINA Member</option>
                </select>

                <select
                  value={filterScope}
                  onChange={(e) => setFilterScope(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-sm text-gray-900"
                >
                  <option value="all">All Scopes</option>
                  <option value="PACE">PACE</option>
                  <option value="IKIMINA">IKIMINA</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-sm text-gray-900"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#1e5a8e] transition text-sm font-medium"
                >
                  + Add User
                </button>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {isLoading ? (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="inline-block w-8 h-8 border-4 border-[#0B2C4D] border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-2 text-gray-600">Loading users...</p>
            </div>
          ) : (
            <>
              {/* Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow p-4">
                  <p className="text-sm text-gray-600">Total Users</p>
                  <p className="text-2xl font-bold text-[#0B2C4D]">{users.length}</p>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <p className="text-sm text-gray-600">Active Users</p>
                  <p className="text-2xl font-bold text-green-600">
                    {users.filter((u) => u.isActive).length}
                  </p>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <p className="text-sm text-gray-600">PACE Users</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {users.filter((u) => u.scope === "PACE").length}
                  </p>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <p className="text-sm text-gray-600">IKIMINA Users</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {users.filter((u) => u.scope === "IKIMINA").length}
                  </p>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block bg-white rounded-lg shadow overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Contact
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Scope
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          IKIMINA
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                            No users found
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user) => (
                          <tr key={user.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="w-10 h-10 bg-[#0B2C4D] rounded-full flex items-center justify-center flex-shrink-0">
                                  <span className="text-white font-semibold text-sm">
                                    {user.fullName.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                <div className="ml-3">
                                  <div className="text-sm font-medium text-gray-900">
                                    {user.fullName}
                                  </div>
                                  <div className="text-sm text-gray-500">{user.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">{user.phone || "N/A"}</div>
                              {user.nid && (
                                <div className="text-sm text-gray-500">NID: {user.nid}</div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm text-gray-900">
                                {roleLabels[user.role] || user.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`px-2 py-1 text-xs font-medium rounded-full ${
                                  scopeColors[user.scope] || "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {user.scope}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {user.ikimina?.name || "N/A"}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`px-2 py-1 text-xs font-medium rounded-full ${
                                  user.isActive
                                    ? "bg-green-100 text-green-800"
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {user.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button
                                onClick={() => openViewModal(user)}
                                className="text-blue-600 hover:text-blue-900 mr-3"
                              >
                                View
                              </button>
                              <button
                                onClick={() => openEditModal(user)}
                                className="text-indigo-600 hover:text-indigo-900 mr-3"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleToggleStatus(user)}
                                className={`${
                                  user.isActive
                                    ? "text-red-600 hover:text-red-900"
                                    : "text-green-600 hover:text-green-900"
                                }`}
                              >
                                {user.isActive ? "Deactivate" : "Activate"}
                              </button>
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
                {filteredUsers.length === 0 ? (
                  <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                    No users found
                  </div>
                ) : (
                  filteredUsers.map((user) => (
                    <div key={user.id} className="bg-white rounded-lg shadow p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center">
                          <div className="w-12 h-12 bg-[#0B2C4D] rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-semibold">
                              {user.fullName.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-3">
                            <h3 className="text-sm font-medium text-gray-900">
                              {user.fullName}
                            </h3>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            user.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <div className="space-y-2 mb-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Phone:</span>
                          <span className="text-gray-900">{user.phone || "N/A"}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Role:</span>
                          <span className="text-gray-900">
                            {roleLabels[user.role] || user.role}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Scope:</span>
                          <span
                            className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                              scopeColors[user.scope] || "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {user.scope}
                          </span>
                        </div>
                        {user.ikimina && (
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">IKIMINA:</span>
                            <span className="text-gray-900">{user.ikimina.name}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => openViewModal(user)}
                          className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition text-sm font-medium"
                        >
                          View
                        </button>
                        <button
                          onClick={() => openEditModal(user)}
                          className="flex-1 px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition text-sm font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleStatus(user)}
                          className={`flex-1 px-3 py-2 rounded-lg transition text-sm font-medium ${
                            user.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-green-50 text-green-600 hover:bg-green-100"
                          }`}
                        >
                          {user.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Add New User</h2>
            </div>
            <form onSubmit={handleAddUser} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">NID</label>
                  <input
                    type="text"
                    value={formData.nid}
                    onChange={(e) => setFormData({ ...formData, nid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PID</label>
                  <input
                    type="text"
                    value={formData.pid}
                    onChange={(e) => setFormData({ ...formData, pid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  >
                    <option value="IKIMINA_MEMBER">IKIMINA Member</option>
                    <option value="IKIMINA_TREASURER">IKIMINA Treasurer</option>
                    <option value="IKIMINA_ADMIN">IKIMINA Admin</option>
                    <option value="PACE_ADMIN">PACE Admin</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scope *</label>
                  <select
                    required
                    value={formData.scope}
                    onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  >
                    <option value="IKIMINA">IKIMINA</option>
                    <option value="PACE">PACE</option>
                  </select>
                </div>
                {formData.scope === "IKIMINA" && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      IKIMINA Group *
                    </label>
                    <select
                      required
                      value={formData.ikiminaId}
                      onChange={(e) => setFormData({ ...formData, ikiminaId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                    >
                      <option value="">Select IKIMINA</option>
                      {ikiminas.map((ikimina) => (
                        <option key={ikimina.id} value={ikimina.id}>
                          {ikimina.name} - {ikimina.location}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-white bg-gray-800 rounded-lg hover:bg-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#1e5a8e] transition"
                >
                  Add User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Edit User</h2>
            </div>
            <form onSubmit={handleEditUser} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email (Read Only)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={formData.email}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">NID</label>
                  <input
                    type="text"
                    value={formData.nid}
                    onChange={(e) => setFormData({ ...formData, nid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PID</label>
                  <input
                    type="text"
                    value={formData.pid}
                    onChange={(e) => setFormData({ ...formData, pid: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  >
                    <option value="IKIMINA_MEMBER">IKIMINA Member</option>
                    <option value="IKIMINA_TREASURER">IKIMINA Treasurer</option>
                    <option value="IKIMINA_ADMIN">IKIMINA Admin</option>
                    <option value="PACE_ADMIN">PACE Admin</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scope *</label>
                  <select
                    required
                    value={formData.scope}
                    onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                  >
                    <option value="IKIMINA">IKIMINA</option>
                    <option value="PACE">PACE</option>
                  </select>
                </div>
                {formData.scope === "IKIMINA" && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      IKIMINA Group *
                    </label>
                    <select
                      required
                      value={formData.ikiminaId}
                      onChange={(e) => setFormData({ ...formData, ikiminaId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] outline-none text-gray-900"
                    >
                      <option value="">Select IKIMINA</option>
                      {ikiminas.map((ikimina) => (
                        <option key={ikimina.id} value={ikimina.id}>
                          {ikimina.name} - {ikimina.location}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false)
                    setSelectedUser(null)
                  }}
                  className="px-4 py-2 text-white bg-gray-500 rounded-lg hover:bg-gray-500 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B2C4D] text-white rounded-lg hover:bg-[#1e5a8e] transition"
                >
                  Update User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View User Modal */}
      {showViewModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">User Details</h2>
            </div>
            <div className="p-6">
              <div className="flex items-center mb-6">
                <div className="w-16 h-16 bg-[#0B2C4D] rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-semibold text-2xl">
                    {selectedUser.fullName.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedUser.fullName}
                  </h3>
                  <p className="text-gray-600">{selectedUser.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Phone</p>
                  <p className="text-sm font-medium text-gray-900">
                    {selectedUser.phone || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">NID</p>
                  <p className="text-sm font-medium text-gray-900">
                    {selectedUser.nid || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">PID</p>
                  <p className="text-sm font-medium text-gray-900">
                    {selectedUser.pid || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Role</p>
                  <p className="text-sm font-medium text-gray-900">
                    {roleLabels[selectedUser.role] || selectedUser.role}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Scope</p>
                  <span
                    className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                      scopeColors[selectedUser.scope] || "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {selectedUser.scope}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Status</p>
                  <span
                    className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                      selectedUser.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {selectedUser.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                {selectedUser.ikimina && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-gray-500 mb-1">IKIMINA Group</p>
                    <p className="text-sm font-medium text-gray-900">
                      {selectedUser.ikimina.name}
                    </p>
                  </div>
                )}
                <div className="md:col-span-2">
                  <p className="text-sm text-gray-500 mb-1">Created At</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(selectedUser.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => {
                    setShowViewModal(false)
                    setSelectedUser(null)
                  }}
                  className="px-4 py-2 text-white bg-gray-600 rounded-lg hover:bg-gray-700 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
