/**
 * Script to generate weeks for an existing cycle
 * Run with: npx tsx scripts/generate-weeks-for-cycle.ts <cycleId>
 */

import { PrismaClient } from '@prisma/client'
import { getWeeksForCycle } from '../src/lib/week-utils'

const prisma = new PrismaClient()

async function generateWeeksForCycle(cycleId: string) {
  try {
    console.log(`\nGenerating weeks for cycle: ${cycleId}`)
    
    // Get the cycle
    const cycle = await prisma.cycle.findUnique({
      where: { id: cycleId },
      include: {
        _count: {
          select: { weeks: true }
        }
      }
    })

    if (!cycle) {
      console.error(`❌ Cycle not found: ${cycleId}`)
      return
    }

    console.log(`\nCycle Details:`)
    console.log(`- Cycle Number: ${cycle.cycleNumber}`)
    console.log(`- Start Date: ${cycle.startDate.toISOString().split('T')[0]}`)
    console.log(`- End Date: ${cycle.endDate.toISOString().split('T')[0]}`)
    console.log(`- Current Weeks: ${cycle._count.weeks}`)
    console.log(`- Is Active: ${cycle.isActive}`)

    if (cycle._count.weeks > 0) {
      console.log(`\n⚠️  Warning: This cycle already has ${cycle._count.weeks} weeks.`)
      console.log(`Do you want to delete existing weeks and regenerate? (You'll need to manually confirm)`)
      // For safety, we'll skip if weeks exist
      console.log(`\n❌ Skipping generation. Please delete existing weeks manually if you want to regenerate.`)
      return
    }

    // Generate weeks
    console.log(`\n📅 Generating weeks...`)
    const weeks = getWeeksForCycle(cycle.startDate, cycle.endDate)
    console.log(`Generated ${weeks.length} weeks`)

    // Create weeks in database
    console.log(`\n💾 Saving to database...`)
    const createdWeeks = await prisma.$transaction(
      weeks.map(week =>
        prisma.week.create({
          data: {
            cycleId: cycle.id,
            weekNumber: week.weekNumber,
            startDate: week.startDate,
            endDate: week.endDate,
            isCurrent: week.isCurrent,
          }
        })
      )
    )

    console.log(`\n✅ Successfully created ${createdWeeks.length} weeks for cycle ${cycle.cycleNumber}`)
    
    // Show summary
    console.log(`\nWeeks Summary:`)
    console.log(`- First Week: ${createdWeeks[0].startDate.toISOString().split('T')[0]} to ${createdWeeks[0].endDate.toISOString().split('T')[0]}`)
    console.log(`- Last Week: ${createdWeeks[createdWeeks.length - 1].startDate.toISOString().split('T')[0]} to ${createdWeeks[createdWeeks.length - 1].endDate.toISOString().split('T')[0]}`)
    
    const currentWeek = createdWeeks.find(w => w.isCurrent)
    if (currentWeek) {
      console.log(`- Current Week: Week ${currentWeek.weekNumber} (${currentWeek.startDate.toISOString().split('T')[0]} to ${currentWeek.endDate.toISOString().split('T')[0]})`)
    }

  } catch (error) {
    console.error('\n❌ Error generating weeks:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Get cycle ID from command line arguments
const cycleId = process.argv[2]

if (!cycleId) {
  console.error('❌ Please provide a cycle ID')
  console.log('\nUsage: npx tsx scripts/generate-weeks-for-cycle.ts <cycleId>')
  console.log('\nExample: npx tsx scripts/generate-weeks-for-cycle.ts 27a6d2ac-5253-45b5-8e47-ae682fcccfe3')
  process.exit(1)
}

generateWeeksForCycle(cycleId)
  .then(() => {
    console.log('\n✨ Done!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Failed:', error)
    process.exit(1)
  })
