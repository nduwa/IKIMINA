import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import jwt from "jsonwebtoken"
import { getCurrentWeekPeriod, getWeekNumberInCycle } from "@/lib/week-utils"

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

// GET /api/member-portal/current-cycle - Get current cycle and week info
export async function GET(request: Request) {
  try {
    const payload = verifyMemberToken(request)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get active cycle
    const activeCycle = await prisma.cycle.findFirst({
      where: {
        ikiminaId: payload.ikiminaId,
        isActive: true,
      },
      include: {
        weeks: {
          orderBy: { weekNumber: 'asc' },
        },
      },
    })

    if (!activeCycle) {
      return NextResponse.json({ 
        cycleName: null,
        cycleNumber: null,
        weekNumber: null,
        weekStartDate: null,
        weekEndDate: null,
        totalWeeks: null,
      })
    }

    // Calculate current week based on dates
    const now = new Date()
    const currentWeekNumber = getWeekNumberInCycle(now, activeCycle.startDate)
    
    // Get the week period for display
    const { startDate, endDate } = getCurrentWeekPeriod()
    
    // Find the matching week in the database (if exists)
    const currentWeek = activeCycle.weeks.find(w => w.weekNumber === currentWeekNumber)

    return NextResponse.json({ 
      cycleName: activeCycle.name,
      cycleNumber: activeCycle.cycleNumber,
      weekNumber: currentWeekNumber,
      weekStartDate: currentWeek?.startDate?.toISOString() || startDate.toISOString(),
      weekEndDate: currentWeek?.endDate?.toISOString() || endDate.toISOString(),
      totalWeeks: activeCycle.totalWeeks,
    })
  } catch (error) {
    console.error("Error fetching current cycle:", error)
    return NextResponse.json(
      { error: "Failed to fetch current cycle" },
      { status: 500 }
    )
  }
}
