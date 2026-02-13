import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PUT /api/payouts/[id] - Update an existing payout
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: payoutId } = await params
    const body = await request.json()
    const { amount, payoutType } = body

    // Validate required fields
    if (!amount) {
      return NextResponse.json(
        { error: "Amount is required" },
        { status: 400 }
      )
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      )
    }

    // Verify payout exists
    const existingPayout = await prisma.payout.findUnique({
      where: { id: payoutId },
      include: {
        share: {
          include: {
            member: true,
          },
        },
      },
    })

    if (!existingPayout) {
      return NextResponse.json(
        { error: "Payout not found" },
        { status: 404 }
      )
    }

    // Check permissions
    if (session.user.scope === "IKIMINA" && 
        existingPayout.ikiminaId !== session.user.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Update payout
    const updatedPayout = await prisma.payout.update({
      where: { id: payoutId },
      data: {
        amount,
        payoutType: payoutType || "REGULAR",
      },
      include: {
        share: {
          select: {
            id: true,
            shareNumber: true,
            member: {
              select: {
                id: true,
                fullName: true,
                phone: true,
              },
            },
          },
        },
        cycle: {
          select: {
            id: true,
            cycleNumber: true,
            startDate: true,
            endDate: true,
          },
        },
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "PAYOUT_UPDATED",
        entityType: "PAYOUT",
        entityId: updatedPayout.id,
        oldValue: JSON.stringify({
          amount: existingPayout.amount,
          payoutType: existingPayout.payoutType,
        }),
        newValue: JSON.stringify({
          amount: updatedPayout.amount,
          payoutType: updatedPayout.payoutType,
        }),
        userId: session.user.id,
      },
    })

    return NextResponse.json(updatedPayout)
  } catch (error) {
    console.error("Error updating payout:", error)
    return NextResponse.json(
      { error: "Failed to update payout" },
      { status: 500 }
    )
  }
}

// DELETE /api/payouts/[id] - Delete a payout
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id: payoutId } = await params

    // Verify payout exists
    const existingPayout = await prisma.payout.findUnique({
      where: { id: payoutId },
      include: {
        share: {
          include: {
            member: true,
          },
        },
        cycle: true,
      },
    })

    if (!existingPayout) {
      return NextResponse.json(
        { error: "Payout not found" },
        { status: 404 }
      )
    }

    // Check permissions
    if (session.user.scope === "IKIMINA" && 
        existingPayout.ikiminaId !== session.user.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Delete payout
    await prisma.payout.delete({
      where: { id: payoutId },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "PAYOUT_DELETED",
        entityType: "PAYOUT",
        entityId: payoutId,
        oldValue: JSON.stringify({
          shareNumber: existingPayout.share.shareNumber,
          memberName: existingPayout.share.member?.fullName || 'Unknown',
          amount: existingPayout.amount,
          payoutType: existingPayout.payoutType,
          cycleNumber: existingPayout.cycle.cycleNumber,
        }),
        userId: session.user.id,
      },
    })

    return NextResponse.json({ message: "Payout deleted successfully" })
  } catch (error) {
    console.error("Error deleting payout:", error)
    return NextResponse.json(
      { error: "Failed to delete payout" },
      { status: 500 }
    )
  }
}
