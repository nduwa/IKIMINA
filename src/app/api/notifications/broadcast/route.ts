import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      title,
      message,
      notificationType,
      category,
      recipients,
      selectedMembers,
      ikiminaId,
    } = body

    console.log("Broadcast request:", { title, notificationType, category, recipients, ikiminaId, selectedMembersCount: selectedMembers?.length })

    // Validate required fields
    if (!title || !message || !notificationType || !ikiminaId) {
      console.error("Missing required fields:", { title: !!title, message: !!message, notificationType, ikiminaId })
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Get list of user IDs to send notifications to
    let userIds: string[] = []

    if (recipients === "all") {
      // Fetch all users from the IKIMINA
      const users = await prisma.user.findMany({
        where: { 
          ikiminaId,
          isActive: true,
        },
        select: { id: true },
      })
      userIds = users.map((u) => u.id)
    } else if (recipients === "specific" && selectedMembers && selectedMembers.length > 0) {
      // For specific members, we need to get users by matching email/phone
      // First get the member details
      const members = await prisma.member.findMany({
        where: { 
          id: { in: selectedMembers },
          ikiminaId,
        },
        select: { 
          email: true,
          phone: true,
        },
      })

      // Find users with matching emails or phones
      const emails = members.map(m => m.email).filter(Boolean) as string[]
      const phones = members.map(m => m.phone).filter(Boolean)

      const users = await prisma.user.findMany({
        where: {
          OR: [
            { email: { in: emails } },
            { phone: { in: phones } },
          ],
          ikiminaId,
        },
        select: { id: true },
      })

      userIds = users.map((u) => u.id)
    } else {
      return NextResponse.json(
        { error: "No recipients specified" },
        { status: 400 }
      )
    }

    if (userIds.length === 0) {
      return NextResponse.json(
        { error: "No users found to send notifications to" },
        { status: 400 }
      )
    }

    // Create notifications for all users
    const notifications = await prisma.notification.createMany({
      data: userIds.map((userId) => ({
        title,
        message,
        notificationType: notificationType.toUpperCase(),
        userId,
        ikiminaId,
        isRead: false,
        sentAt: new Date(),
      })),
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: `BROADCAST_NOTIFICATION_${category?.toUpperCase() || 'GENERAL'}`,
        entityType: "NOTIFICATION",
        entityId: "BROADCAST",
        userId: session.user.id,
        newValue: JSON.stringify({
          title,
          category,
          notificationType,
          recipientCount: userIds.length,
          recipients: recipients === "all" ? "all" : "specific",
          ikiminaId,
        }),
      },
    })

    return NextResponse.json({
      success: true,
      count: notifications.count,
      message: `Notification sent to ${notifications.count} member(s)`,
    })
  } catch (error) {
    console.error("Error broadcasting notification:", error)
    console.error("Error details:", error instanceof Error ? error.message : "Unknown error")
    console.error("Stack trace:", error instanceof Error ? error.stack : "No stack")
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to broadcast notification" },
      { status: 500 }
    )
  }
}
