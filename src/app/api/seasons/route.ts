import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/seasons - Get all seasons for IKIMINA
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Determine which IKIMINA's seasons to fetch
    let ikiminaId = null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId
    }

    const seasons = await prisma.season.findMany({
      where: ikiminaId ? { ikiminaId } : undefined,
      include: {
        _count: {
          select: {
            shares: true,
          },
        },
      },
      orderBy: {
        year: "desc",
      },
    })

    return NextResponse.json(seasons)
  } catch (error) {
    console.error("Error fetching seasons:", error)
    return NextResponse.json(
      { error: "Failed to fetch seasons" },
      { status: 500 }
    )
  }
}

// POST /api/seasons - Create new season
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { name, year, startDate, endDate } = body

    // Validate required fields
    if (!name || !year || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Name, year, start date, and end date are required" },
        { status: 400 }
      )
    }

    // Determine which IKIMINA to create season for
    let targetIkiminaId = session.user.ikiminaId
    if (!targetIkiminaId) {
      return NextResponse.json(
        { error: "IKIMINA ID is required" },
        { status: 400 }
      )
    }

    // Check if season with same name already exists
    const existingSeason = await prisma.season.findFirst({
      where: {
        ikiminaId: targetIkiminaId,
        name,
      },
    })

    if (existingSeason) {
      return NextResponse.json(
        { error: "A season with this name already exists" },
        { status: 400 }
      )
    }

    // Create season
    const season = await prisma.season.create({
      data: {
        name,
        year: parseInt(year),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isActive: false,
        ikiminaId: targetIkiminaId,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entityType: "Season",
        entityId: season.id,
        userId: session.user.id,
        newValue: JSON.stringify({
          name: season.name,
          year: season.year,
          startDate: season.startDate,
          endDate: season.endDate,
        }),
      },
    })

    return NextResponse.json(season, { status: 201 })
  } catch (error) {
    console.error("Error creating season:", error)
    return NextResponse.json(
      { error: "Failed to create season" },
      { status: 500 }
    )
  }
}
