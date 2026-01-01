import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PUT /api/users/[id] - Update user
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { fullName, phone, nid, pid, role, scope, ikiminaId } = body

    // Validate required fields
    if (!fullName || !role || !scope) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Validate IKIMINA scope requires ikiminaId
    if (scope === "IKIMINA" && !ikiminaId) {
      return NextResponse.json(
        { error: "IKIMINA scope requires an IKIMINA group" },
        { status: 400 }
      )
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    })

    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if phone already exists (if changed)
    if (phone && phone !== existingUser.phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone },
      })

      if (existingPhone) {
        return NextResponse.json(
          { error: "Phone number already exists" },
          { status: 400 }
        )
      }
    }

    // Check if NID already exists (if changed)
    if (nid && nid !== existingUser.nid) {
      const existingNid = await prisma.user.findUnique({
        where: { nid },
      })

      if (existingNid) {
        return NextResponse.json(
          { error: "NID already exists" },
          { status: 400 }
        )
      }
    }

    // Check if PID already exists (if changed)
    if (pid && pid !== existingUser.pid) {
      const existingPid = await prisma.user.findUnique({
        where: { pid },
      })

      if (existingPid) {
        return NextResponse.json(
          { error: "PID already exists" },
          { status: 400 }
        )
      }
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        fullName,
        phone: phone || null,
        nid: nid || null,
        pid: pid || null,
        role,
        scope,
        ikiminaId: scope === "IKIMINA" ? ikiminaId : null,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE_USER",
        entityType: "User",
        entityId: updatedUser.id,
        oldValue: JSON.stringify({
          fullName: existingUser.fullName,
          phone: existingUser.phone,
          role: existingUser.role,
          scope: existingUser.scope,
        }),
        newValue: JSON.stringify({
          fullName: updatedUser.fullName,
          phone: updatedUser.phone,
          role: updatedUser.role,
          scope: updatedUser.scope,
        }),
        userId: session.user.id,
      },
    })

    return NextResponse.json({ message: "User updated successfully", user: updatedUser })
  } catch (error) {
    console.error("Error updating user:", error)
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    )
  }
}

// PATCH /api/users/[id] - Toggle user active status
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { isActive } = body

    if (typeof isActive !== "boolean") {
      return NextResponse.json(
        { error: "Invalid isActive value" },
        { status: 400 }
      )
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    })

    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Prevent self-deactivation
    if (session.user.id === id && !isActive) {
      return NextResponse.json(
        { error: "You cannot deactivate your own account" },
        { status: 400 }
      )
    }

    // Update user status
    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: isActive ? "ACTIVATE_USER" : "DEACTIVATE_USER",
        entityType: "User",
        entityId: updatedUser.id,
        oldValue: JSON.stringify({ isActive: existingUser.isActive }),
        newValue: JSON.stringify({ isActive: updatedUser.isActive }),
        userId: session.user.id,
      },
    })

    return NextResponse.json({
      message: `User ${isActive ? "activated" : "deactivated"} successfully`,
      user: updatedUser,
    })
  } catch (error) {
    console.error("Error toggling user status:", error)
    return NextResponse.json(
      { error: "Failed to update user status" },
      { status: 500 }
    )
  }
}
