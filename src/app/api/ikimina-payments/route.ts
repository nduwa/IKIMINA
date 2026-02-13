import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET /api/ikimina-payments - Get all IKIMINA payments
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only PACE admins can view all payments
    if (session.user.scope !== "PACE" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const payments = await prisma.ikiminaPayment.findMany({
      include: {
        ikimina: {
          select: {
            id: true,
            name: true,
            registrationNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return NextResponse.json(payments)
  } catch (error) {
    console.error("Error fetching IKIMINA payments:", error)
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 }
    )
  }
}

// POST /api/ikimina-payments - Record a new payment
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only PACE admins can record payments
    if (session.user.scope !== "PACE" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { ikiminaId, amount, paymentMethod } = body

    if (!ikiminaId || !amount || !paymentMethod) {
      return NextResponse.json(
        { error: "IKIMINA ID, amount, and payment method are required" },
        { status: 400 }
      )
    }

    // Verify IKIMINA exists
    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id: ikiminaId },
    })

    if (!ikimina) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    // Calculate next payment date
    const paidAt = new Date()
    let nextPaymentAt: Date

    if (paymentMethod === "ANNUAL") {
      nextPaymentAt = new Date(paidAt)
      nextPaymentAt.setFullYear(nextPaymentAt.getFullYear() + 1)
    } else {
      // MONTHLY
      nextPaymentAt = new Date(paidAt)
      nextPaymentAt.setMonth(nextPaymentAt.getMonth() + 1)
    }

    // Create payment record
    const payment = await prisma.ikiminaPayment.create({
      data: {
        ikiminaId,
        amount,
        paymentMethod,
        status: "PAID",
        paidAt,
        nextPaymentAt,
      },
      include: {
        ikimina: {
          select: {
            id: true,
            name: true,
            registrationNumber: true,
          },
        },
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "IKIMINA_PAYMENT_RECORDED",
        entityType: "IkiminaPayment",
        entityId: payment.id,
        newValue: JSON.stringify({
          ikiminaId,
          ikiminaName: ikimina.name,
          amount,
          paymentMethod,
        }),
      },
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    console.error("Error recording payment:", error)
    return NextResponse.json(
      { error: "Failed to record payment" },
      { status: 500 }
    )
  }
}
