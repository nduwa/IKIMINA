import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/role-permissions - Get all role permissions for the IKIMINA
export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only IKIMINA admins can access this
    if (session.user.scope !== "IKIMINA" || session.user.role !== "IKIMINA_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const ikiminaId = session.user.ikiminaId

    if (!ikiminaId) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    const rolePermissions = await prisma.rolePermission.findMany({
      where: { ikiminaId },
    })

    // Parse permissions JSON
    const result = rolePermissions.map((rp) => ({
      role: rp.role,
      permissions: JSON.parse(rp.permissions),
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching role permissions:", error)
    return NextResponse.json(
      { error: "Failed to fetch role permissions" },
      { status: 500 }
    )
  }
}

// POST /api/role-permissions - Save role permissions
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only IKIMINA admins can modify permissions
    if (session.user.scope !== "IKIMINA" || session.user.role !== "IKIMINA_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const ikiminaId = session.user.ikiminaId

    if (!ikiminaId) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    const body = await request.json()
    const { role, permissions } = body

    if (!role || !Array.isArray(permissions)) {
      return NextResponse.json(
        { error: "Role and permissions array are required" },
        { status: 400 }
      )
    }

    // Upsert the role permissions
    const rolePermission = await prisma.rolePermission.upsert({
      where: {
        ikiminaId_role: {
          ikiminaId,
          role,
        },
      },
      update: {
        permissions: JSON.stringify(permissions),
      },
      create: {
        ikiminaId,
        role,
        permissions: JSON.stringify(permissions),
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entityType: "RolePermission",
        entityId: rolePermission.id,
        userId: session.user.id,
        newValue: JSON.stringify({ role, permissions }),
      },
    })

    return NextResponse.json({
      success: true,
      role: rolePermission.role,
      permissions: JSON.parse(rolePermission.permissions),
    })
  } catch (error) {
    console.error("Error saving role permissions:", error)
    return NextResponse.json(
      { error: "Failed to save role permissions" },
      { status: 500 }
    )
  }
}
