import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seeding...')

  // Create default PACE Super Admin (if not exists)
  const hashedPassword = await hash('Pa$$word', 10)
  
  const paceAdmin = await prisma.user.upsert({
    where: { email: 'pacerwanda@gmail.com' },
    update: {},
    create: {
      email: 'pacerwanda@gmail.com',
      phone: '+250788000000',
      passwordHash: hashedPassword,
      fullName: 'Pace Super',
      nid: '1199900000000001',
      pid: 'PACE-SUPER-001',
      role: 'SUPER_ADMIN',
      scope: 'PACE',
      isActive: true,
    },
  })

  console.log('✅ Created/Verified PACE Super Admin:', paceAdmin.email)

  // Create a sample IKIMINA group
  const ikimina = await prisma.iKIMINA.upsert({
    where: { registrationNumber: 'IKIMINA-001' },
    update: {},
    create: {
      name: 'IKIMINA Demo Group',
      description: 'Demo IKIMINA group for testing',
      registrationNumber: 'IKIMINA-001',
      location: 'Kigali',
      isActive: true,
      cycleType: 'WEEKLY',
      contributionAmount: 10000,
      createdById: paceAdmin.id,
    },
  })

  console.log('✅ Created/Verified IKIMINA:', ikimina.name)

  // Create IKIMINA Admin
  const ikiminaAdmin = await prisma.user.upsert({
    where: { email: 'admin@ikimina-demo.rw' },
    update: {},
    create: {
      email: 'admin@ikimina-demo.rw',
      phone: '+250788111111',
      passwordHash: hashedPassword,
      fullName: 'IKIMINA Admin',
      nid: '1199800000000002',
      role: 'IKIMINA_ADMIN',
      scope: 'IKIMINA',
      ikiminaId: ikimina.id,
      isActive: true,
    },
  })

  console.log('✅ Created/Verified IKIMINA Admin:', ikiminaAdmin.email)

  // Create active season for IKIMINA (Dec 2025 - Dec 2026)
  const activeSeason = await prisma.season.upsert({
    where: {
      id: "season-2025-2026",
    },
    update: {},
    create: {
      id: "season-2025-2026",
      name: "Season 2025-2026",
      year: 2025,
      startDate: new Date("2025-12-01"),
      endDate: new Date("2026-12-31"),
      isActive: true,
      isCompleted: false,
      ikiminaId: ikimina.id,
    },
  })

  console.log('✅ Created/Verified active season:', activeSeason.name)

  // Activate modules for IKIMINA
  const modules = [
    'Member Management',
    'Contribution Management',
    'Payout / Rotation',
    'Loan Management',
    'Double Purchase',
    'Penalty Management',
    'Reporting & Statements',
    'Notifications & Communication',
  ]

  for (const moduleName of modules) {
    await prisma.moduleActivation.upsert({
      where: {
        ikiminaId_moduleName: {
          ikiminaId: ikimina.id,
          moduleName,
        },
      },
      update: { isActive: true },
      create: {
        moduleName,
        isActive: true,
        ikiminaId: ikimina.id,
      },
    })
  }

  console.log('✅ Activated all modules for IKIMINA')

  // Create sample members - check if they exist first
  let member1 = await prisma.member.findFirst({
    where: { phone: '+250788222222', ikiminaId: ikimina.id },
  })

  if (!member1) {
    const memberPassword = await hash('Pace1234', 10)
    member1 = await prisma.member.create({
      data: {
        fullName: 'Jean Mukasa',
        email: 'jean@example.rw',
        phone: '+250788222222',
        nid: '1199800000000003',
        address: 'Kigali, Gasabo',
        isActive: true,
        ikiminaId: ikimina.id,
        passwordHash: memberPassword,
      },
    })
  }

  let member2 = await prisma.member.findFirst({
    where: { phone: '+250788333333', ikiminaId: ikimina.id },
  })

  if (!member2) {
    const memberPassword = await hash('Pace1234', 10)
    member2 = await prisma.member.create({
      data: {
        fullName: 'Marie Uwase',
        email: 'marie@example.rw',
        phone: '+250788333333',
        nid: '1199800000000004',
        address: 'Kigali, Kicukiro',
        isActive: true,
        ikiminaId: ikimina.id,
        passwordHash: memberPassword,
      },
    })
  }

  console.log('✅ Created/Verified sample members')

  // Create shares for members (check if they exist first)
  const existingShare1 = await prisma.share.findFirst({
    where: { memberId: member1.id },
  })

  if (!existingShare1) {
    await prisma.share.create({
      data: {
        shareNumber: 101,
        isActive: true,
        isPaid: false,
        memberId: member1.id,
      },
    })
  }

  const existingShare2 = await prisma.share.findFirst({
    where: { memberId: member2.id },
  })

  if (!existingShare2) {
    await prisma.share.create({
      data: {
        shareNumber: 102,
        isActive: true,
        isPaid: false,
        memberId: member2.id,
      },
    })
  }

  console.log('✅ Created/Verified shares for members')

  // Create a cycle
  const existingCycle = await prisma.cycle.findFirst({
    where: { ikiminaId: ikimina.id, cycleNumber: 1 },
  })

  if (!existingCycle) {
    const startDate = new Date('2026-01-06') // Start on January 6, 2026 (a Monday)
    const endDate = new Date('2026-12-31')

    await prisma.cycle.create({
      data: {
        name: 'Cycle 1 - 2026',
        cycleNumber: 1,
        startDate,
        endDate,
        totalWeeks: 52,
        isActive: true,
        isCompleted: false,
        isLocked: false,
        ikiminaId: ikimina.id,
      },
    })
  }

  console.log('✅ Created/Verified first cycle')

  // Get the active cycle for creating contributions
  const activeCycle = await prisma.cycle.findFirst({
    where: { ikiminaId: ikimina.id, isActive: true },
  })

  // Get the shares we created
  const share1 = await prisma.share.findFirst({
    where: { memberId: member1.id },
  })

  const share2 = await prisma.share.findFirst({
    where: { memberId: member2.id },
  })

  // Create sample contributions for testing
  if (activeCycle && share1) {
    const existingContribution1 = await prisma.contribution.findFirst({
      where: {
        shareId: share1.id,
        amount: 10000,
      },
    })

    if (!existingContribution1) {
      await prisma.contribution.create({
        data: {
          amount: 10000,
          arrears: 0,
          isLate: false,
          paidAt: new Date('2026-01-10'),
          shareId: share1.id,
          cycleId: activeCycle.id,
          ikiminaId: ikimina.id,
        },
      })
    }

    const existingContribution2 = await prisma.contribution.findFirst({
      where: {
        shareId: share1.id,
        amount: 10000,
        paidAt: new Date('2026-01-17'),
      },
    })

    if (!existingContribution2) {
      await prisma.contribution.create({
        data: {
          amount: 10000,
          arrears: 0,
          isLate: true,
          paidAt: new Date('2026-01-17'),
          shareId: share1.id,
          cycleId: activeCycle.id,
          ikiminaId: ikimina.id,
        },
      })
    }
  }

  console.log('✅ Created/Verified sample contributions')

  // Create sample penalties for testing
  const existingPenalty1 = await prisma.penalty.findFirst({
    where: { 
      memberId: member1.id,
      reason: 'Late payment - Week 1',
    },
  })

  if (!existingPenalty1) {
    await prisma.penalty.create({
      data: {
        amount: 9000,
        reason: 'Late payment - Week 1',
        penaltyType: 'LATE_CONTRIBUTION',
        isPaid: true,
        paidAt: new Date('2026-01-15'),
        isAutoCalculated: false,
        memberId: member1.id,
        ikiminaId: ikimina.id,
      },
    })
  }

  const existingPenalty2 = await prisma.penalty.findFirst({
    where: { 
      memberId: member1.id,
      reason: 'Missed contribution - Week 2',
    },
  })

  if (!existingPenalty2) {
    await prisma.penalty.create({
      data: {
        amount: 9000,
        reason: 'Missed contribution - Week 2',
        penaltyType: 'MISSED_CONTRIBUTION',
        isPaid: false,
        paidAt: null,
        isAutoCalculated: true,
        memberId: member1.id,
        ikiminaId: ikimina.id,
      },
    })
  }

  const existingPenalty3 = await prisma.penalty.findFirst({
    where: { 
      memberId: member1.id,
      reason: 'Late payment - Week 3',
    },
  })

  if (!existingPenalty3) {
    await prisma.penalty.create({
      data: {
        amount: 9000,
        reason: 'Late payment - Week 3',
        penaltyType: 'LATE_CONTRIBUTION',
        isPaid: true,
        paidAt: new Date('2026-01-20'),
        isAutoCalculated: false,
        memberId: member1.id,
        ikiminaId: ikimina.id,
      },
    })
  }

  console.log('✅ Created/Verified sample penalties')
  
  console.log('\n🎉 Database seeding completed!')
  console.log('\n📝 Login credentials:')
  console.log('PACE Super Admin:')
  console.log('  Email: pacerwanda@gmail.com')
  console.log('  Password: Pa$$word')
  console.log('\nIKIMINA Admin (Demo):')
  console.log('  Email: admin@ikimina-demo.rw')
  console.log('  Password: Pa$$word')
  console.log('\nMember Portal (Demo):')
  console.log('  Phone: +250788222222 (Jean Mukasa)')
  console.log('  Member ID:', member1.id)
  console.log('  Password: Pace1234')
  console.log('  Has: 2 contributions, 3 penalties (2 paid)')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
