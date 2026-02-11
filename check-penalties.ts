import { prisma } from "./src/lib/prisma"

async function checkPenalties() {
  const penalties = await prisma.penalty.findMany({
    where: { isPaid: true },
    include: {
      member: {
        select: { fullName: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  console.log("\n=== PAID PENALTIES IN DATABASE ===\n")
  console.log(`Total paid penalties: ${penalties.length}`)
  console.log(`Total amount: ${penalties.reduce((sum, p) => sum + p.amount, 0)} RWF\n`)

  penalties.forEach(p => {
    console.log(`Member: ${p.member.fullName}`)
    console.log(`Amount: ${p.amount} RWF`)
    console.log(`Reason: ${p.reason}`)
    console.log(`Type: ${p.penaltyType}`)
    console.log(`Created: ${p.createdAt}`)
    console.log(`Paid At: ${p.paidAt}`)
    console.log(`Auto-calculated: ${p.isAutoCalculated}`)
    console.log("---")
  })

  await prisma.$disconnect()
}

checkPenalties()
