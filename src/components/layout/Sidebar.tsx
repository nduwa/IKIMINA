"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export interface MenuItem {
  label: string
  href?: string
  icon?: React.ReactNode
  children?: MenuItem[]
}

interface SidebarProps {
  menuItems: MenuItem[]
  isSidebarCollapsed: boolean
  onToggleCollapse: () => void
  expandedMenus: string[]
  onToggleMenu: (label: string) => void
  isMobile?: boolean
  onMobileClose?: () => void
}

export default function Sidebar({
  menuItems,
  isSidebarCollapsed,
  onToggleCollapse,
  expandedMenus,
  onToggleMenu,
  isMobile = false,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname()

  const hasActiveChildRecursive = (children?: MenuItem[]): boolean => {
    if (!children) return false
    return children.some(child => {
      if (child.href === pathname) return true
      return hasActiveChildRecursive(child.children)
    })
  }

  const renderMenuItem = (item: MenuItem, level: number = 0): React.ReactNode => {
    const isActive = pathname === item.href
    const isExpanded = expandedMenus.includes(item.label)
    const hasActiveChild = hasActiveChildRecursive(item.children)

    if (item.children && item.children.length > 0) {
      // Parent menu with children
      return (
        <div key={`${item.label}-${level}`} className="mb-1">
          <button
            onClick={() => onToggleMenu(item.label)}
            className={cn(
              "flex items-center justify-between w-full px-4 py-3 rounded-lg transition-colors",
              level > 0 && "py-2 text-sm",
              hasActiveChild
                ? "bg-[#1e5a8e] text-white"
                : "text-gray-300 hover:bg-[#1e5a8e] hover:text-white"
            )}
            title={isSidebarCollapsed && !isMobile ? item.label : undefined}
          >
            <div className="flex items-center space-x-3">
              {item.icon && <span className="flex-shrink-0">{item.icon}</span>}
              {(isMobile || !isSidebarCollapsed) && <span className={cn(level > 0 && "text-sm")}>{item.label}</span>}
            </div>
            {(isMobile || !isSidebarCollapsed) && (
              <svg
                className={cn("w-4 h-4 transition-transform", isExpanded && "rotate-180")}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </button>
          {isExpanded && (isMobile || !isSidebarCollapsed) && (
            <div className={cn("mt-1 space-y-1", level === 0 ? "ml-4" : "ml-2")}>
              {item.children.map((child, index) => (
                <React.Fragment key={`${child.label}-${child.href || index}-${level + 1}`}>
                  {renderMenuItem(child, level + 1)}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )
    } else if (item.href) {
      // Regular menu item with href
      return (
        <Link
          key={`${item.href}-${level}`}
          href={item.href}
          className={cn(
            "flex items-center space-x-3 px-4 py-3 rounded-lg mb-1 transition-colors",
            level > 0 && "py-2 text-sm",
            isActive
              ? "bg-[#1e5a8e] text-white"
              : "text-gray-400 hover:bg-[#1e5a8e] hover:text-white"
          )}
          title={isSidebarCollapsed && !isMobile ? item.label : undefined}
          onClick={isMobile ? onMobileClose : undefined}
        >
          {item.icon && <span className="flex-shrink-0">{item.icon}</span>}
          {(isMobile || !isSidebarCollapsed) && <span className={cn(level > 0 && "text-sm")}>{item.label}</span>}
        </Link>
      )
    }
    return null
  }

  const renderMenuItems = () => {
    return menuItems.map((item, index) => (
      <React.Fragment key={`${item.label}-${item.href || index}-root`}>
        {renderMenuItem(item, 0)}
      </React.Fragment>
    ))
  }

  if (isMobile) {
    // Mobile Sidebar
    return (
      <aside className="fixed left-0 top-14 md:top-16 bottom-0 w-64 bg-[#0B2C4D] text-white z-50 lg:hidden overflow-y-auto">
        <nav className="mt-6 px-2 pb-20">
          {renderMenuItems()}
        </nav>
      </aside>
    )
  }

  // Desktop Sidebar
  return (
    <aside
      className={cn(
        "hidden lg:block fixed left-0 top-14 md:top-16 bottom-0 bg-[#0B2C4D] text-white transition-all duration-300 z-40",
        isSidebarCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Collapse Button */}
      <button
        onClick={onToggleCollapse}
        className="absolute -right-3 top-4 w-6 h-6 bg-[#0B2C4D] rounded-full flex items-center justify-center hover:bg-[#1e5a8e] border-2 border-white"
      >
        <svg
          className={cn("w-4 h-4 transition-transform", isSidebarCollapsed && "rotate-180")}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* Menu Items */}
      <nav className="mt-8 px-2 pb-20 overflow-y-auto h-full">
        {renderMenuItems()}
      </nav>
    </aside>
  )
}
