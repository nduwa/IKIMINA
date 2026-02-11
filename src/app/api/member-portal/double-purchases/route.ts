import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET || "member-portal-secret-key"

// Verify member token
function verifyMemberToken(request: Request) {
  const authHeader = request.headers.get("Authorization")
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }

  const token = authHeader.split(" ")[1]
  try {
    return jwt.verify(token, JWT_SECRET) as { memberId: string; ikiminaId: string }
  } catch {
    return null
  }
}

// GET /api/member-portal/double-purchases - Get member's double purchase requests
export async function GET(request: Request) {
  try {
    const payload = verifyMemberToken(request)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const memberId = searchParams.get("memberId")

    if (memberId !== payload.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Get member's shares
    const member = await prisma.member.findUnique({
      where: { id: memberId },
      include: {
        shares: {
          select: { id: true, shareNumber: true },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    const shareIds = member.shares.map((s) => s.id)
    const shareMap = new Map(member.shares.map((s) => [s.id, s.shareNumber]))

    // Get double purchases for member's shares
    const doublePurchases = await prisma.doublePurchase.findMany({
      where: {
        shareId: { in: shareIds },
      },
      orderBy: { requestedAt: "desc" },
    })

    const requests = doublePurchases.map((dp) => ({
      id: dp.id,
      shareNumber: shareMap.get(dp.shareId) || 0,
      status: dp.status,
      rateName: dp.doubleRateName || "Standard",
      rateAmount: dp.doubleRateAmount || 0,
      cost: dp.cost,
      requestedAt: dp.requestedAt.toISOString(),
    }))

    return NextResponse.json({ requests })
  } catch (error) {
    console.error("Error fetching double purchases:", error)
    return NextResponse.json(
      { error: "Failed to fetch double purchases" },
      { status: 500 }
    )
  }
}

// POST /api/member-portal/double-purchases - Request a double purchase
export async function POST(request: Request) {
  try {
    const payload = verifyMemberToken(request)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { shareIds } = body

    if (!shareIds || !Array.isArray(shareIds) || shareIds.length === 0) {
      return NextResponse.json(
        { error: "At least one share must be selected" },
        { status: 400 }
      )
    }

    // Verify all shares belong to the member
    const shares = await prisma.share.findMany({
      where: {
        id: { in: shareIds },
        memberId: payload.memberId,
      },
    })

    if (shares.length !== shareIds.length) {
      return NextResponse.json(
        { error: "One or more shares not found or do not belong to you" },
        { status: 404 }
      )
    }

    // Check if any shares are already paid out
    const paidOutShares = shares.filter(s => s.isPaidOut)
    if (paidOutShares.length > 0) {
      const paidOutShareNumbers = paidOutShares.map(s => `#${s.shareNumber}`).join(', ')
      return NextResponse.json(
        { error: `Cannot request double purchase for paid out shares: ${paidOutShareNumbers}` },
        { status: 400 }
      )
    }

    // Check for existing pending requests
    const existingRequests = await prisma.doublePurchase.findMany({
      where: {
        shareId: { in: shareIds },
        status: { in: ["PENDING", "APPROVED"] },
      },
    })

    if (existingRequests.length > 0) {
      const existingShareNumbers = await prisma.share.findMany({
        where: { id: { in: existingRequests.map(r => r.shareId) } },
        select: { shareNumber: true }
      })
      const shareNums = existingShareNumbers.map(s => `#${s.shareNumber}`).join(', ')
      return NextResponse.json(
        { error: `Double purchase request already exists for shares: ${shareNums}` },
        { status: 400 }
      )
    }

    // Check member has no arrears or unpaid penalties
    const penalties = await prisma.penalty.findMany({
      where: { memberId: payload.memberId, isPaid: false },
    })

    if (penalties.length > 0) {
      return NextResponse.json(
        { error: "You have unpaid penalties. Please pay them before requesting double." },
        { status: 400 }
      )
    }

    // Get IKIMINA settings
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: payload.ikiminaId },
      select: { doublePurchaseEnabled: true },
    })

    if (!ikimina?.doublePurchaseEnabled) {
      return NextResponse.json(
        { error: "Double purchase is not enabled for this IKIMINA" },
        { status: 400 }
      )
    }

    // Get active payout amount (base payout rate)
    const payoutAmount = await prisma.payoutAmount.findFirst({
      where: {
        ikiminaId: payload.ikiminaId,
        isActive: true,
      },
      select: { amount: true },
    })

    if (!payoutAmount) {
      return NextResponse.json(
        { error: "No payout amount configured" },
        { status: 400 }
      )
    }

    // Create double purchase requests for all selected shares
    // Cost is set to the base payout amount
    // doubleRateName and doubleRateAmount will be set at approval time
    const doublePurchases = await Promise.all(
      shareIds.map(async (shareId) => {
        const referenceNumber = `DP-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
        
        return prisma.doublePurchase.create({
          data: {
            referenceNumber,
            cost: payoutAmount.amount,
            doubleRateName: null,
            doubleRateAmount: null,
            status: "PENDING",
            shareId,
            ikiminaId: payload.ikiminaId,
          },
        })
      })
    )

    return NextResponse.json({
      success: true,
      count: doublePurchases.length,
      references: doublePurchases.map(dp => dp.referenceNumber),
    })
  } catch (error) {
    console.error("Error creating double purchase:", error)
    return NextResponse.json(
      { error: "Failed to create double purchase request" },
      { status: 500 }
    )
  }
}
