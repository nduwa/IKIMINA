"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"

interface CurrentCycleWeekBannerProps {
  className?: string
  showFullDetails?: boolean
}

export default function CurrentCycleWeekBanner({ 
  className = "", 
  showFullDetails = true 
}: CurrentCycleWeekBannerProps) {
  const { data: session } = useSession()
  const [currentCycle, setCurrentCycle] = useState<{
    cycleNumber: number
    startDate: string
    endDate: string
  } | null>(null)
  const [currentWeek, setCurrentWeek] = useState<{
    weekNumber: number
    startDate: string
    endDate: string
  } | null>(null)
  const [cycleFrequency, setCycleFrequency] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (session?.user?.ikiminaId) {
      fetchData()
    } else {
      console.log('CurrentCycleWeekBanner: No session or ikiminaId yet')
    }
  }, [session?.user?.ikiminaId])

  const fetchData = async () => {
    try {
      setLoading(true)
      console.log('CurrentCycleWeekBanner: Fetching cycle/week data...')
      
      // Fetch current cycle
      const cycleResponse = await fetch('/api/cycles?current=true')
      if (cycleResponse.ok) {
        const cycles = await cycleResponse.json()
        if (cycles && cycles.length > 0) {
          console.log('CurrentCycleWeekBanner: Found cycle', cycles[0])
          setCurrentCycle({
            cycleNumber: cycles[0].cycleNumber,
            startDate: cycles[0].startDate,
            endDate: cycles[0].endDate
          })
        } else {
          console.log('CurrentCycleWeekBanner: No active cycle found')
        }
      }

      // Fetch current week
      const weekResponse = await fetch('/api/weeks?current=true')
      if (weekResponse.ok) {
        const data = await weekResponse.json()
        if (data.week) {
          console.log('CurrentCycleWeekBanner: Found week', data.week)
          setCurrentWeek({
            weekNumber: data.week.weekNumber,
            startDate: data.week.startDate,
            endDate: data.week.endDate
          })
        } else {
          console.log('CurrentCycleWeekBanner: No current week found')
        }
      }

      // Fetch cycle frequency
      if (session?.user?.ikiminaId) {
        const ikiminaResponse = await fetch(`/api/ikimina/${session.user.ikiminaId}`)
        if (ikiminaResponse.ok) {
          const data = await ikiminaResponse.json()
          setCycleFrequency(data.cycleFrequency || 'WEEKLY')
          console.log('CurrentCycleWeekBanner: Cycle frequency', data.cycleFrequency)
        }
      }
    } catch (error) {
      console.error('CurrentCycleWeekBanner: Error fetching cycle/week data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className={`bg-gray-100 border border-gray-200 rounded-lg p-4 mb-6 ${className}`}>
        <div className="flex items-center gap-2 text-gray-600">
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-sm">Loading cycle information...</span>
        </div>
      </div>
    )
  }

  if (!currentCycle) {
    return (
      <div className={`bg-yellow-50 border-l-4 border-yellow-400 rounded-lg p-4 mb-6 ${className}`}>
        <div className="flex items-center gap-2 text-yellow-800">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-sm font-medium">No active cycle. Please create and activate a cycle in Settings.</span>
        </div>
      </div>
    )
  }

  if (showFullDetails) {
    return (
      <div className={`bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border-l-4 border-blue-500 rounded-lg p-4 mb-6 shadow-md ${className}`}>
        <div className="flex flex-wrap items-center gap-4">
          {/* Current Cycle */}
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg shadow-sm">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="text-xs text-gray-500 font-medium">Current Cycle</div>
              <div className="text-lg font-bold text-gray-900">Cycle #{currentCycle.cycleNumber}</div>
              <div className="text-xs text-gray-600">
                {new Date(currentCycle.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentCycle.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>

          {/* Current Week (if WEEKLY frequency) */}
          {cycleFrequency === 'WEEKLY' && currentWeek && (
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg shadow-sm">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <div className="text-xs text-gray-500 font-medium">Current Week</div>
                <div className="text-lg font-bold text-gray-900">Week {currentWeek.weekNumber}</div>
                <div className="text-xs text-gray-600">
                  {new Date(currentWeek.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(currentWeek.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            </div>
          )}

          {/* Current Month (if MONTHLY frequency) */}
          {cycleFrequency === 'MONTHLY' && (
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg shadow-sm">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <div className="text-xs text-gray-500 font-medium">Current Month</div>
                <div className="text-lg font-bold text-gray-900">{new Date().toLocaleDateString('en-US', { month: 'long' })}</div>
                <div className="text-xs text-gray-600">{new Date().getFullYear()}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Compact version
  return (
    <div className={`flex items-center gap-2 text-sm ${className}`}>
      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-semibold">
        Cycle #{currentCycle.cycleNumber}
      </span>
      {cycleFrequency === 'WEEKLY' && currentWeek && (
        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-semibold">
          Week {currentWeek.weekNumber}
        </span>
      )}
      {cycleFrequency === 'MONTHLY' && (
        <span className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full font-semibold">
          {new Date().toLocaleDateString('en-US', { month: 'long' })}
        </span>
      )}
    </div>
  )
}
