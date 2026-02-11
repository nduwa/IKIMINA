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

    // Get member ID from the first share
    const firstShare = await prisma.share.findUnique({
      where: { id: shareIdsToProcess[0] },
      include: { member: true }
    })

    if (!firstShare || !firstShare.member) {
      return NextResponse.json(
        { error: "Share not found or has no member" },
        { status: 400 }
      )
    }

    const memberId = firstShare.member.id

    // Get all member's shares to check contributions
    const memberShares = await prisma.share.findMany({
      where: { memberId: memberId }
    })

    const memberShareIds = memberShares.map(s => s.id)

    // Check if any of the requested shares are already paid out
    const requestedShares = memberShares.filter(s => shareIdsToProcess.includes(s.id))
    const paidOutShares = requestedShares.filter(s => s.isPaidOut)
    
    if (paidOutShares.length > 0) {
      const paidOutShareNumbers = paidOutShares.map(s => `#${s.shareNumber}`).join(', ')
      return NextResponse.json(
        { error: `Cannot create double purchase request for paid out shares: ${paidOutShareNumbers}` },
        { status: 400 }
      )
    }

    // Check for unpaid penalties first
    const penalties = await prisma.penalty.findMany({
      where: {
        memberId: memberId,
        isPaid: false
      }
    })

    const totalPenalties = penalties.reduce((sum, p) => sum + (p.amount || 0), 0)

    if (totalPenalties > 0) {
      return NextResponse.json(
        { error: `Member has unpaid penalties of ${totalPenalties.toLocaleString()} RWF. All penalties must be paid before requesting a double purchase.` },
        { status: 400 }
      )
    }

    // Get active cycle
    const activeCycle = await prisma.cycle.findFirst({
      where: { ikiminaId: body.ikiminaId, isActive: true }
    })

    if (!activeCycle) {
      return NextResponse.json(
        { error: "No active cycle found" },
        { status: 400 }
      )
    }

    // Get IKIMINA settings for contribution amount
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: body.ikiminaId }
    })

    if (!ikimina) {
      return NextResponse.json(
        { error: "IKIMINA not found" },
        { status: 400 }
      )
    }

    const contributionAmountPerShare = ikimina.contributionAmount || 0

    // Get all contributions for member's shares in active cycle
    const contributions = await prisma.contribution.findMany({
      where: {
        shareId: { in: memberShareIds },
        cycleId: activeCycle.id
      },
      include: {
        week: true,
        cycle: true
      }
    })

    // Calculate arrears using the same method as contributions page
    const contributedWeeks = new Set(contributions.map(c => c.week?.weekNumber).filter(w => w))
    
    // Get current week to determine how many weeks have passed
    const currentWeek = await prisma.week.findFirst({
      where: {
        cycleId: activeCycle.id,
        isCurrent: true
      }
    })

    const currentWeekNumber = currentWeek?.weekNumber || 1
    
    let arrearsAmount = 0
    
    // Calculate arrears from missing past weeks
    let missingWeeks = 0
    for (let i = 1; i < currentWeekNumber; i++) {
      if (!contributedWeeks.has(i)) missingWeeks++
    }
    arrearsAmount = missingWeeks * contributionAmountPerShare * memberShares.length
    
    // Add shortfall from partial payments (excluding late fees/penalties)
    contributions.forEach(c => {
      if (c.arrears > 0 && c.week && c.week.weekNumber < currentWeekNumber) {
        const shortfall = Math.max(0, contributionAmountPerShare - c.amount)
        arrearsAmount += shortfall
      }
    })

    console.log('Double Purchase Request Validation (contributions page method):', {
      memberId,
      memberShares: memberShares.length,
      contributionAmountPerShare,
      currentWeekNumber,
      contributedWeeks: Array.from(contributedWeeks),
      missingWeeks,
      arrearsAmount
    })

    if (arrearsAmount > 0) {
      console.log(`Blocking request: arrearsAmount = ${arrearsAmount}`)
      return NextResponse.json(
        { error: `Member has outstanding contribution arrears of ${arrearsAmount.toLocaleString()} RWF. All arrears must be paid before requesting a double purchase.` },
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
