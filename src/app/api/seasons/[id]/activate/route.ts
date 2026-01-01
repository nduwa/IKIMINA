import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// PATCH /api/seasons/[id]/activate - Set season as active
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await context.params

    // Get the season
    const season = await prisma.season.findUnique({
      where: { id },
    })

    if (!season) {
      return NextResponse.json({ error: "Season not found" }, { status: 404 })
    }

    // Verify user has access to this season's IKIMINA
    if (session.user.scope === "IKIMINA" && season.ikiminaId !== session.user.ikiminaId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Deactivate all other seasons for this IKIMINA
    await prisma.season.updateMany({
      where: {
        ikiminaId: season.ikiminaId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    })

    // Activate this season
    const updatedSeason = await prisma.season.update({
      where: { id },
      data: {
        isActive: true,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entityType: "Season",
        entityId: season.id,
        userId: session.user.id,
        oldValue: JSON.stringify({ isActive: false }),
        newValue: JSON.stringify({ isActive: true }),
      },
    })

    return NextResponse.json(updatedSeason)
  } catch (error) {
    console.error("Error activating season:", error)
    return NextResponse.json(
      { error: "Failed to activate season" },
      { status: 500 }
    )
  }
}
