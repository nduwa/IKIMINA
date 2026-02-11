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

// GET /api/member-portal/shares - Get member's shares with double purchase status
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
          orderBy: { shareNumber: "asc" },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    // Get double purchase requests for these shares
    const shareIds = member.shares.map((s) => s.id)
    const doublePurchases = await prisma.doublePurchase.findMany({
      where: {
        shareId: { in: shareIds },
        status: { in: ["PENDING", "APPROVED", "PAID_OUT"] },
      },
    })

    // Check payout table to determine which shares have been paid out
    const payouts = await prisma.payout.findMany({
      where: {
        shareId: { in: shareIds },
      },
      select: {
        shareId: true,
      },
    })

    const paidOutShareIds = new Set(payouts.map(p => p.shareId))

    const sharesWithDouble = member.shares.map((share) => {
      const hasDoublePurchase = doublePurchases.some(
        (dp) => dp.shareId === share.id
      )
      const isPaidOut = paidOutShareIds.has(share.id) || share.isPaidOut
      
      return {
        id: share.id,
        shareNumber: share.shareNumber,
        hasDoublePurchase,
        isPaidOut,
      }
    })

    return NextResponse.json({ shares: sharesWithDouble })
  } catch (error) {
    console.error("Error fetching shares:", error)
    return NextResponse.json(
      { error: "Failed to fetch shares" },
      { status: 500 }
    )
  }
}
