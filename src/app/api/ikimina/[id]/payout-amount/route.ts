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

// GET /api/ikimina/[id]/payout-amount - Get active payout amount for an IKIMINA
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = verifyMemberToken(request)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const ikiminaId = id

    // Verify the member belongs to this IKIMINA
    if (ikiminaId !== payload.ikiminaId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Get active payout amount
    const payoutAmount = await prisma.payoutAmount.findFirst({
      where: {
        ikiminaId,
        isActive: true,
      },
      select: {
        amount: true,
        description: true,
      },
    })

    if (!payoutAmount) {
      return NextResponse.json(
        { error: "No active payout amount found" },
        { status: 404 }
      )
    }

    return NextResponse.json({
      amount: payoutAmount.amount,
      description: payoutAmount.description,
    })
  } catch (error) {
    console.error("Error fetching payout amount:", error)
    return NextResponse.json(
      { error: "Failed to fetch payout amount" },
      { status: 500 }
    )
  }
}
