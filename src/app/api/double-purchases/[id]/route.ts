import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH - Update double purchase request status (approve/reject)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { status, rejectionReason, doubleRate } = body
    const { id } = await params

    console.log("PATCH request received:", { id, status, rejectionReason, doubleRate })

    if (!status || !["APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be APPROVED or REJECTED" },
        { status: 400 }
      )
    }

    if (status === "REJECTED" && !rejectionReason) {
      return NextResponse.json(
        { error: "Rejection reason is required when rejecting a request" },
        { status: 400 }
      )
    }

    const updateData: any = {
      status,
    }

    if (status === "APPROVED") {
      updateData.approvedAt = new Date()
      
      // Save double rate information if provided
      if (doubleRate) {
        const rate = typeof doubleRate === 'string' ? JSON.parse(doubleRate) : doubleRate
        updateData.doubleRateName = rate.name
        updateData.doubleRateAmount = rate.amount
      }
    } else if (status === "REJECTED") {
      updateData.rejectedAt = new Date()
      updateData.rejectionReason = rejectionReason
    }

    console.log("Updating DoublePurchase with:", updateData)

    const updatedRequest = await prisma.doublePurchase.update({
      where: { id },
      data: updateData,
      include: {
        share: {
          include: {
            member: true,
          },
        },
      },
    })

    console.log("DoublePurchase updated successfully:", updatedRequest.id)

    return NextResponse.json(updatedRequest)
  } catch (error: any) {
    console.error("Error updating double purchase request:", error)
    console.error("Error details:", {
      message: error.message,
      code: error.code,
      meta: error.meta
    })
    return NextResponse.json(
      { error: error.message || "Failed to update double purchase request" },
      { status: 500 }
    )
  }
}

// DELETE - Delete a double purchase request
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    await prisma.doublePurchase.delete({
      where: { id },
    })

    return NextResponse.json({ message: "Double purchase request deleted successfully" })
  } catch (error) {
    console.error("Error deleting double purchase request:", error)
    return NextResponse.json(
      { error: "Failed to delete double purchase request" },
      { status: 500 }
    )
  }
}
