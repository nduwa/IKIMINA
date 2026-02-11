import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

// Default password for new members
const DEFAULT_PASSWORD = "Pace1234"

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const ikiminaId = searchParams.get("ikiminaId")

    // Build where clause
    const where: any = {}

    // PACE admins can see all members, IKIMINA admins only their own
    if (session.user.scope === "IKIMINA") {
      where.ikiminaId = session.user.ikiminaId
    } else if (ikiminaId) {
      where.ikiminaId = ikiminaId
    }

    const members = await prisma.member.findMany({
      where,
      include: {
        ikimina: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
        shares: {
          select: {
            id: true,
            shareNumber: true,
            isActive: true,
            isPaid: true,
          },
        },
        penalties: {
          select: {
            id: true,
            amount: true,
            isPaid: true,
            paidAt: true,
            reason: true,
            penaltyType: true,
          },
        },
        _count: {
          select: {
            loans: true,
            penalties: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(members)
  } catch (error) {
    console.error("Error fetching members:", error)
    return NextResponse.json(
      { error: "Failed to fetch members" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      fullName,
      email,
      phone,
      nid,
      pid,
      address,
      role,
      ikiminaId,
    } = body

    // Validate required fields
    if (!fullName || !phone) {
      return NextResponse.json(
        { error: "Full name and phone are required" },
        { status: 400 }
      )
    }

    // Determine which IKIMINA to add member to
    let targetIkiminaId = ikiminaId
    if (session.user.scope === "IKIMINA") {
      targetIkiminaId = session.user.ikiminaId
    }

    if (!targetIkiminaId) {
      return NextResponse.json(
        { error: "IKIMINA ID is required" },
        { status: 400 }
      )
    }

    // Check for duplicate phone
    const existingPhone = await prisma.member.findFirst({
      where: { phone, ikiminaId: targetIkiminaId },
    })

    if (existingPhone) {
      return NextResponse.json(
        { error: "Phone number already registered in this IKIMINA" },
        { status: 400 }
      )
    }

    // Check for duplicate email if provided
    if (email) {
      const existingEmail = await prisma.member.findFirst({
        where: { email, ikiminaId: targetIkiminaId },
      })

      if (existingEmail) {
        return NextResponse.json(
          { error: "Email already registered in this IKIMINA" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate NID if provided
    if (nid) {
      const existingNID = await prisma.member.findFirst({
        where: { nid },
      })

      if (existingNID) {
        return NextResponse.json(
          { error: "National ID already registered" },
          { status: 400 }
        )
      }
    }

    // Check for duplicate PID if provided
    if (pid) {
      const existingPID = await prisma.member.findFirst({
        where: { pid },
      })

      if (existingPID) {
        return NextResponse.json(
          { error: "Passport ID already registered" },
          { status: 400 }
        )
      }
    }

    // Create member (shares will be assigned in Activity Management)
    const member = await prisma.$transaction(async (tx) => {
      // Hash the default password
      const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10)

      const newMember = await tx.member.create({
        data: {
          fullName,
          email: email || null,
          phone,
          nid: nid || null,
          pid: pid || null,
          address: address || null,
          role: role || "MEMBER",
          passwordHash,
          ikiminaId: targetIkiminaId,
        },
        include: {
          ikimina: {
            select: {
              id: true,
              name: true,
              location: true,
            },
          },
          shares: true,
        },
      })

      // Create audit log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entityType: "Member",
          entityId: newMember.id,
          userId: session.user.id,
          newValue: JSON.stringify({
            fullName,
            phone,
            email,
          }),
        },
      })

      return newMember
    })

    return NextResponse.json(member, { status: 201 })
  } catch (error) {
    console.error("Error creating member:", error)
    return NextResponse.json(
      { error: "Failed to create member" },
      { status: 500 }
    )
  }
}
