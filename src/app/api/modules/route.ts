import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET - Fetch all IKIMINA with their module activations
export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const ikiminaGroups = await prisma.iKIMINA.findMany({
      where: {
        isActive: true,
      },
      include: {
        moduleActivations: true,
      },
      orderBy: {
        name: "asc",
      },
    })

    const formatted = ikiminaGroups.map((ikimina) => ({
      id: ikimina.id,
      name: ikimina.name,
      location: ikimina.location || "",
      modules: ikimina.moduleActivations.map((mod) => ({
        moduleName: mod.moduleName,
        isActive: mod.isActive,
        activatedAt: mod.activatedAt.toISOString(),
      })),
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error("Error fetching modules:", error)
    return NextResponse.json({ error: "Failed to fetch modules" }, { status: 500 })
  }
}

// POST - Toggle module activation for an IKIMINA
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { ikiminaId, moduleName, isActive } = await request.json()

    if (!ikiminaId || !moduleName || typeof isActive !== "boolean") {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 })
    }

    // Check if module activation exists
    const existing = await prisma.moduleActivation.findUnique({
      where: {
        ikiminaId_moduleName: {
          ikiminaId,
          moduleName,
        },
      },
    })

    let moduleActivation

    if (existing) {
      // Update existing
      moduleActivation = await prisma.moduleActivation.update({
        where: {
          ikiminaId_moduleName: {
            ikiminaId,
            moduleName,
          },
        },
        data: {
          isActive,
          activatedAt: isActive ? new Date() : existing.activatedAt,
        },
      })
    } else {
      // Create new
      moduleActivation = await prisma.moduleActivation.create({
        data: {
          ikiminaId,
          moduleName,
          isActive,
        },
      })
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: isActive ? "ACTIVATE_MODULE" : "DEACTIVATE_MODULE",
        entityType: "ModuleActivation",
        entityId: moduleActivation.id,
        newValue: JSON.stringify({ ikiminaId, moduleName, isActive }),
      },
    })

    return NextResponse.json({ success: true, moduleActivation })
  } catch (error) {
    console.error("Error toggling module:", error)
    return NextResponse.json({ error: "Failed to toggle module" }, { status: 500 })
  }
}
