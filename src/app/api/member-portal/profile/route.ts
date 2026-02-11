import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-this"

// GET /api/member-portal/profile - Get member profile
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.split(" ")[1]
    let memberId: string

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { memberId: string }
      memberId = decoded.memberId
    } catch (error) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const queryMemberId = searchParams.get("memberId")

    // Verify the member ID from query matches the token
    if (queryMemberId && queryMemberId !== memberId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const member = await prisma.member.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        nid: true,
        pid: true,
        address: true,
        isActive: true,
        isSuspended: true,
        joinedAt: true,
        ikimina: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
      },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    return NextResponse.json({
      id: member.id,
      fullName: member.fullName,
      email: member.email,
      phone: member.phone,
      nid: member.nid,
      pid: member.pid,
      address: member.address,
      isActive: member.isActive && !member.isSuspended,
      joinedAt: member.joinedAt.toISOString(),
      ikiminaName: member.ikimina.name,
    })
  } catch (error) {
    console.error("Error fetching member profile:", error)
    return NextResponse.json(
      { error: "Failed to fetch member profile" },
      { status: 500 }
    )
  }
}

// PUT /api/member-portal/profile - Update member profile
export async function PUT(request: Request) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.split(" ")[1]
    let memberId: string

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { memberId: string }
      memberId = decoded.memberId
    } catch (error) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const body = await request.json()
    const { email, address } = body

    // Members can only update email and address
    // Phone, name, NID, etc. must be updated by admin

    const member = await prisma.member.findUnique({
      where: { id: memberId },
    })

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    // Check if email already exists (if changing)
    if (email && email !== member.email) {
      const existingEmail = await prisma.member.findFirst({
        where: {
          email,
          ikiminaId: member.ikiminaId,
          id: { not: memberId },
        },
      })

      if (existingEmail) {
        return NextResponse.json(
          { error: "Email already registered in this IKIMINA" },
          { status: 400 }
        )
      }
    }

    const updatedMember = await prisma.member.update({
      where: { id: memberId },
      data: {
        email: email || null,
        address: address || null,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        nid: true,
        pid: true,
        address: true,
        isActive: true,
        isSuspended: true,
        joinedAt: true,
        ikimina: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
      },
    })

    return NextResponse.json({
      id: updatedMember.id,
      fullName: updatedMember.fullName,
      email: updatedMember.email,
      phone: updatedMember.phone,
      nid: updatedMember.nid,
      pid: updatedMember.pid,
      address: updatedMember.address,
      isActive: updatedMember.isActive && !updatedMember.isSuspended,
      joinedAt: updatedMember.joinedAt.toISOString(),
      ikiminaName: updatedMember.ikimina.name,
    })
  } catch (error) {
    console.error("Error updating member profile:", error)
    return NextResponse.json(
      { error: "Failed to update member profile" },
      { status: 500 }
    )
  }
}
