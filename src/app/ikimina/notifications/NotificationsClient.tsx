"use client"

import { useSession } from "next-auth/react"
import { useState, useEffect } from "react"
import DashboardLayout from "@/components/DashboardLayout"
import CurrentCycleWeekBanner from "@/components/CurrentCycleWeekBanner"
import { ikiminaMenuItems } from "@/lib/ikimina-menu"
import { showSuccess, showError } from "@/lib/toast"

type NotificationType = "INFO" | "WARNING" | "ERROR" | "SUCCESS"

interface Notification {
  id: string
  title: string
  message: string
  notificationType: NotificationType
  isRead: boolean
  sentAt: string
  userId: string | null
  ikiminaId: string | null
}

interface Member {
  id: string
  fullName: string
  email: string
  phone: string
}

export default function NotificationsClient() {
  const { data: session } = useSession()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "READ">("ALL")
  const [activeTab, setActiveTab] = useState<"inbox" | "compose">("inbox")
  
  // Compose notification states
  const [showComposeModal, setShowComposeModal] = useState(false)
  const [notificationTitle, setNotificationTitle] = useState("")
  const [notificationMessage, setNotificationMessage] = useState("")
  const [notificationType, setNotificationType] = useState<NotificationType>("INFO")
  const [recipients, setRecipients] = useState<"all" | "specific">("all")
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [notificationCategory, setNotificationCategory] = useState<"announcement" | "contribution" | "payout" | "double">("announcement")

  useEffect(() => {
    if (session?.user?.id) {
      fetchNotifications()
    }
    if (session?.user?.ikiminaId) {
      fetchMembers()
    }
  }, [session?.user?.id, session?.user?.ikiminaId])

  const fetchMembers = async () => {
    if (!session?.user?.ikiminaId) return

    try {
      const response = await fetch(`/api/members?ikiminaId=${session.user.ikiminaId}`)
      if (response.ok) {
        const data = await response.json()
        setMembers(data)
      }
    } catch (error) {
      console.error("Error fetching members:", error)
    }
  }

  const fetchNotifications = async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const response = await fetch(`/api/notifications?userId=${session.user.id}`)
      if (response.ok) {
        const data = await response.json()
        setNotifications(data)
      }
    } catch (error) {
      console.error("Error fetching notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsRead = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead: true }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to mark as read')
      }

      showSuccess('Notification marked as read')
      await fetchNotifications()
    } catch (error) {
      console.error('Error marking notification as read:', error)
      showError(error instanceof Error ? error.message : 'Failed to mark as read')
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/notifications/mark-all-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: session?.user?.id }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to mark all as read')
      }

      showSuccess('All notifications marked as read')
      await fetchNotifications()
    } catch (error) {
      console.error('Error marking all as read:', error)
      showError(error instanceof Error ? error.message : 'Failed to mark all as read')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteNotification = async (id: string) => {
    if (!confirm('Are you sure you want to delete this notification?')) return

    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to delete notification')
      }

      showSuccess('Notification deleted successfully')
      await fetchNotifications()
    } catch (error) {
      console.error('Error deleting notification:', error)
      showError(error instanceof Error ? error.message : 'Failed to delete notification')
    }
  }

  const handleSendNotification = async () => {
    if (!notificationTitle || !notificationMessage) {
      showError("Please fill in title and message")
      return
    }

    if (recipients === "specific" && selectedMembers.length === 0) {
      showError("Please select at least one member")
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/notifications/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: notificationTitle,
          message: notificationMessage,
          notificationType,
          category: notificationCategory,
          recipients,
          selectedMembers: recipients === "specific" ? selectedMembers : undefined,
          ikiminaId: session?.user?.ikiminaId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to send notification')
      }

      showSuccess('Notification sent successfully')
      setShowComposeModal(false)
      resetComposeForm()
    } catch (error) {
      console.error('Error sending notification:', error)
      showError(error instanceof Error ? error.message : 'Failed to send notification')
    } finally {
      setLoading(false)
    }
  }

  const resetComposeForm = () => {
    setNotificationTitle("")
    setNotificationMessage("")
    setNotificationType("INFO")
    setRecipients("all")
    setSelectedMembers([])
    setNotificationCategory("announcement")
  }

  const toggleMemberSelection = (memberId: string) => {
    setSelectedMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    )
  }

  const filteredNotifications = notifications.filter(notification => {
    if (filter === "UNREAD") return !notification.isRead
    if (filter === "READ") return notification.isRead
    return true
  })

  const unreadCount = notifications.filter(n => !n.isRead).length

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case "SUCCESS":
        return "✅"
      case "WARNING":
        return "⚠️"
      case "ERROR":
        return "❌"
      default:
        return "ℹ️"
    }
  }

  const getNotificationColor = (type: NotificationType) => {
    switch (type) {
      case "SUCCESS":
        return "from-green-500 to-emerald-600"
      case "WARNING":
        return "from-yellow-500 to-orange-600"
      case "ERROR":
        return "from-red-500 to-rose-600"
      default:
        return "from-blue-500 to-indigo-600"
    }
  }

  return (
    <DashboardLayout menuItems={ikiminaMenuItems}>
      <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-8xl mx-auto">
        {/* Current Cycle/Week Banner */}
        <CurrentCycleWeekBanner />
        
        {/* Hero Header */}
        <div className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-white">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold mb-2">Notifications</h1>
                <p className="text-gray-100 text-lg">
                  {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'All caught up!'}
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              {activeTab === "inbox" && unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={loading}
                  className="px-6 py-3 bg-white text-gray-700 rounded-xl hover:bg-gray-100 transition-all shadow-lg hover:shadow-xl font-semibold flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Mark All as Read
                </button>
              )}
              <button
                onClick={() => setShowComposeModal(true)}
                className="px-6 py-3 bg-white text-gray-700 rounded-xl hover:bg-gray-100 transition-all shadow-lg hover:shadow-xl font-semibold flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Send Notification
              </button>
            </div>
          </div>
        </div>

        {/* Main Tabs */}
        <div className="bg-white rounded-t-2xl shadow-xl border border-gray-100">
          <div className="border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
            <nav className="flex">
              {[
                { id: "inbox", label: "📥 Inbox", count: unreadCount },
                { id: "compose", label: "✉️ Compose" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`
                    whitespace-nowrap py-4 px-6 font-semibold text-sm flex items-center gap-2 transition-all relative
                    ${
                      activeTab === tab.id
                        ? "text-gray-900 bg-white shadow-sm"
                        : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
                    }
                  `}
                >
                  {tab.label}
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === tab.id ? 'bg-gray-600 text-white' : 'bg-gray-200 text-gray-700'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                  {activeTab === tab.id && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-gray-600 to-gray-700 rounded-t-full"></div>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === "inbox" && (
          <>
            {/* Filter Tabs */}
            <div className="bg-white border-x border-gray-100">
              <div className="border-b border-gray-200 bg-gray-50">
                <nav className="flex">
                  {[
                    { id: "ALL", label: "All Notifications", count: notifications.length },
                    { id: "UNREAD", label: "Unread", count: unreadCount },
                    { id: "READ", label: "Read", count: notifications.length - unreadCount },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setFilter(tab.id as typeof filter)}
                      className={`
                        whitespace-nowrap py-3 px-6 font-medium text-sm flex items-center gap-2 transition-all
                        ${
                          filter === tab.id
                            ? "text-gray-900 bg-white border-b-2 border-gray-600"
                            : "text-gray-600 hover:text-gray-900"
                        }
                      `}
                    >
                      {tab.label}
                      {tab.count > 0 && (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          filter === tab.id ? 'bg-gray-600 text-white' : 'bg-gray-200 text-gray-700'
                        }`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </div>
            </div>

            {/* Notifications List */}
            <div className="bg-white rounded-b-2xl shadow-xl border-x border-b border-gray-100 p-8">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-600"></div>
              <p className="mt-4 text-gray-600">Loading notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-dashed border-gray-300">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <p className="text-gray-500 mb-2 font-medium text-lg">
                {filter === "UNREAD" ? "No unread notifications" : filter === "READ" ? "No read notifications" : "No notifications yet"}
              </p>
              <p className="text-gray-400 text-sm">
                {filter === "ALL" && "You'll see notifications here when they arrive"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`relative border-2 rounded-xl p-6 transition-all hover:shadow-md ${
                    notification.isRead
                      ? 'bg-white border-gray-200'
                      : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${getNotificationColor(notification.notificationType)} flex items-center justify-center flex-shrink-0 shadow-md`}>
                      <span className="text-2xl">{getNotificationIcon(notification.notificationType)}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-gray-900 mb-1">
                            {notification.title}
                            {!notification.isRead && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                New
                              </span>
                            )}
                          </h3>
                          <p className="text-sm text-gray-600">{notification.message}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-4">
                        <span className="text-xs text-gray-500">
                          {new Date(notification.sentAt).toLocaleString()}
                        </span>

                        <div className="flex gap-2 ml-auto">
                          {!notification.isRead && (
                            <button
                              onClick={() => handleMarkAsRead(notification.id)}
                              className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors font-medium"
                            >
                              Mark as Read
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteNotification(notification.id)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
          </>
        )}

        {/* Compose Tab Content */}
        {activeTab === "compose" && (
          <div className="bg-white rounded-b-2xl shadow-xl border-x border-b border-gray-100 p-8">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">📨 Compose Notification</h2>

              <div className="space-y-6">
                {/* Notification Category */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Category *
                  </label>
                  <select
                    value={notificationCategory}
                    onChange={(e) => setNotificationCategory(e.target.value as typeof notificationCategory)}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-600 focus:border-gray-400 transition-all text-gray-900 font-medium bg-white"
                  >
                    <option value="announcement">📢 Announcement (General broadcast)</option>
                    <option value="contribution">💰 Contribution Update</option>
                    <option value="payout">💵 Payout Update</option>
                    <option value="double">🎯 Double Purchase Update</option>
                  </select>
                </div>

                {/* Notification Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Type *
                  </label>
                  <select
                    value={notificationType}
                    onChange={(e) => setNotificationType(e.target.value as any)}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-600 focus:border-gray-400 transition-all text-gray-900 font-medium bg-white"
                  >
                    <option value="INFO">ℹ️ Information</option>
                    <option value="SUCCESS">✅ Success</option>
                    <option value="WARNING">⚠️ Warning</option>
                    <option value="ERROR">❌ Error</option>
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={notificationTitle}
                    onChange={(e) => setNotificationTitle(e.target.value)}
                    placeholder="Enter notification title"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-600 focus:border-gray-400 transition-all text-gray-900 placeholder-gray-400 bg-white font-medium"
                  />
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Message *
                  </label>
                  <textarea
                    value={notificationMessage}
                    onChange={(e) => setNotificationMessage(e.target.value)}
                    placeholder="Enter notification message"
                    rows={5}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-600 focus:border-gray-400 transition-all resize-none text-gray-900 placeholder-gray-400 bg-white font-medium"
                  />
                </div>

                {/* Recipients */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Recipients *
                  </label>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-all">
                      <input
                        type="radio"
                        value="all"
                        checked={recipients === "all"}
                        onChange={(e) => setRecipients(e.target.value as typeof recipients)}
                        className="w-5 h-5 text-gray-600 focus:ring-gray-600"
                      />
                      <div>
                        <div className="font-semibold text-gray-900">All Members</div>
                        <div className="text-sm text-gray-600">Send to all members in the IKIMINA</div>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-all">
                      <input
                        type="radio"
                        value="specific"
                        checked={recipients === "specific"}
                        onChange={(e) => setRecipients(e.target.value as typeof recipients)}
                        className="w-5 h-5 text-gray-600 focus:ring-gray-600"
                      />
                      <div>
                        <div className="font-semibold text-gray-900">Specific Members</div>
                        <div className="text-sm text-gray-600">Choose individual members to notify</div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Member Selection (if specific) */}
                {recipients === "specific" && (
                  <div className="border-2 border-gray-200 rounded-xl p-6 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 mb-4">Select Members</h3>
                    {members.length === 0 ? (
                      <p className="text-gray-500 text-sm">Loading members...</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                        {members.map((member) => (
                          <label
                            key={member.id}
                            className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-all"
                          >
                            <input
                              type="checkbox"
                              checked={selectedMembers.includes(member.id)}
                              onChange={() => toggleMemberSelection(member.id)}
                              className="w-4 h-4 text-gray-600 focus:ring-gray-600 rounded"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-gray-900 text-sm truncate">{member.fullName}</div>
                              <div className="text-xs text-gray-500 truncate">{member.email}</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                    {selectedMembers.length > 0 && (
                      <p className="mt-3 text-sm text-gray-600 font-medium">
                        {selectedMembers.length} member(s) selected
                      </p>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={handleSendNotification}
                    disabled={loading || !notificationTitle || !notificationMessage || (recipients === "specific" && selectedMembers.length === 0)}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-700 hover:via-gray-600 hover:to-gray-700 transition-all shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Sending...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                        Send Notification
                      </>
                    )}
                  </button>
                  <button
                    onClick={resetComposeForm}
                    disabled={loading}
                    className="px-6 py-3 bg-white text-gray-700 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
