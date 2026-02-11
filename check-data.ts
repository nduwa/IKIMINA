import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔍 Checking database data...\n')

  // Find Jean Mukasa
  const member = await prisma.member.findFirst({
    where: { phone: '+250788222222' },
    include: {
      shares: true,
    },
  })

  if (!member) {
    console.log('❌ Member not found')
    return
  }

  console.log('✅ Member found:', member.fullName)
  console.log('   ID:', member.id)
  console.log('   Shares:', member.shares.length)

  // Check contributions
  const contributions = await prisma.contribution.findMany({
    where: {
      shareId: { in: member.shares.map(s => s.id) },
    },
  })

  console.log('\n📊 Contributions:', contributions.length)
  contributions.forEach(c => {
    console.log(`   - Amount: ${c.amount}, Paid At: ${c.paidAt}`)
  })

  // Check penalties
  const penalties = await prisma.penalty.findMany({
    where: { memberId: member.id },
  })

  console.log('\n⚠️ Penalties:', penalties.length)
  penalties.forEach(p => {
    console.log(`   - Amount: ${p.amount}, Paid: ${p.isPaid}, Reason: ${p.reason}`)
  })

  const paidPenalties = penalties.filter(p => p.isPaid)
  const paidAmount = paidPenalties.reduce((sum, p) => sum + p.amount, 0)
  console.log('\n💰 Paid Penalties:', paidPenalties.length, 'penalties, Total:', paidAmount, 'RWF')
}

main()
  .catch((e) => {
    console.error('❌ Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
