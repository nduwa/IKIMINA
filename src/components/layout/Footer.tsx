"use client"

import Link from "next/link"
import { cn } from "@/lib/utils"

interface FooterProps {
  isSidebarCollapsed: boolean
}

export default function Footer({ isSidebarCollapsed }: FooterProps) {
  return (
    <footer
      className={cn(
        "fixed bottom-0 right-0 bg-gray-100 text-gray-600 py-2 md:py-3 px-3 md:px-6 border-t transition-all duration-300 z-30",
        "left-0 lg:left-16", // Mobile: full width, Desktop: starts after sidebar
        !isSidebarCollapsed && "lg:left-64"
      )}
    >
      <div className="flex flex-col sm:flex-row justify-between items-center gap-2 sm:gap-0">
        <span className="text-xs md:text-sm">
          &copy; {new Date().getFullYear()} IKIMINA PACE System
        </span>
        <div className="flex items-center space-x-3 md:space-x-4 text-xs md:text-sm">
          <span className="hidden sm:inline">v1.0.0</span>
          <Link href="/help" className="hover:text-[#0B2C4D]">
            Support / Help
          </Link>
        </div>
      </div>
    </footer>
  )
}
