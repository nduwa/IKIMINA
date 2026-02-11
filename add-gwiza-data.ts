import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Adding data for GWIZA Diana...\n')

  // Find GWIZA Diana
  const gwiza = await prisma.member.findFirst({
    where: { phone: '0782289350' },
    include: {
      shares: true,
      ikimina: true,
    },
  })

  if (!gwiza) {
    console.log('❌ GWIZA Diana not found')
    return
  }

  console.log('✅ Found GWIZA Diana')
  console.log('   ID:', gwiza.id)
  console.log('   Shares:', gwiza.shares.length)

  // Get active cycle
  const activeCycle = await prisma.cycle.findFirst({
    where: { ikiminaId: gwiza.ikiminaId, isActive: true },
  })

  if (!activeCycle) {
    console.log('❌ No active cycle found')
    return
  }

  console.log('✅ Active cycle found:', activeCycle.name || `Cycle ${activeCycle.cycleNumber}`)

  // Add contributions for first share
  if (gwiza.shares.length > 0) {
    const share1 = gwiza.shares[0]
    
    // Check if contributions already exist
    const existingContrib = await prisma.contribution.findFirst({
      where: { shareId: share1.id },
    })

    if (!existingContrib) {
      await prisma.contribution.createMany({
        data: [
          {
            amount: 22000,
            arrears: 0,
            isLate: false,
            paidAt: new Date('2026-01-10'),
            shareId: share1.id,
            cycleId: activeCycle.id,
          },
          {
            amount: 22000,
            arrears: 0,
            isLate: true,
            paidAt: new Date('2026-01-17'),
            shareId: share1.id,
            cycleId: activeCycle.id,
          },
        ],
      })
      console.log('✅ Created 2 contributions for share 1')
    } else {
      console.log('ℹ️  Contributions already exist for share 1')
    }

    // Add second share contributions
    if (gwiza.shares.length > 1) {
      const share2 = gwiza.shares[1]
      
      const existingContrib2 = await prisma.contribution.findFirst({
        where: { shareId: share2.id },
      })

      if (!existingContrib2) {
        await prisma.contribution.create({
          data: {
            amount: 22000,
            arrears: 0,
            isLate: false,
            paidAt: new Date('2026-01-10'),
            shareId: share2.id,
            cycleId: activeCycle.id,
          },
        })
        console.log('✅ Created 1 contribution for share 2')
      } else {
        console.log('ℹ️  Contributions already exist for share 2')
      }
    }
  }

  // Add penalties
  const existingPenalty = await prisma.penalty.findFirst({
    where: { memberId: gwiza.id },
  })

  if (!existingPenalty) {
    await prisma.penalty.createMany({
      data: [
        {
          amount: 9000,
          reason: 'Late payment - Week 1',
          penaltyType: 'LATE_CONTRIBUTION',
          isPaid: true,
          paidAt: new Date('2026-01-15'),
          isAutoCalculated: false,
          memberId: gwiza.id,
          ikiminaId: gwiza.ikiminaId!,
        },
        {
          amount: 9000,
          reason: 'Missed contribution - Week 2',
          penaltyType: 'MISSED_CONTRIBUTION',
          isPaid: false,
          paidAt: null,
          isAutoCalculated: true,
          memberId: gwiza.id,
          ikiminaId: gwiza.ikiminaId!,
        },
        {
          amount: 9000,
          reason: 'Late payment - Week 3',
          penaltyType: 'LATE_CONTRIBUTION',
          isPaid: true,
          paidAt: new Date('2026-01-20'),
          isAutoCalculated: false,
          memberId: gwiza.id,
          ikiminaId: gwiza.ikiminaId!,
        },
      ],
    })
    console.log('✅ Created 3 penalties (2 paid, 1 unpaid)')
  } else {
    console.log('ℹ️  Penalties already exist')
  }

  console.log('\n✅ Done! GWIZA Diana now has contributions and penalties.')
}

main()
  .catch((e) => {
    console.error('❌ Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
