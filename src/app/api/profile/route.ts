import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        nid: true,
        pid: true,
        role: true,
        scope: true,
        isActive: true,
        createdAt: true,
        ikimina: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error("Error fetching profile:", error)
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { fullName, email, phone, nid, pid, currentPassword, newPassword } = body

    // Fetch current user
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // If changing password, verify current password
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to change password" },
          { status: 400 }
        )
      }

      const isPasswordValid = await bcrypt.compare(
        currentPassword,
        currentUser.passwordHash
      )

      if (!isPasswordValid) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 400 }
        )
      }

      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate email (if changed)
    if (email && email !== currentUser.email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email },
      })

      if (existingEmail) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate phone (if changed and provided)
    if (phone && phone !== currentUser.phone) {
      const existingPhone = await prisma.user.findFirst({
        where: { phone },
      })

      if (existingPhone) {
        return NextResponse.json(
          { error: "Phone number already in use" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate NID (if changed and provided)
    if (nid && nid !== currentUser.nid) {
      const existingNID = await prisma.user.findFirst({
        where: { nid },
      })

      if (existingNID) {
        return NextResponse.json(
          { error: "National ID already in use" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate PID (if changed and provided)
    if (pid && pid !== currentUser.pid) {
      const existingPID = await prisma.user.findFirst({
        where: { pid },
      })

      if (existingPID) {
        return NextResponse.json(
          { error: "Passport ID already in use" },
          { status: 400 }
        )
      }
    }

    // Prepare update data
    const updateData: any = {}
    if (fullName) updateData.fullName = fullName
    if (email) updateData.email = email
    if (phone !== undefined) updateData.phone = phone
    if (nid !== undefined) updateData.nid = nid
    if (pid !== undefined) updateData.pid = pid

    // Hash new password if provided
    if (newPassword) {
      updateData.passwordHash = await bcrypt.hash(newPassword, 10)
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        nid: true,
        pid: true,
        role: true,
        scope: true,
        isActive: true,
        createdAt: true,
        ikimina: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entityType: "User",
        entityId: session.user.id,
        userId: session.user.id,
        oldValue: JSON.stringify({
          fullName: currentUser.fullName,
          email: currentUser.email,
          phone: currentUser.phone,
        }),
        newValue: JSON.stringify({
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          phone: updatedUser.phone,
          passwordChanged: !!newPassword,
        }),
      },
    })

    return NextResponse.json({
      user: updatedUser,
      message: "Profile updated successfully",
    })
  } catch (error) {
    console.error("Error updating profile:", error)
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    )
  }
}
