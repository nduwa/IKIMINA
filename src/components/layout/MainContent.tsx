"use client"

import { cn } from "@/lib/utils"

interface MainContentProps {
  children: React.ReactNode
  isSidebarCollapsed: boolean
}

export default function MainContent({ children, isSidebarCollapsed }: MainContentProps) {
  return (
    <main
      className={cn(
        "flex-1 transition-all duration-300 min-h-screen w-full",
        "lg:ml-16", // Mobile: no margin
        !isSidebarCollapsed && "lg:ml-64" // Desktop expanded: add margin
      )}
    >
      <div className="bg-gray-50 min-h-screen pb-20 md:pb-16">{children}</div>
    </main>
  )
}
