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
    const memberId = searchParams.get("memberId")
    const isPaidParam = searchParams.get("isPaid")

    const whereClause: any = {}
    if (ikiminaId) whereClause.ikiminaId = ikiminaId
    if (memberId) whereClause.memberId = memberId
    if (isPaidParam !== null) whereClause.isPaid = isPaidParam === "true"

    const penalties = await prisma.penalty.findMany({
      where: whereClause,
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

    return NextResponse.json({ penalties, count: penalties.length })
  } catch (error) {
    console.error("Error fetching penalties:", error)
    return NextResponse.json(
      { error: "Failed to fetch penalties" },
      { status: 500 }
    )
  }
}
