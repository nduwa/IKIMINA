import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH - Update a share amount (set as default, activate/deactivate)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { amount, description, isDefault, isActive } = await request.json()

    // Get the existing share amount to check permissions
    const existingShareAmount = await prisma.shareAmount.findUnique({
      where: { id },
    })

    if (!existingShareAmount) {
      return NextResponse.json({ error: "Share amount not found" }, { status: 404 })
    }

    // IKIMINA users can only update their own data
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== existingShareAmount.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If setting as default, remove default flag from all other share amounts for this IKIMINA
    if (isDefault) {
      await prisma.shareAmount.updateMany({
        where: { 
          ikiminaId: existingShareAmount.ikiminaId,
          id: { not: id },
          isDefault: true 
        },
        data: { isDefault: false },
      })
    }

    const updatedShareAmount = await prisma.shareAmount.update({
      where: { id },
      data: {
        ...(amount !== undefined && { amount }),
        ...(description !== undefined && { description }),
        ...(isDefault !== undefined && { isDefault }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "UPDATE_SHARE_AMOUNT",
        entityType: "ShareAmount",
        entityId: id,
        oldValue: JSON.stringify(existingShareAmount),
        newValue: JSON.stringify(updatedShareAmount),
      },
    })

    return NextResponse.json(updatedShareAmount)
  } catch (error) {
    console.error("Error updating share amount:", error)
    return NextResponse.json({ error: "Failed to update share amount" }, { status: 500 })
  }
}

// DELETE - Delete a share amount
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Get the existing share amount to check permissions
    const existingShareAmount = await prisma.shareAmount.findUnique({
      where: { id },
    })

    if (!existingShareAmount) {
      return NextResponse.json({ error: "Share amount not found" }, { status: 404 })
    }

    // IKIMINA users can only delete their own data
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== existingShareAmount.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Don't allow deleting the default share amount
    if (existingShareAmount.isDefault) {
      return NextResponse.json({ error: "Cannot delete the default share amount. Set another amount as default first." }, { status: 400 })
    }

    await prisma.shareAmount.delete({
      where: { id },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "DELETE_SHARE_AMOUNT",
        entityType: "ShareAmount",
        entityId: id,
        oldValue: JSON.stringify(existingShareAmount),
      },
    })

    return NextResponse.json({ message: "Share amount deleted successfully" })
  } catch (error) {
    console.error("Error deleting share amount:", error)
    return NextResponse.json({ error: "Failed to delete share amount" }, { status: 500 })
  }
}
