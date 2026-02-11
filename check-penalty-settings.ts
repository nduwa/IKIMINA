import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkPenaltySettings() {
  try {
    console.log('\n📋 Checking IKIMINA Penalty Settings...\n')

    // Get all IKIMINAs with their penalty settings
    const ikiminas = await prisma.iKIMINA.findMany({
      select: {
        id: true,
        name: true,
        lateFeeBeforePayout: true,
        lateFeeAfterPayout: true,
        absenceFee: true,
        penaltyGraceDays: true,
        cycleFrequency: true,
        contributionAmount: true,
        _count: {
          select: {
            members: true,
          },
        },
      },
    })

    for (const ikimina of ikiminas) {
      console.log(`\n🏦 IKIMINA: ${ikimina.name}`)
      console.log(`   ID: ${ikimina.id}`)
      console.log(`   Members: ${ikimina._count.members}`)
      console.log(`   Cycle Frequency: ${ikimina.cycleFrequency}`)
      console.log(`   Contribution Amount: ${ikimina.contributionAmount?.toLocaleString()} RWF`)
      console.log(`\n   💰 Penalty Settings:`)
      console.log(`   - Late Fee Before Payout: ${ikimina.lateFeeBeforePayout?.toLocaleString() || 0} RWF`)
      console.log(`   - Late Fee After Payout: ${ikimina.lateFeeAfterPayout?.toLocaleString() || 0} RWF`)
      console.log(`   - Absence Fee: ${ikimina.absenceFee?.toLocaleString() || 0} RWF`)
      console.log(`   - Penalty Grace Days: ${ikimina.penaltyGraceDays || 0} days`)
    }

    // Get active cycle information
    console.log('\n\n📅 Active Cycles:\n')
    const activeCycles = await prisma.cycle.findMany({
      where: { isActive: true },
      include: {
        ikimina: {
          select: {
            name: true,
          },
        },
      },
    })

    for (const cycle of activeCycles) {
      console.log(`\n🔄 Cycle: ${cycle.name} (${cycle.ikimina.name})`)
      console.log(`   Cycle Number: ${cycle.cycleNumber}`)
      console.log(`   Start Date: ${cycle.startDate.toISOString().split('T')[0]}`)
      console.log(`   Total Weeks: ${cycle.totalWeeks}`)
      console.log(`   Total Months: ${cycle.totalMonths}`)
      
      // Calculate current week/month
      const now = new Date()
      const startDate = cycle.startDate
      const diffTime = now.getTime() - startDate.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
      const currentWeek = Math.floor(diffDays / 7) + 1
      
      console.log(`   Current Week: ${currentWeek}`)
      console.log(`   Days Elapsed: ${diffDays}`)
    }

    // Check GWIZA Diana's penalties
    console.log('\n\n👤 GWIZA Diana Penalty Analysis:\n')
    const gwiza = await prisma.member.findFirst({
      where: {
        fullName: 'GWIZA Diana',
      },
      include: {
        shares: {
          include: {
            contributions: {
              where: {
                cycle: {
                  isActive: true,
                },
              },
            },
          },
        },
        penalties: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        ikimina: {
          select: {
            name: true,
            lateFeeBeforePayout: true,
            contributionAmount: true,
            cycleFrequency: true,
          },
        },
      },
    })

    if (gwiza) {
      console.log(`   Name: ${gwiza.fullName}`)
      console.log(`   Phone: ${gwiza.phone}`)
      console.log(`   IKIMINA: ${gwiza.ikimina.name}`)
      console.log(`   Penalty Rate: ${gwiza.ikimina.lateFeeBeforePayout?.toLocaleString()} RWF`)
      console.log(`\n   📊 Shares: ${gwiza.shares.length}`)
      
      for (const share of gwiza.shares) {
        console.log(`\n   Share #${share.shareNumber}:`)
        console.log(`     Contributions in Active Cycle: ${share.contributions.length}`)
        console.log(`     Contribution Dates:`)
        for (const contrib of share.contributions) {
          console.log(`       - ${contrib.paidAt.toISOString().split('T')[0]}: ${contrib.amount.toLocaleString()} RWF`)
        }
      }
      
      console.log(`\n   ⚠️ Penalties: ${gwiza.penalties.length} total`)
      const paidPenalties = gwiza.penalties.filter(p => p.isPaid)
      const unpaidPenalties = gwiza.penalties.filter(p => p.isPaid === false)
      
      console.log(`     Paid: ${paidPenalties.length} (${paidPenalties.reduce((sum, p) => sum + p.amount, 0).toLocaleString()} RWF)`)
      console.log(`     Unpaid: ${unpaidPenalties.length} (${unpaidPenalties.reduce((sum, p) => sum + p.amount, 0).toLocaleString()} RWF)`)
      
      console.log('\n     Details:')
      for (const penalty of gwiza.penalties) {
        console.log(`       - ${penalty.penaltyType}: ${penalty.amount.toLocaleString()} RWF ${penalty.isPaid ? '✓ PAID' : '✗ UNPAID'}`)
        console.log(`         Reason: ${penalty.reason}`)
        console.log(`         Date: ${penalty.createdAt.toISOString().split('T')[0]}`)
      }

      // Calculate expected penalties
      const activeCycle = await prisma.cycle.findFirst({
        where: {
          ikiminaId: gwiza.ikiminaId,
          isActive: true,
        },
      })

      if (activeCycle) {
        const now = new Date()
        const startDate = activeCycle.startDate
        const diffTime = now.getTime() - startDate.getTime()
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
        const weeksElapsed = Math.floor(diffDays / 7) + 1

        console.log(`\n   📈 Expected Penalty Calculation:`)
        console.log(`     Weeks Elapsed: ${weeksElapsed}`)
        console.log(`     Shares: ${gwiza.shares.length}`)
        console.log(`     Penalty Rate: ${gwiza.ikimina.lateFeeBeforePayout?.toLocaleString()} RWF per missed contribution`)
        
        let totalMissed = 0
        for (const share of gwiza.shares) {
          const missedWeeks = Math.max(0, weeksElapsed - share.contributions.length)
          totalMissed += missedWeeks
          console.log(`     Share #${share.shareNumber}: ${share.contributions.length} paid, ${missedWeeks} missed`)
        }
        
        const expectedPenalty = totalMissed * (gwiza.ikimina.lateFeeBeforePayout || 0)
        console.log(`\n     Total Missed Contributions: ${totalMissed}`)
        console.log(`     Expected Penalty: ${expectedPenalty.toLocaleString()} RWF`)
        console.log(`     Actual Unpaid Penalty: ${unpaidPenalties.reduce((sum, p) => sum + p.amount, 0).toLocaleString()} RWF`)
        console.log(`     Difference: ${(expectedPenalty - unpaidPenalties.reduce((sum, p) => sum + p.amount, 0)).toLocaleString()} RWF`)
      }
    }

    console.log('\n✅ Check complete!\n')
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkPenaltySettings()
