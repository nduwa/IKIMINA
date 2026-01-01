import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { fullName, email, phone, nid, pid, address } = body

    // Fetch current member
    const currentMember = await prisma.member.findUnique({
      where: { id },
    })

    if (!currentMember) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    // Check authorization
    if (
      session.user.scope === "IKIMINA" &&
      currentMember.ikiminaId !== session.user.ikiminaId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Check for duplicate phone if changed
    if (phone && phone !== currentMember.phone) {
      const existingPhone = await prisma.member.findFirst({
        where: {
          phone,
          ikiminaId: currentMember.ikiminaId,
          NOT: { id },
        },
      })

      if (existingPhone) {
        return NextResponse.json(
          { error: "Phone number already in use" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate email if changed and provided
    if (email && email !== currentMember.email) {
      const existingEmail = await prisma.member.findFirst({
        where: {
          email,
          ikiminaId: currentMember.ikiminaId,
          NOT: { id },
        },
      })

      if (existingEmail) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate NID if changed and provided
    if (nid && nid !== currentMember.nid) {
      const existingNID = await prisma.member.findFirst({
        where: { nid, NOT: { id } },
      })

      if (existingNID) {
        return NextResponse.json(
          { error: "National ID already in use" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate PID if changed and provided
    if (pid && pid !== currentMember.pid) {
      const existingPID = await prisma.member.findFirst({
        where: { pid, NOT: { id } },
      })

      if (existingPID) {
        return NextResponse.json(
          { error: "Passport ID already in use" },
          { status: 400 }
        )
      }
    }

    // Update member
    const updatedMember = await prisma.member.update({
      where: { id },
      data: {
        fullName,
        email: email || null,
        phone,
        nid: nid || null,
        pid: pid || null,
        address: address || null,
      },
      include: {
        ikimina: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
        shares: {
          select: {
            id: true,
            shareNumber: true,
            isActive: true,
            isPaid: true,
          },
        },
        _count: {
          select: {
            loans: true,
            penalties: true,
          },
        },
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entityType: "Member",
        entityId: id,
        userId: session.user.id,
        oldValue: JSON.stringify({
          fullName: currentMember.fullName,
          email: currentMember.email,
          phone: currentMember.phone,
        }),
        newValue: JSON.stringify({
          fullName: updatedMember.fullName,
          email: updatedMember.email,
          phone: updatedMember.phone,
        }),
      },
    })

    return NextResponse.json(updatedMember)
  } catch (error) {
    console.error("Error updating member:", error)
    return NextResponse.json(
      { error: "Failed to update member" },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { action } = body

    const member = await prisma.member.findUnique({
      where: { id },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    // Check authorization
    if (
      session.user.scope === "IKIMINA" &&
      member.ikiminaId !== session.user.ikiminaId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    if (action === "toggle-status") {
      const updatedMember = await prisma.member.update({
        where: { id },
        data: { isActive: !member.isActive },
        include: {
          ikimina: {
            select: {
              id: true,
              name: true,
              location: true,
            },
          },
          shares: true,
          _count: {
            select: {
              loans: true,
              penalties: true,
            },
          },
        },
      })

      // Create audit log
      await prisma.auditLog.create({
        data: {
          action: "UPDATE",
          entityType: "Member",
          entityId: id,
          userId: session.user.id,
          oldValue: JSON.stringify({ isActive: member.isActive }),
          newValue: JSON.stringify({ isActive: updatedMember.isActive }),
        },
      })

      return NextResponse.json(updatedMember)
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error updating member:", error)
    return NextResponse.json(
      { error: "Failed to update member" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const member = await prisma.member.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            loans: true,
            shares: true,
          },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    // Prevent deletion if member has active loans or shares
    if (member._count.loans > 0 || member._count.shares > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete member with active loans or shares. Deactivate instead.",
        },
        { status: 400 }
      )
    }

    await prisma.member.delete({
      where: { id },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entityType: "Member",
        entityId: id,
        userId: session.user.id,
        oldValue: JSON.stringify({
          fullName: member.fullName,
          phone: member.phone,
        }),
      },
    })

    return NextResponse.json({ message: "Member deleted successfully" })
  } catch (error) {
    console.error("Error deleting member:", error)
    return NextResponse.json(
      { error: "Failed to delete member" },
      { status: 500 }
    )
  }
}
