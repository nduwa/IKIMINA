"use client"

import { SessionProvider, signOut, useSession } from "next-auth/react"
import { useEffect, useRef } from "react"

function SessionMonitor({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useSession()
  const lastActivityRef = useRef<number>(Date.now())
  const sessionCheckIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const activityListenersSetRef = useRef(false)

  useEffect(() => {
    if (status !== "authenticated") {
      return
    }

    // Update last activity time
    const updateActivity = () => {
      lastActivityRef.current = Date.now()
    }

    // Set up activity listeners (only once)
    if (!activityListenersSetRef.current) {
      const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click']
      events.forEach(event => {
        window.addEventListener(event, updateActivity, { passive: true })
      })
      activityListenersSetRef.current = true

      // Cleanup function
      return () => {
        events.forEach(event => {
          window.removeEventListener(event, updateActivity)
        })
      }
    }
  }, [status])

  useEffect(() => {
    if (status !== "authenticated") {
      if (sessionCheckIntervalRef.current) {
        clearInterval(sessionCheckIntervalRef.current)
        sessionCheckIntervalRef.current = null
      }
      return
    }

    // Check session timeout every 30 seconds
    sessionCheckIntervalRef.current = setInterval(async () => {
      const now = Date.now()
      const inactiveTime = now - lastActivityRef.current
      const thirtyMinutes = 30 * 60 * 1000 // 30 minutes in milliseconds

      // If inactive for more than 30 minutes, logout
      if (inactiveTime > thirtyMinutes) {
        console.log('⏰ Session expired due to inactivity')
        if (sessionCheckIntervalRef.current) {
          clearInterval(sessionCheckIntervalRef.current)
          sessionCheckIntervalRef.current = null
        }
        await signOut({ callbackUrl: '/login?timeout=true' })
      } else if (inactiveTime < 5 * 60 * 1000) {
        // If user has been active in the last 5 minutes, update the session
        try {
          await update()
        } catch (error) {
          console.error('Failed to update session:', error)
        }
      }
    }, 30000) // Check every 30 seconds

    return () => {
      if (sessionCheckIntervalRef.current) {
        clearInterval(sessionCheckIntervalRef.current)
      }
    }
  }, [status, update])

  return <>{children}</>
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider
      refetchInterval={5 * 60} // Refetch session every 5 minutes
      refetchOnWindowFocus={true} // Refetch when window regains focus
    >
      <SessionMonitor>{children}</SessionMonitor>
    </SessionProvider>
  )
}
