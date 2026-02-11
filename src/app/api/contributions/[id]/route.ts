import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// DELETE /api/contributions/[id] - Delete a contribution
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Verify contribution exists
    const contribution = await prisma.contribution.findUnique({
      where: { id },
    })

    if (!contribution) {
      return NextResponse.json(
        { error: "Contribution not found" },
        { status: 404 }
      )
    }

    // Check permissions
    if (
      session.user.scope === "IKIMINA" &&
      contribution.ikiminaId !== session.user.ikiminaId
    ) {
      return NextResponse.json(
        { error: "Unauthorized to delete this contribution" },
        { status: 403 }
      )
    }

    // Delete the contribution
    // Note: Related penalties will be automatically deleted due to CASCADE constraint
    await prisma.contribution.delete({
      where: { id },
    })

    return NextResponse.json(
      { message: "Contribution deleted successfully. Related penalties were also removed." },
      { status: 200 }
    )
  } catch (error) {
    console.error("Error deleting contribution:", error)
    return NextResponse.json(
      { error: "Failed to delete contribution" },
      { status: 500 }
    )
  }
}
