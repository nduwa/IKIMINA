import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/payouts - Get all payouts
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Determine which IKIMINA's payouts to fetch
    let ikiminaId = null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId
    }

    const payouts = await prisma.payout.findMany({
      where: ikiminaId ? { ikiminaId } : {},
      include: {
        share: {
          select: {
            id: true,
            shareNumber: true,
            member: {
              select: {
                id: true,
                fullName: true,
                phone: true,
              },
            },
            season: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        cycle: {
          select: {
            id: true,
            cycleNumber: true,
            startDate: true,
            endDate: true,
          },
        },
      },
      orderBy: {
        paidAt: "desc",
      },
    })

    return NextResponse.json(payouts)
  } catch (error) {
    console.error("Error fetching payouts:", error)
    return NextResponse.json(
      { error: "Failed to fetch payouts" },
      { status: 500 }
    )
  }
}

// POST /api/payouts - Record a new payout
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { shareId, cycleId, amount, payoutType } = body

    // Validate required fields
    if (!shareId || !cycleId || !amount) {
      return NextResponse.json(
        { error: "Share ID, Cycle ID, and Amount are required" },
        { status: 400 }
      )
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      )
    }

    // Verify share exists
    const share = await prisma.share.findUnique({
      where: { id: shareId },
      include: {
        member: {
          select: {
            ikiminaId: true,
          },
        },
        season: {
          select: {
            ikiminaId: true,
          },
        },
      },
    })

    if (!share) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 })
    }

    // Get IKIMINA ID from share's season
    const ikiminaId = share.season?.ikiminaId || share.member?.ikiminaId
    if (!ikiminaId) {
      return NextResponse.json(
        { error: "Cannot determine IKIMINA for this share" },
        { status: 400 }
      )
    }

    // Check permission
    if (session.user.scope === "IKIMINA" && session.user.ikiminaId !== ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Verify cycle exists and belongs to same IKIMINA
    const cycle = await prisma.cycle.findUnique({
      where: { id: cycleId },
    })

    if (!cycle) {
      return NextResponse.json({ error: "Cycle not found" }, { status: 404 })
    }

    if (cycle.ikiminaId !== ikiminaId) {
      return NextResponse.json(
        { error: "Cycle does not belong to the same IKIMINA" },
        { status: 400 }
      )
    }

    // Create payout
    const payout = await prisma.$transaction(async (tx) => {
      const newPayout = await tx.payout.create({
        data: {
          shareId,
          cycleId,
          ikiminaId,
          amount,
          payoutType: payoutType || "REGULAR",
          paidAt: new Date(),
        },
        include: {
          share: {
            select: {
              id: true,
              shareNumber: true,
              member: {
                select: {
                  id: true,
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
          cycle: {
            select: {
              id: true,
              cycleNumber: true,
            },
          },
        },
      })

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "CREATE",
          entityType: "Payout",
          entityId: newPayout.id,
          newValue: JSON.stringify({
            shareId,
            cycleId,
            amount,
            payoutType: payoutType || "REGULAR",
            shareNumber: newPayout.share.shareNumber,
            memberName: newPayout.share.member?.fullName,
          }),
        },
      })

      return newPayout
    })

    return NextResponse.json(payout, { status: 201 })
  } catch (error) {
    console.error("Error creating payout:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to create payout"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
