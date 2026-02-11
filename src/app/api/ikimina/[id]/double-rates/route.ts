import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET /api/ikimina/[id]/double-rates - Get double purchase rates
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const ikimina = await prisma.iKIMINA.findUnique({
      where: { id },
      select: {
        doublePurchaseRates: true,
        doublePurchaseEnabled: true,
      },
    })

    if (!ikimina) {
      return NextResponse.json({ error: "IKIMINA not found" }, { status: 404 })
    }

    if (!ikimina.doublePurchaseEnabled) {
      return NextResponse.json({
        rates: [],
        enabled: false,
      })
    }

    let rates: { name: string; amount: number }[] = []
    try {
      rates = ikimina.doublePurchaseRates
        ? JSON.parse(ikimina.doublePurchaseRates)
        : []
    } catch {
      rates = []
    }

    const formattedRates = rates.map((rate, index) => ({
      index,
      name: rate.name,
      amount: rate.amount,
    }))

    return NextResponse.json({
      rates: formattedRates,
      enabled: true,
    })
  } catch (error) {
    console.error("Error fetching double rates:", error)
    return NextResponse.json(
      { error: "Failed to fetch double rates" },
      { status: 500 }
    )
  }
}
