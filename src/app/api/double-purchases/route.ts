import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch all double purchase requests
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

    const doubleRequests = await prisma.doublePurchase.findMany({
      where: { ikiminaId },
      include: {
        share: {
          include: {
            member: true,
          },
        },
      },
      orderBy: { requestedAt: "desc" },
    })

    return NextResponse.json(doubleRequests)
  } catch (error) {
    console.error("Error fetching double purchases:", error)
    return NextResponse.json(
      { error: "Failed to fetch double purchases" },
      { status: 500 }
    )
  }
}

// POST - Create a new double purchase request
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { shareId, shareIds, cost, remainingCycles, ikiminaId } = body

    // Support both single shareId and multiple shareIds
    const shareIdsToProcess = shareIds || (shareId ? [shareId] : [])

    if (!shareIdsToProcess.length || !cost || !ikiminaId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Check if there's already a pending request for any of these shares
    const existingRequests = await prisma.doublePurchase.findMany({
      where: {
        shareId: { in: shareIdsToProcess },
        status: "PENDING",
      },
      include: {
        share: true,
      },
    })

    if (existingRequests.length > 0) {
      const shareNumbers = existingRequests.map(r => `#${r.share.shareNumber}`).join(', ')
      return NextResponse.json(
        { error: `There is already a pending double purchase request for share(s): ${shareNumbers}` },
        { status: 400 }
      )
    }

    // Generate unique reference number (format: DP-YYYYMMDD-XXXXXX)
    const date = new Date()
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '')
    const randomNum = Math.floor(Math.random() * 1000000).toString().padStart(6, '0')
    const referenceNumber = `DP-${dateStr}-${randomNum}`

    // Create all double purchase records with the same reference number
    const doubleRequests = await prisma.$transaction(
      shareIdsToProcess.map((shareId: string) =>
        prisma.doublePurchase.create({
          data: {
            referenceNumber,
            share: {
              connect: { id: shareId }
            },
            ikimina: {
              connect: { id: ikiminaId }
            },
            cost: parseFloat(cost),
            remainingCycles: remainingCycles ? parseInt(remainingCycles) : 0,
            status: "PENDING",
          } as any,
          include: {
            share: {
              include: {
                member: true,
              },
            },
          },
        })
      )
    )

    return NextResponse.json({
      success: true,
      referenceNumber,
      requests: doubleRequests,
      count: doubleRequests.length
    }, { status: 201 })
  } catch (error) {
    console.error("Error creating double purchase request:", error)
    return NextResponse.json(
      { error: "Failed to create double purchase request" },
      { status: 500 }
    )
  }
}
