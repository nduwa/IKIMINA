"use client"

import { useState, useEffect } from "react"
import {
  MemberRole,
  getAllRoles,
  getRoleDisplayName,
  allPermissions,
  permissionCategories,
  defaultRolePermissions,
  getPermissionsByCategory,
} from "@/lib/permissions"
import { showSuccess, showError } from "@/lib/toast"

interface RolePermissionData {
  role: MemberRole
  permissions: string[]
}

export default function RolePermissionManager() {
  const [selectedRole, setSelectedRole] = useState<MemberRole>("PRESIDENT")
  const [permissions, setPermissions] = useState<Record<MemberRole, string[]>>(
    {} as Record<MemberRole, string[]>
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchPermissions()
  }, [])

  const fetchPermissions = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/role-permissions")
      
      if (response.ok) {
        const data = await response.json()
        // Merge fetched permissions with defaults
        const merged: Record<MemberRole, string[]> = { ...defaultRolePermissions }
        data.forEach((item: RolePermissionData) => {
          merged[item.role] = item.permissions
        })
        setPermissions(merged)
      } else {
        // Use defaults if fetch fails
        setPermissions({ ...defaultRolePermissions })
      }
    } catch (error) {
      console.error("Error fetching permissions:", error)
      setPermissions({ ...defaultRolePermissions })
    } finally {
      setLoading(false)
    }
  }

  const handlePermissionToggle = (permissionId: string) => {
    setPermissions((prev) => {
      const currentPerms = prev[selectedRole] || []
      const hasPermission = currentPerms.includes(permissionId)
      
      return {
        ...prev,
        [selectedRole]: hasPermission
          ? currentPerms.filter((p) => p !== permissionId)
          : [...currentPerms, permissionId],
      }
    })
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      
      const response = await fetch("/api/role-permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: selectedRole,
          permissions: permissions[selectedRole] || [],
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to save permissions")
      }

      showSuccess("Permissions saved successfully")
    } catch (error) {
      console.error("Error saving permissions:", error)
      showError("Failed to save permissions")
    } finally {
      setSaving(false)
    }
  }

  const handleResetToDefault = () => {
    setPermissions((prev) => ({
      ...prev,
      [selectedRole]: [...defaultRolePermissions[selectedRole]],
    }))
    showSuccess("Permissions reset to default")
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  const currentPermissions = permissions[selectedRole] || []

  return (
    <div className="space-y-6">
      {/* Role Selector */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Select Role</h3>
        <div className="flex flex-wrap gap-2">
          {getAllRoles().map((role) => (
            <button
              key={role}
              onClick={() => setSelectedRole(role)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedRole === role
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {getRoleDisplayName(role)}
            </button>
          ))}
        </div>
      </div>

      {/* Permissions Grid */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            Permissions for {getRoleDisplayName(selectedRole)}
          </h3>
          <button
            onClick={handleResetToDefault}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Reset to Default
          </button>
        </div>

        <div className="space-y-6">
          {permissionCategories.map((category) => {
            const categoryPermissions = getPermissionsByCategory(category.id)
            if (categoryPermissions.length === 0) return null

            return (
              <div key={category.id} className="border-b border-gray-100 pb-4 last:border-0">
                <h4 className="font-medium text-gray-700 mb-3">{category.label}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categoryPermissions.map((perm) => (
                    <label
                      key={perm.id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={currentPermissions.includes(perm.id)}
                        onChange={() => handlePermissionToggle(perm.id)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`px-6 py-2 rounded-lg font-medium text-white transition-colors ${
            saving
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {saving ? "Saving..." : "Save Permissions"}
        </button>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-800 mb-2">Important Notes:</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Changes apply immediately to all users with this role</li>
          <li>• Admin (IKIMINA_ADMIN) always has full access to all features</li>
          <li>• User Settings is only accessible by Admin</li>
          <li>• Unchecked menus will be hidden from the sidebar</li>
          <li>• Unchecked actions will be disabled on pages</li>
        </ul>
      </div>
    </div>
  )
}
