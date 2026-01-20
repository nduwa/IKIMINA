import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// DELETE - Delete a revex entry
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Get the existing entry to check permissions
    const existingEntry = await prisma.revexEntry.findUnique({
      where: { id },
    })

    if (!existingEntry) {
      return NextResponse.json({ error: "Revex entry not found" }, { status: 404 })
    }

    // IKIMINA users can only delete their own data
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== existingEntry.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await prisma.revexEntry.delete({
      where: { id },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "DELETE_REVEX_ENTRY",
        entityType: "RevexEntry",
        entityId: id,
        oldValue: JSON.stringify(existingEntry),
      },
    })

    return NextResponse.json({ message: "Revex entry deleted successfully" })
  } catch (error) {
    console.error("Error deleting revex entry:", error)
    return NextResponse.json({ error: "Failed to delete revex entry" }, { status: 500 })
  }
}
