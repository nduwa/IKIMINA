import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/contributions - Get all contributions
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Determine which IKIMINA's contributions to fetch
    let ikiminaId = null
    if (session.user.scope === "IKIMINA") {
      ikiminaId = session.user.ikiminaId
    }

    const contributions = await prisma.contribution.findMany({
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
        week: {
          select: {
            id: true,
            weekNumber: true,
            startDate: true,
            endDate: true,
          },
        },
      },
      orderBy: {
        paidAt: "desc",
      },
    })

    return NextResponse.json(contributions)
  } catch (error) {
    console.error("Error fetching contributions:", error)
    return NextResponse.json(
      { error: "Failed to fetch contributions" },
      { status: 500 }
    )
  }
}

// POST /api/contributions - Record a new contribution
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { shareId, cycleId, weekId, amount, isLate, arrears, penalties } = body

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

    // Create contribution
    const contribution = await prisma.$transaction(async (tx) => {
      const newContribution = await tx.contribution.create({
        data: {
          shareId,
          cycleId,
          weekId: weekId || null,
          ikiminaId,
          amount,
          isLate: isLate || false,
          arrears: arrears || 0,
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

      // Create associated penalties if provided
      // Penalties created with a contribution are marked as PAID by default
      // since the member is paying them along with the contribution
      if (penalties && Array.isArray(penalties) && penalties.length > 0) {
        for (const penalty of penalties) {
          await tx.penalty.create({
            data: {
              amount: penalty.amount,
              reason: penalty.reason || `Penalty for contribution in week ${weekId || 'N/A'}`,
              penaltyType: penalty.penaltyType || 'LATE_CONTRIBUTION',
              memberId: newContribution.share.member?.id || '',
              ikiminaId,
              contributionId: newContribution.id, // Link penalty to contribution
              isAutoCalculated: penalty.isAutoCalculated ?? true,
              isPaid: penalty.isPaid ?? true, // Default to PAID when created with contribution
            },
          })
        }
      }

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "CREATE",
          entityType: "Contribution",
          entityId: newContribution.id,
          newValue: JSON.stringify({
            shareId,
            cycleId,
            amount,
            shareNumber: newContribution.share.shareNumber,
            memberName: newContribution.share.member?.fullName,
            penaltiesCount: penalties?.length || 0,
          }),
        },
      })

      return newContribution
    })

    return NextResponse.json(contribution, { status: 201 })
  } catch (error) {
    console.error("Error creating contribution:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to create contribution"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
