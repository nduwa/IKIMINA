import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch all penalties
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const ikiminaId = searchParams.get("ikiminaId")

    if (!ikiminaId) {
      return NextResponse.json({ error: "IKIMINA ID required" }, { status: 400 })
    }

    const penalties = await prisma.penalty.findMany({
      where: { ikiminaId },
      include: {
        member: {
          select: {
            id: true,
            fullName: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(penalties)
  } catch (error) {
    console.error("Error fetching penalties:", error)
    return NextResponse.json(
      { error: "Failed to fetch penalties" },
      { status: 500 }
    )
  }
}
