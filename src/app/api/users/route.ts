import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

// GET /api/users - List all users
export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        nid: true,
        pid: true,
        role: true,
        scope: true,
        isActive: true,
        createdAt: true,
        ikiminaId: true,
        ikimina: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    )
  }
}

// POST /api/users - Create new user
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.scope !== "PACE") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      email,
      phone,
      fullName,
      nid,
      pid,
      password,
      role,
      scope,
      ikiminaId,
    } = body

    // Validate required fields
    if (!email || !fullName || !password || !role || !scope) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Validate IKIMINA scope requires ikiminaId
    if (scope === "IKIMINA" && !ikiminaId) {
      return NextResponse.json(
        { error: "IKIMINA scope requires an IKIMINA group" },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 400 }
      )
    }

    // Check if phone already exists (if provided)
    if (phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone },
      })

      if (existingPhone) {
        return NextResponse.json(
          { error: "Phone number already exists" },
          { status: 400 }
        )
      }
    }

    // Check if NID already exists (if provided)
    if (nid) {
      const existingNid = await prisma.user.findUnique({
        where: { nid },
      })

      if (existingNid) {
        return NextResponse.json(
          { error: "NID already exists" },
          { status: 400 }
        )
      }
    }

    // Check if PID already exists (if provided)
    if (pid) {
      const existingPid = await prisma.user.findUnique({
        where: { pid },
      })

      if (existingPid) {
        return NextResponse.json(
          { error: "PID already exists" },
          { status: 400 }
        )
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10)

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        phone: phone || null,
        fullName,
        nid: nid || null,
        pid: pid || null,
        passwordHash,
        role,
        scope,
        ikiminaId: scope === "IKIMINA" ? ikiminaId : null,
        isActive: true,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "CREATE_USER",
        entityType: "User",
        entityId: user.id,
        newValue: JSON.stringify({
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          scope: user.scope,
        }),
        userId: session.user.id,
      },
    })

    return NextResponse.json(
      { message: "User created successfully", user },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating user:", error)
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    )
  }
}
