import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const AVAILABLE_MODULES = [
  "CONTRIBUTIONS",
  "LOANS",
  "PAYOUTS",
  "DOUBLE_PURCHASE",
  "PENALTIES",
  "REPORTS",
]

// POST - Activate all modules for an IKIMINA
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { ikiminaId } = await request.json()

    if (!ikiminaId) {
      return NextResponse.json({ error: "IKIMINA ID is required" }, { status: 400 })
    }

    // Verify IKIMINA exists
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: ikiminaId },
    })

    if (!ikimina) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    // Activate all modules
    const activations = await Promise.all(
      AVAILABLE_MODULES.map(async (moduleName) => {
        return prisma.moduleActivation.upsert({
          where: {
            ikiminaId_moduleName: {
              ikiminaId,
              moduleName,
            },
          },
          update: {
            isActive: true,
            activatedAt: new Date(),
          },
          create: {
            ikiminaId,
            moduleName,
            isActive: true,
          },
        })
      })
    )

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "ACTIVATE_ALL_MODULES",
        entityType: "ModuleActivation",
        entityId: ikiminaId,
        newValue: JSON.stringify({ ikiminaId, modules: AVAILABLE_MODULES }),
      },
    })

    return NextResponse.json({ success: true, activations })
  } catch (error) {
    console.error("Error activating all modules:", error)
    return NextResponse.json({ error: "Failed to activate all modules" }, { status: 500 })
  }
}
