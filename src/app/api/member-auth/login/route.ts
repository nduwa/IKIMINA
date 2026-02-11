import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET || "member-portal-secret-key"
const JWT_EXPIRES_IN = "24h"
const DEFAULT_PASSWORD = "Pace1234"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { phone, password } = body

    if (!phone || !password) {
      return NextResponse.json(
        { error: "Phone and password are required" },
        { status: 400 }
      )
    }

    // Find member by phone
    const member = await prisma.member.findFirst({
      where: { phone },
      include: {
        ikimina: {
          select: {
            id: true,
            name: true,
            isActive: true,
          },
        },
      },
    })

    if (!member) {
      return NextResponse.json(
        { error: "Invalid phone number or password" },
        { status: 401 }
      )
    }

    // Check if member is suspended
    if ((member as any).isSuspended) {
      return NextResponse.json(
        { error: "Your account has been suspended. Please contact your IKIMINA administrator." },
        { status: 403 }
      )
    }

    // Check if member is active
    if (!member.isActive) {
      return NextResponse.json(
        { error: "Your account is inactive. Please contact your IKIMINA administrator." },
        { status: 403 }
      )
    }

    // Check if IKIMINA is active
    if (!member.ikimina?.isActive) {
      return NextResponse.json(
        { error: "Your IKIMINA is currently inactive. Please contact support." },
        { status: 403 }
      )
    }

    // Verify password - if no password hash exists, set default password
    if (!(member as any).passwordHash) {
      // Check if they're trying to login with the default password
      if (password === DEFAULT_PASSWORD) {
        // Set the default password hash for this member
        const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10)
        await prisma.member.update({
          where: { id: member.id },
          data: { passwordHash } as any
        })
        
        // Continue with login
      } else {
        return NextResponse.json(
          { error: "Invalid phone number or password. Try the default password: Pace1234" },
          { status: 401 }
        )
      }
    } else {
      // Verify the existing password hash
      const isValidPassword = await bcrypt.compare(password, (member as any).passwordHash)
      if (!isValidPassword) {
        return NextResponse.json(
          { error: "Invalid phone number or password" },
          { status: 401 }
        )
      }
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        memberId: member.id,
        phone: member.phone,
        ikiminaId: member.ikiminaId,
        role: (member as any).role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    )

    return NextResponse.json({
      token,
      member: {
        id: member.id,
        fullName: member.fullName,
        phone: member.phone,
        role: (member as any).role,
        ikiminaId: member.ikiminaId,
        ikiminaName: member.ikimina?.name,
      },
    })
  } catch (error) {
    console.error("Error during member login:", error)
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    )
  }
}
