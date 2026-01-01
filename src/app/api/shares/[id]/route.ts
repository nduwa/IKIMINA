import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH /api/shares/[id] - Update share (assign/unassign member)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { memberId, isActive } = body
    const { id: shareId } = await params

    // Validate share exists
    const share = await prisma.share.findUnique({
      where: { id: shareId },
      include: {
        member: {
          select: {
            id: true,
            fullName: true,
            ikiminaId: true,
          },
        },
        season: {
          select: {
            id: true,
            name: true,
            ikiminaId: true,
          },
        },
      },
    })

    if (!share) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 })
    }

    // Verify the member exists and belongs to the correct IKIMINA
    if (memberId) {
      const member = await prisma.member.findUnique({
        where: { id: memberId },
      })

      if (!member) {
        return NextResponse.json({ error: "Member not found" }, { status: 404 })
      }

      // Check if user has permission to assign this member
      if (session.user.scope === "IKIMINA") {
        if (member.ikiminaId !== session.user.ikiminaId) {
          return NextResponse.json(
            { error: "You can only assign members from your IKIMINA" },
            { status: 403 }
          )
        }
      }

      // Verify member belongs to the same IKIMINA as the season
      if (share.season && member.ikiminaId !== share.season.ikiminaId) {
        return NextResponse.json(
          { error: "Member must belong to the same IKIMINA as the season" },
          { status: 400 }
        )
      }
    }

    // Store old value for audit log
    const oldValue = share.member
      ? {
          memberId: share.member.id,
          memberName: share.member.fullName,
        }
      : null

    // Update the share
    const updatedShare = await prisma.$transaction(async (tx) => {
      // Prepare update data
      const updateData: any = {}
      if (memberId !== undefined) {
        updateData.memberId = memberId || null
      }
      if (isActive !== undefined) {
        updateData.isActive = isActive
      }

      const updated = await tx.share.update({
        where: { id: shareId },
        data: updateData,
        include: {
          member: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              email: true,
              isActive: true,
            },
          },
          season: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      })

      // Get the new member info for audit log (only if memberId is being updated)
      const newMember = memberId !== undefined && memberId
        ? await tx.member.findUnique({
            where: { id: memberId },
            select: {
              id: true,
              fullName: true,
            },
          })
        : null

      // Create audit log
      await tx.auditLog.create({
        data: {
          action: isActive !== undefined 
            ? (isActive ? "ACTIVATE" : "DEACTIVATE") 
            : memberId !== undefined
            ? (memberId ? "UPDATE" : "UNASSIGN")
            : "UPDATE",
          entityType: "Share",
          entityId: shareId,
          userId: session.user.id,
          oldValue: oldValue ? JSON.stringify(oldValue) : JSON.stringify({ isActive: share.isActive }),
          newValue: isActive !== undefined
            ? JSON.stringify({ isActive })
            : newMember
            ? JSON.stringify({
                memberId: newMember.id,
                memberName: newMember.fullName,
              })
            : JSON.stringify({ memberId: null }),
        },
      })

      return updated
    })

    return NextResponse.json(updatedShare)
  } catch (error) {
    console.error("Error updating share:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to update share"
    return NextResponse.json(
      { error: errorMessage, details: error instanceof Error ? error.stack : undefined },
      { status: 500 }
    )
  }
}

// DELETE /api/shares/[id] - Delete a share
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: shareId } = await params

    // Validate share exists
    const share = await prisma.share.findUnique({
      where: { id: shareId },
      include: {
        member: {
          select: {
            id: true,
            fullName: true,
            ikiminaId: true,
          },
        },
      },
    })

    if (!share) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 })
    }

    // Check if share can be deleted (e.g., not assigned, not used in payouts)
    const hasPayouts = await prisma.payout.count({
      where: { shareId: shareId },
    })

    if (hasPayouts > 0) {
      return NextResponse.json(
        { error: "Cannot delete share with existing payouts" },
        { status: 400 }
      )
    }

    // Delete the share
    await prisma.$transaction(async (tx) => {
      await tx.share.delete({
        where: { id: shareId },
      })

      // Create audit log
      await tx.auditLog.create({
        data: {
          action: "DELETE",
          entityType: "Share",
          entityId: shareId,
          userId: session.user.id,
          oldValue: JSON.stringify({
            shareNumber: share.shareNumber,
            memberId: share.member?.id,
            memberName: share.member?.fullName,
          }),
        },
      })
    })

    return NextResponse.json({ message: "Share deleted successfully" })
  } catch (error) {
    console.error("Error deleting share:", error)
    return NextResponse.json(
      { error: "Failed to delete share" },
      { status: 500 }
    )
  }
}
