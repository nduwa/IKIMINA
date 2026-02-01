"use client"

import { signOut, useSession } from "next-auth/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"

interface HeaderProps {
  onMenuToggle: () => void
  isMobileMenuOpen: boolean
}

export default function Header({ onMenuToggle, isMobileMenuOpen }: HeaderProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [currentCycle, setCurrentCycle] = useState<{cycleNumber: number, ikiminaId?: string} | null>(null)
  const [currentWeek, setCurrentWeek] = useState<{weekNumber: number} | null>(null)
  const [cycleFrequency, setCycleFrequency] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY')
  const [ikiminaName, setIkiminaName] = useState<string>('')
  
  // Determine if we're in IKIMINA or PACE section
  const isIkimina = pathname?.startsWith("/ikimina")
  const profileUrl = isIkimina ? "/ikimina/profile" : "/pace/profile"
  const settingsUrl = isIkimina ? "/ikimina/settings/management" : "/pace/settings"
  const userSettingUrl = isIkimina ? "/ikimina/user-setting" : "/pace/profile"
  const brandName = isIkimina ? "IKIMINA" : "PACE"

  useEffect(() => {
    if (isIkimina && session?.user?.ikiminaId) {
      console.log('Header: Fetching cycle/week data for IKIMINA:', session.user.ikiminaId)
      fetchCurrentCycle()
      fetchCurrentWeek()
      fetchCycleFrequency()
      fetchIkiminaName()
    } else if (isIkimina) {
      console.log('Header: In IKIMINA section but no ikiminaId yet')
    }
  }, [isIkimina, session?.user?.ikiminaId, pathname])

  // Refresh cycle and week data every minute to keep it current
  useEffect(() => {
    if (!isIkimina) return

    const intervalId = setInterval(() => {
      fetchCurrentCycle()
      fetchCurrentWeek()
    }, 60000) // Refresh every 60 seconds

    return () => clearInterval(intervalId)
  }, [isIkimina])

  const fetchCurrentCycle = async () => {
    try {
      const response = await fetch('/api/cycles?current=true')
      if (response.ok) {
        const cycles = await response.json()
        if (cycles && cycles.length > 0) {
          setCurrentCycle({ cycleNumber: cycles[0].cycleNumber, ikiminaId: cycles[0].ikiminaId })
        } else {
          console.log('No active cycle found')
          setCurrentCycle(null)
        }
      }
    } catch (error) {
      console.error('Error fetching current cycle:', error)
    }
  }

  const fetchCurrentWeek = async () => {
    try {
      const response = await fetch('/api/weeks?current=true')
      if (response.ok) {
        const data = await response.json()
        if (data.week) {
          setCurrentWeek({ weekNumber: data.week.weekNumber })
        } else {
          console.log('No current week found')
          setCurrentWeek(null)
        }
      }
    } catch (error) {
      console.error('Error fetching current week:', error)
    }
  }

  const fetchCycleFrequency = async () => {
    try {
      if (!session?.user?.ikiminaId) return
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        if (data.cycleFrequency) {
          setCycleFrequency(data.cycleFrequency)
        }
      }
    } catch (error) {
      console.error('Error fetching cycle frequency:', error)
    }
  }

  const fetchIkiminaName = async () => {
    try {
      if (!session?.user?.ikiminaId) return
      const response = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        if (data.name) {
          setIkiminaName(data.name)
        }
      }
    } catch (error) {
      console.error('Error fetching IKIMINA name:', error)
    }
  }

  return (
    <header className="fixed top-0 left-0 right-0 h-14 md:h-16 bg-[#0B2C4D] text-white shadow-lg z-50">
      <div className="flex items-center justify-between h-full px-3 md:px-4">
        {/* Left: Mobile Menu Button & Logo */}
        <div className="flex items-center space-x-2 md:space-x-3">
          {/* Mobile Menu Toggle */}
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 hover:bg-[#1e5a8e] rounded-lg transition"
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          <div className="w-8 h-8 md:w-10 md:h-10 bg-white rounded-full flex items-center justify-center shadow-md">
            <span className="text-[#0B2C4D] text-base md:text-lg font-bold">
              IP
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-base md:text-xl font-bold leading-tight">
              {isIkimina ? 'IKIMINA PACE' : 'PACE'}
            </span>
          </div>
        </div>

        {/* Center: Current Cycle & Week/Month - Visible on all screens */}
        {isIkimina && (
          <div className="flex items-center gap-1.5 md:gap-3">
            {/* Debug info - remove in production */}
            {!currentCycle && !currentWeek && (
              <div className="text-xs text-yellow-300 bg-yellow-900/50 px-2 py-1 rounded">
                No cycle/week data
              </div>
            )}
            
            {/* Desktop: Full IKIMINA Name */}
            {ikiminaName && (
              <div className="hidden xl:flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-2 rounded-lg shadow-lg border-2 border-blue-400">
                <svg className="w-5 h-5 text-blue-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span className="text-lg font-bold text-white">{ikiminaName}</span>
              </div>
            )}
            {/* Current Cycle - Always visible */}
            {currentCycle && (
              <div className="flex items-center gap-1.5 md:gap-2 bg-[#1e5a8e] px-2 md:px-4 py-1.5 md:py-2 rounded-lg">
                <svg className="w-4 h-4 md:w-5 md:h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex items-baseline gap-1 md:gap-2">
                  <span className="text-[10px] md:text-xs font-medium text-gray-300">Cycle:</span>
                  <span className="text-sm md:text-lg font-bold text-white">#{currentCycle.cycleNumber}</span>
                </div>
              </div>
            )}
            {/* Current Week - Always visible when frequency is WEEKLY */}
            {cycleFrequency === 'WEEKLY' && currentWeek && (
              <div className="flex items-center gap-1.5 md:gap-2 bg-blue-600 px-2 md:px-4 py-1.5 md:py-2 rounded-lg border-2 border-blue-400">
                <svg className="w-4 h-4 md:w-5 md:h-5 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <div className="flex items-baseline gap-1 md:gap-2">
                  <span className="text-[10px] md:text-xs font-medium text-blue-100">Week:</span>
                  <span className="text-sm md:text-lg font-bold text-white">{currentWeek.weekNumber}</span>
                </div>
              </div>
            )}
            {/* Current Month - Always visible when frequency is MONTHLY */}
            {cycleFrequency === 'MONTHLY' && (
              <div className="flex items-center gap-1.5 md:gap-2 bg-teal-600 px-2 md:px-4 py-1.5 md:py-2 rounded-lg border-2 border-teal-400">
                <svg className="w-4 h-4 md:w-5 md:h-5 text-teal-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <div className="flex items-baseline gap-1 md:gap-2">
                  <span className="text-[10px] md:text-xs font-medium text-teal-100">Month:</span>
                  <span className="text-sm md:text-lg font-bold text-white">{new Date().toLocaleDateString('en-US', { month: 'short' })}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right: User Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-2 md:space-x-3 hover:bg-[#1e5a8e] px-2 md:px-3 py-2 rounded-lg transition"
          >
            <div className="w-7 h-7 md:w-8 md:h-8 bg-white rounded-full flex items-center justify-center shadow-sm">
              <span className="text-[#0B2C4D] text-xs md:text-sm font-semibold">
                {session?.user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <span className="hidden md:inline text-sm font-medium">{session?.user?.name}</span>
            <svg className="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Dropdown Menu */}
          {showUserMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl z-50 border">
                <div className="py-1">
                  <div className="px-4 py-2 border-b md:hidden">
                    <p className="text-sm font-semibold text-gray-900">{session?.user?.name}</p>
                    <p className="text-xs text-gray-500">{session?.user?.email}</p>
                  </div>
                  <Link
                    href={profileUrl}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    My Profile
                  </Link>
                  <Link
                    href={userSettingUrl}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    User Setting
                  </Link>
                  <hr className="my-1" />
                  <button
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
