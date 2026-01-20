import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH - Update a payout amount (mainly to set as active)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { amount, description, isActive } = await request.json()

    // Get the existing payout amount to check permissions
    const existingPayoutAmount = await prisma.payoutAmount.findUnique({
      where: { id },
    })

    if (!existingPayoutAmount) {
      return NextResponse.json({ error: "Payout amount not found" }, { status: 404 })
    }

    // IKIMINA users can only update their own data
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== existingPayoutAmount.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If setting as active, deactivate all other payout amounts for this IKIMINA
    if (isActive) {
      await prisma.payoutAmount.updateMany({
        where: { 
          ikiminaId: existingPayoutAmount.ikiminaId,
          id: { not: id },
          isActive: true 
        },
        data: { isActive: false },
      })
    }

    const updatedPayoutAmount = await prisma.payoutAmount.update({
      where: { id },
      data: {
        ...(amount !== undefined && { amount }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "UPDATE_PAYOUT_AMOUNT",
        entityType: "PayoutAmount",
        entityId: id,
        oldValue: JSON.stringify(existingPayoutAmount),
        newValue: JSON.stringify(updatedPayoutAmount),
      },
    })

    return NextResponse.json(updatedPayoutAmount)
  } catch (error) {
    console.error("Error updating payout amount:", error)
    return NextResponse.json({ error: "Failed to update payout amount" }, { status: 500 })
  }
}

// DELETE - Delete a payout amount
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Get the existing payout amount to check permissions
    const existingPayoutAmount = await prisma.payoutAmount.findUnique({
      where: { id },
    })

    if (!existingPayoutAmount) {
      return NextResponse.json({ error: "Payout amount not found" }, { status: 404 })
    }

    // IKIMINA users can only delete their own data
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== existingPayoutAmount.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Don't allow deleting the active payout amount
    if (existingPayoutAmount.isActive) {
      return NextResponse.json({ error: "Cannot delete the active payout amount" }, { status: 400 })
    }

    await prisma.payoutAmount.delete({
      where: { id },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "DELETE_PAYOUT_AMOUNT",
        entityType: "PayoutAmount",
        entityId: id,
        oldValue: JSON.stringify(existingPayoutAmount),
      },
    })

    return NextResponse.json({ message: "Payout amount deleted successfully" })
  } catch (error) {
    console.error("Error deleting payout amount:", error)
    return NextResponse.json({ error: "Failed to delete payout amount" }, { status: 500 })
  }
}
