import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hash } from "bcryptjs"

// GET - Fetch all IKIMINA groups
export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const ikiminaGroups = await prisma.iKIMINA.findMany({
      include: {
        _count: {
          select: {
            members: true,
            contributions: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    // Calculate total contributions for each IKIMINA
    const groupsWithStats = await Promise.all(
      ikiminaGroups.map(async (group) => {
        const contributions = await prisma.contribution.aggregate({
          where: {
            ikiminaId: group.id,
          },
          _sum: {
            amount: true,
          },
        })

        return {
          id: group.id,
          name: group.name,
          location: group.location || "",
          description: group.description,
          members: group._count.members,
          totalContributions: contributions._sum.amount || 0,
          status: group.isActive ? "Active" : "Inactive",
          isActive: group.isActive,
          createdAt: group.createdAt.toISOString().split("T")[0],
        }
      })
    )

    return NextResponse.json(groupsWithStats)
  } catch (error) {
    console.error("Error fetching IKIMINA:", error)
    return NextResponse.json({ error: "Failed to fetch IKIMINA groups" }, { status: 500 })
  }
}

// POST - Create new IKIMINA group
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { name, location, description, adminName, adminEmail, adminPhone } = body

    // Validate required fields
    if (!name || !adminName || !adminEmail) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check if IKIMINA name already exists
    const existingIKIMINA = await prisma.iKIMINA.findFirst({
      where: { name },
    })

    if (existingIKIMINA) {
      return NextResponse.json({ error: "IKIMINA with this name already exists" }, { status: 409 })
    }

    // Check if admin email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail },
    })

    if (existingUser) {
      return NextResponse.json({ error: "Admin email already exists" }, { status: 409 })
    }

    // Check if admin phone already exists (if provided)
    if (adminPhone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone: adminPhone },
      })

      if (existingPhone) {
        return NextResponse.json({ error: "Admin phone number already exists" }, { status: 409 })
      }
    }

    // Create IKIMINA group
    const ikimina = await prisma.iKIMINA.create({
      data: {
        name,
        location,
        description,
        isActive: true,
        createdById: session.user.id,
      },
    })

    // Create admin user for the IKIMINA
    const defaultPassword = "Password123!" // This should be changed on first login
    const hashedPassword = await hash(defaultPassword, 10)

    const adminUser = await prisma.user.create({
      data: {
        fullName: adminName,
        email: adminEmail,
        phone: adminPhone,
        passwordHash: hashedPassword,
        role: "IKIMINA_ADMIN",
        scope: "IKIMINA",
        ikiminaId: ikimina.id,
        isActive: true,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CREATE_IKIMINA",
        entityType: "IKIMINA",
        entityId: ikimina.id,
        newValue: JSON.stringify({
          name,
          location,
          adminEmail,
        }),
      },
    })

    return NextResponse.json(
      {
        message: "IKIMINA created successfully",
        ikimina: {
          id: ikimina.id,
          name: ikimina.name,
          adminEmail: adminUser.email,
          defaultPassword,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating IKIMINA:", error)
    return NextResponse.json({ error: "Failed to create IKIMINA group" }, { status: 500 })
  }
}
