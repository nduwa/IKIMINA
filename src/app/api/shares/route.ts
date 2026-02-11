import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/shares - Get all shares for IKIMINA
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Determine which IKIMINA's shares to fetch
    let ikiminaId = null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId
    }

    // Build where clause - shares belong to an IKIMINA through their cycle
    const whereClause = ikiminaId
      ? {
          cycle: {
            ikiminaId,
          },
        }
      : {}

    const shares = await prisma.share.findMany({
      where: whereClause,
      include: {
        member: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            email: true,
            isActive: true,
          },
        },
        cycle: {
          select: {
            id: true,
            name: true,
            startDate: true,
            endDate: true,
            isActive: true,
            isCompleted: true,
          },
        },
      },
      orderBy: {
        shareNumber: "asc",
      },
    })

    // Check payout table to determine which shares have been paid out
    const shareIds = shares.map(s => s.id)
    const payouts = await prisma.payout.findMany({
      where: {
        shareId: { in: shareIds },
      },
      select: {
        shareId: true,
      },
    })

    const paidOutShareIds = new Set(payouts.map(p => p.shareId))

    // Update isPaidOut status based on Payout table records
    const sharesWithPayoutStatus = shares.map(share => ({
      ...share,
      isPaidOut: paidOutShareIds.has(share.id) || share.isPaidOut,
    }))

    return NextResponse.json(sharesWithPayoutStatus)
  } catch (error) {
    console.error("Error fetching shares:", error)
    return NextResponse.json(
      { error: "Failed to fetch shares" },
      { status: 500 }
    )
  }
}

// POST /api/shares - Create new shares
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { numberOfShares, ikiminaId, cycleId } = body

    // Validate required fields
    if (!numberOfShares || numberOfShares < 1) {
      return NextResponse.json(
        { error: "Number of shares must be at least 1" },
        { status: 400 }
      )
    }

    if (!cycleId) {
      return NextResponse.json(
        { error: "Cycle ID is required" },
        { status: 400 }
      )
    }

    // Determine which IKIMINA to create shares for
    let targetIkiminaId = ikiminaId
    if (session.user.scope === "IKIMINA") {
      targetIkiminaId = session.user.ikiminaId
    }

    if (!targetIkiminaId) {
      return NextResponse.json(
        { error: "IKIMINA ID is required" },
        { status: 400 }
      )
    }

    // Verify IKIMINA exists
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: targetIkiminaId },
    })

    if (!ikimina) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    // Verify cycle exists and belongs to this IKIMINA
    const cycle = await prisma.cycle.findUnique({
      where: { id: cycleId },
    })

    if (!cycle) {
      return NextResponse.json({ error: "Cycle not found" }, { status: 404 })
    }

    if (cycle.ikiminaId !== targetIkiminaId) {
      return NextResponse.json({ error: "Cycle does not belong to this IKIMINA" }, { status: 403 })
    }

    // Get the last share number globally (across all IKIMINAs)
    const lastShare = await prisma.share.findFirst({
      orderBy: {
        shareNumber: "desc",
      },
    })

    const nextShareNumber = (lastShare?.shareNumber || 0) + 1

    // Create shares in a transaction
    const shares = await prisma.$transaction(async (tx) => {
      const createdShares = []

      for (let i = 0; i < numberOfShares; i++) {
        const share = await tx.share.create({
          data: {
            shareNumber: nextShareNumber + i,
            isActive: true,
            isPaid: false,
            memberId: null, // Unassigned initially
            cycleId: cycle.id,
          },
        })
        createdShares.push(share)
      }

      // Create audit log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entityType: "Shares",
          entityId: `${nextShareNumber}-${nextShareNumber + numberOfShares - 1}`,
          userId: session.user.id,
          newValue: JSON.stringify({
            numberOfShares,
            startShareNumber: nextShareNumber,
            endShareNumber: nextShareNumber + numberOfShares - 1,
            ikiminaId: targetIkiminaId,
            cycleId: cycle.id,
            cycleName: cycle.name,
          }),
        },
      })

      return createdShares
    })

    return NextResponse.json(shares, { status: 201 })
  } catch (error) {
    console.error("Error creating shares:", error)
    return NextResponse.json(
      { error: "Failed to create shares" },
      { status: 500 }
    )
  }
}
