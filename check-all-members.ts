import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔍 Checking all members...\n')

  const members = await prisma.member.findMany({
    include: {
      shares: true,
      penalties: true,
      ikimina: {
        select: { name: true }
      }
    },
  })

  console.log(`Found ${members.length} members:\n`)
  
  for (const member of members) {
    console.log(`📋 ${member.fullName} (${member.phone})`)
    console.log(`   ID: ${member.id}`)
    console.log(`   IKIMINA: ${member.ikimina?.name || 'N/A'}`)
    console.log(`   Shares: ${member.shares.length}`)
    console.log(`   Penalties: ${member.penalties.length}`)
    if (member.penalties.length > 0) {
      const paid = member.penalties.filter(p => p.isPaid).length
      const unpaid = member.penalties.filter(p => !p.isPaid).length
      console.log(`      (${paid} paid, ${unpaid} unpaid)`)
    }
    console.log('')
  }
}

main()
  .catch((e) => {
    console.error('❌ Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
