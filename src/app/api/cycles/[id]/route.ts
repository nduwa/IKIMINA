import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH - Activate or deactivate a cycle, or update bank balance
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { isActive, bankBalance } = body

    // Get the cycle to check permissions
    const cycle = await prisma.cycle.findUnique({
      where: { id },
      include: { ikimina: true },
    })

    if (!cycle) {
      return NextResponse.json({ error: "Cycle not found" }, { status: 404 })
    }

    // Check permissions
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== cycle.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Handle bank balance update
    if (bankBalance !== undefined) {
      await prisma.cycle.update({
        where: { id },
        data: { bankBalance },
      })

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: "UPDATE_CYCLE_BANK_BALANCE",
          entityType: "CYCLE",
          entityId: id,
          newValue: JSON.stringify({ cycleNumber: cycle.cycleNumber, bankBalance }),
        },
      })

      return NextResponse.json({ 
        success: true, 
        message: `Bank balance updated for Cycle ${cycle.cycleNumber}` 
      })
    }

    // Handle isActive update
    if (typeof isActive !== "boolean") {
      return NextResponse.json({ error: "isActive must be a boolean" }, { status: 400 })
    }

    // If activating this cycle, deactivate all other cycles for the same IKIMINA
    if (isActive) {
      await prisma.$transaction([
        // Deactivate all cycles for this IKIMINA
        prisma.cycle.updateMany({
          where: {
            ikiminaId: cycle.ikiminaId,
            isActive: true,
          },
          data: { isActive: false },
        }),
        // Activate this cycle
        prisma.cycle.update({
          where: { id },
          data: { isActive: true },
        }),
      ])

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: "ACTIVATE_CYCLE",
          entityType: "CYCLE",
          entityId: id,
          newValue: JSON.stringify({ cycleNumber: cycle.cycleNumber, isActive: true }),
        },
      })

      return NextResponse.json({ 
        success: true, 
        message: `Cycle ${cycle.cycleNumber} activated successfully` 
      })
    } else {
      // Deactivate this cycle
      await prisma.cycle.update({
        where: { id },
        data: { isActive: false },
      })

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: "DEACTIVATE_CYCLE",
          entityType: "CYCLE",
          entityId: id,
          newValue: JSON.stringify({ cycleNumber: cycle.cycleNumber, isActive: false }),
        },
      })

      return NextResponse.json({ 
        success: true, 
        message: `Cycle ${cycle.cycleNumber} deactivated successfully` 
      })
    }
  } catch (error) {
    console.error("Error updating cycle status:", error)
    return NextResponse.json({ error: "Failed to update cycle status" }, { status: 500 })
  }
}
