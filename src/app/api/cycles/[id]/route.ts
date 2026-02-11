import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH - Update cycle settings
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
    const { isActive, bankBalance, name, startDate, endDate, totalWeeks, totalMonths } = body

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

    // Collect update data
    const updateData: Record<string, any> = {}
    
    if (name !== undefined) updateData.name = name || null
    if (startDate !== undefined) updateData.startDate = new Date(startDate)
    if (endDate !== undefined) updateData.endDate = new Date(endDate)
    if (totalWeeks !== undefined) updateData.totalWeeks = totalWeeks || null
    if (totalMonths !== undefined) updateData.totalMonths = totalMonths || null
    if (bankBalance !== undefined) updateData.bankBalance = bankBalance

    // Handle isActive update with deactivation of other cycles
    if (isActive === true) {
      await prisma.$transaction([
        // Deactivate all cycles for this IKIMINA
        prisma.cycle.updateMany({
          where: {
            ikiminaId: cycle.ikiminaId,
            isActive: true,
          },
          data: { isActive: false },
        }),
        // Activate and update this cycle
        prisma.cycle.update({
          where: { id },
          data: { ...updateData, isActive: true },
        }),
      ])

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: "UPDATE_CYCLE",
          entityType: "CYCLE",
          entityId: id,
          newValue: JSON.stringify({ cycleNumber: cycle.cycleNumber, ...updateData, isActive: true }),
        },
      })

      return NextResponse.json({ 
        success: true, 
        message: `Cycle ${cycle.cycleNumber} updated and activated successfully` 
      })
    } else if (isActive === false) {
      updateData.isActive = false
    }

    // If there are updates to make
    if (Object.keys(updateData).length > 0) {
      await prisma.cycle.update({
        where: { id },
        data: updateData,
      })

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: "UPDATE_CYCLE",
          entityType: "CYCLE",
          entityId: id,
          newValue: JSON.stringify({ cycleNumber: cycle.cycleNumber, ...updateData }),
        },
      })

      return NextResponse.json({ 
        success: true, 
        message: `Cycle ${cycle.cycleNumber} updated successfully` 
      })
    }

    return NextResponse.json({ 
      success: true, 
      message: "No changes made" 
    })
  } catch (error) {
    console.error("Error updating cycle:", error)
    return NextResponse.json({ error: "Failed to update cycle" }, { status: 500 })
  }
}
