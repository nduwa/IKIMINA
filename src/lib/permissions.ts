/**
 * Role & Permission Management System
 * 
 * This module defines the permission structure for IKIMINA members
 * Roles: President, Treasurer, Secretary, Member
 * Admin (IKIMINA_ADMIN) has full access to all features
 */

export type MemberRole = "PRESIDENT" | "TREASURER" | "SECRETARY" | "MEMBER"

export type Permission = {
  id: string
  label: string
  description?: string
  category: PermissionCategory
}

export type PermissionCategory = 
  | "dashboard"
  | "contributions"
  | "payouts"
  | "double"
  | "member_benefit"
  | "revex"
  | "reports"
  | "members"
  | "shares"
  | "settings"
  | "user_settings"

export type MenuItem = {
  id: string
  label: string
  href?: string
  permissions: string[]
}

// All available permissions in the system
export const allPermissions: Permission[] = [
  // Dashboard
  { id: "dashboard.view", label: "View Dashboard", category: "dashboard" },
  
  // Contribution Management
  { id: "contributions.view", label: "View Contributions", category: "contributions" },
  { id: "contributions.add", label: "Add Contribution", category: "contributions" },
  { id: "contributions.delete", label: "Delete Contribution", category: "contributions" },
  { id: "contributions.reports", label: "View Contribution Reports", category: "contributions" },
  
  // Payout Management
  { id: "payouts.view", label: "View Payouts", category: "payouts" },
  { id: "payouts.record", label: "Record Payout", category: "payouts" },
  { id: "payouts.edit", label: "Edit/Delete Paid Payouts", category: "payouts" },
  { id: "payouts.reports", label: "View Payout Reports", category: "payouts" },
  
  // Double Management
  { id: "double.view", label: "View Double Management", category: "double" },
  { id: "double.request", label: "Request Double", category: "double" },
  { id: "double.approve", label: "Approve/Reject Double", category: "double" },
  { id: "double.payout", label: "Payout Double", category: "double" },
  { id: "double.refund", label: "Refund (All or Payout)", category: "double" },
  
  // Member Benefit
  { id: "member_benefit.view", label: "View Member Benefit", category: "member_benefit" },
  
  // RevEx
  { id: "revex.view", label: "View RevEx", category: "revex" },
  { id: "revex.add", label: "Add Entry", category: "revex" },
  { id: "revex.delete", label: "Delete Entry", category: "revex" },
  
  // Reports & Notifications
  { id: "reports.view", label: "View Reports & Notifications", category: "reports" },
  
  // Member Management
  { id: "members.view", label: "View Members", category: "members" },
  { id: "members.add", label: "Add New Member", category: "members" },
  { id: "members.edit", label: "Edit Member", category: "members" },
  { id: "members.suspend", label: "Suspend Member", category: "members" },
  
  // Share Management
  { id: "shares.view", label: "View Shares", category: "shares" },
  { id: "shares.create", label: "Create & Assign Shares", category: "shares" },
  { id: "shares.actions", label: "Share Actions (Assign/Unassign)", category: "shares" },
  
  // Settings Management
  { id: "settings.view", label: "View Settings", category: "settings" },
  { id: "settings.contribution", label: "Contribution Settings", category: "settings" },
  { id: "settings.payout", label: "Payout Settings", category: "settings" },
  { id: "settings.cycle_balance", label: "Cycle Bank Balance", category: "settings" },
  { id: "settings.double", label: "Double Purchase Settings", category: "settings" },
  { id: "settings.loan", label: "Loan Settings", category: "settings" },
  { id: "settings.share_amounts", label: "Member Share Amounts", category: "settings" },
  { id: "settings.cycle", label: "Cycle Settings", category: "settings" },
  
  // User Settings (Admin only)
  { id: "user_settings.view", label: "View User Settings", category: "user_settings" },
  { id: "user_settings.manage", label: "Manage Role Permissions", category: "user_settings" },
]

// Menu items with required permissions
export const menuItems: MenuItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/ikimina/dashboard", permissions: ["dashboard.view"] },
  { id: "contributions", label: "Contributions Management", href: "/ikimina/contributions", permissions: ["contributions.view"] },
  { id: "payouts", label: "Payouts Management", href: "/ikimina/payouts", permissions: ["payouts.view"] },
  { id: "double", label: "Double Management", href: "/ikimina/double-management", permissions: ["double.view"] },
  { id: "member_benefit", label: "Member Benefit", href: "/ikimina/member-benefit", permissions: ["member_benefit.view"] },
  { id: "revex", label: "Revex", href: "/ikimina/revex", permissions: ["revex.view"] },
  { id: "reports", label: "Reports", href: "/ikimina/reports", permissions: ["reports.view"] },
  { id: "notifications", label: "Notifications", href: "/ikimina/notifications", permissions: ["reports.view"] },
  { id: "members", label: "Member Management", href: "/ikimina/members", permissions: ["members.view"] },
  { id: "shares", label: "Shares Management", href: "/ikimina/settings/shares", permissions: ["shares.view"] },
  { id: "settings", label: "Settings", href: "/ikimina/settings/management", permissions: ["settings.view"] },
  { id: "user_settings", label: "User Settings", href: "/ikimina/user-setting", permissions: ["user_settings.view"] },
]

// Default permissions for each role
export const defaultRolePermissions: Record<MemberRole, string[]> = {
  PRESIDENT: [
    "dashboard.view",
    "contributions.view", "contributions.add", "contributions.delete", "contributions.reports",
    "payouts.view", "payouts.record", "payouts.edit", "payouts.reports",
    "double.view", "double.request", "double.approve", "double.payout", "double.refund",
    "member_benefit.view",
    "revex.view", "revex.add", "revex.delete",
    "reports.view",
    "members.view", "members.add", "members.edit", "members.suspend",
    "shares.view", "shares.create", "shares.actions",
    "settings.view", "settings.contribution", "settings.payout", "settings.cycle_balance",
    "settings.double", "settings.loan", "settings.share_amounts", "settings.cycle",
  ],
  TREASURER: [
    "dashboard.view",
    "contributions.view", "contributions.add", "contributions.reports",
    "payouts.view", "payouts.record", "payouts.reports",
    "double.view", "double.approve", "double.payout",
    "member_benefit.view",
    "revex.view", "revex.add",
    "reports.view",
    "members.view",
    "shares.view",
    "settings.view", "settings.contribution", "settings.payout", "settings.cycle_balance",
  ],
  SECRETARY: [
    "dashboard.view",
    "contributions.view", "contributions.add", "contributions.reports",
    "payouts.view", "payouts.reports",
    "double.view", "double.request",
    "member_benefit.view",
    "revex.view",
    "reports.view",
    "members.view", "members.add", "members.edit",
    "shares.view",
    "settings.view",
  ],
  MEMBER: [
    "dashboard.view",
    "contributions.view",
    "payouts.view",
    "double.view", "double.request",
    "member_benefit.view",
    "reports.view",
    "members.view",
  ],
}

// Permission categories for grouping in UI
export const permissionCategories: { id: PermissionCategory; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "contributions", label: "Contribution Management" },
  { id: "payouts", label: "Payout Management" },
  { id: "double", label: "Double Management" },
  { id: "member_benefit", label: "Member Benefit" },
  { id: "revex", label: "RevEx" },
  { id: "reports", label: "Reports & Notifications" },
  { id: "members", label: "Member Management" },
  { id: "shares", label: "Share Management" },
  { id: "settings", label: "Settings Management" },
  { id: "user_settings", label: "User Settings" },
]

/**
 * Check if a role has a specific permission
 */
export function hasPermission(
  role: MemberRole | "ADMIN",
  permission: string,
  customPermissions?: Record<MemberRole, string[]>
): boolean {
  // Admin has all permissions
  if (role === "ADMIN") return true
  
  const permissions = customPermissions?.[role] || defaultRolePermissions[role] || []
  return permissions.includes(permission)
}

/**
 * Check if a role can access a menu item
 */
export function canAccessMenuItem(
  role: MemberRole | "ADMIN",
  menuId: string,
  customPermissions?: Record<MemberRole, string[]>
): boolean {
  if (role === "ADMIN") return true
  
  const menu = menuItems.find(m => m.id === menuId)
  if (!menu) return false
  
  return menu.permissions.some(perm => hasPermission(role, perm, customPermissions))
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(
  role: MemberRole,
  customPermissions?: Record<MemberRole, string[]>
): string[] {
  return customPermissions?.[role] || defaultRolePermissions[role] || []
}

/**
 * Get permissions by category
 */
export function getPermissionsByCategory(category: PermissionCategory): Permission[] {
  return allPermissions.filter(p => p.category === category)
}

/**
 * Get all available roles
 */
export function getAllRoles(): MemberRole[] {
  return ["PRESIDENT", "TREASURER", "SECRETARY", "MEMBER"]
}

/**
 * Get role display name
 */
export function getRoleDisplayName(role: MemberRole): string {
  const names: Record<MemberRole, string> = {
    PRESIDENT: "President",
    TREASURER: "Treasurer",
    SECRETARY: "Secretary",
    MEMBER: "Member",
  }
  return names[role] || role
}

/**
 * Filter menu items based on role permissions
 */
export function getAccessibleMenuItems(
  role: MemberRole | "ADMIN",
  customPermissions?: Record<MemberRole, string[]>
): MenuItem[] {
  if (role === "ADMIN") return menuItems
  
  return menuItems.filter(menu => 
    menu.permissions.some(perm => hasPermission(role, perm, customPermissions))
  )
}
