import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  // Create default PACE Super Admin (if not exists)
  const hashedPassword = await hash("Pa$$word", 10);

  const paceAdmin = await prisma.user.upsert({
    where: { email: "pacerwanda@gmail.com" },
    update: {},
    create: {
      email: "pacerwanda@gmail.com",
      phone: "+250788000000",
      passwordHash: hashedPassword,
      fullName: "Pace Super",
      nid: "1199900000000001",
      pid: "PACE-SUPER-001",
      role: "SUPER_ADMIN",
      scope: "PACE",
      isActive: true,
    },
  });

  console.log("✅ Created/Verified PACE Super Admin:", paceAdmin.email);

  // Create a sample IKIMINA group
  const ikimina = await prisma.iKIMINA.upsert({
    where: { registrationNumber: "IKIMINA-001" },
    update: {},
    create: {
      name: "IKIMINA Demo Group",
      description: "Demo IKIMINA group for testing",
      registrationNumber: "IKIMINA-001",
      location: "Kigali",
      isActive: true,
      cycleType: "WEEKLY",
      contributionAmount: 10000,
      createdById: paceAdmin.id,
    },
  });

  console.log("✅ Created/Verified IKIMINA:", ikimina.name);

  // Create IKIMINA Admin
  const ikiminaAdmin = await prisma.user.upsert({
    where: { email: "admin@ikimina-demo.rw" },
    update: {},
    create: {
      email: "admin@ikimina-demo.rw",
      phone: "+250788111111",
      passwordHash: hashedPassword,
      fullName: "IKIMINA Admin",
      nid: "1199800000000002",
      role: "IKIMINA_ADMIN",
      scope: "IKIMINA",
      ikiminaId: ikimina.id,
      isActive: true,
    },
  });

  console.log("✅ Created/Verified IKIMINA Admin:", ikiminaAdmin.email);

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
  });

  console.log("✅ Created/Verified active season:", activeSeason.name);

  // Activate modules for IKIMINA
  const modules = [
    "Member Management",
    "Contribution Management",
    "Payout / Rotation",
    "Loan Management",
    "Double Purchase",
    "Penalty Management",
    "Reporting & Statements",
    "Notifications & Communication",
  ];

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
    });
  }

  console.log("✅ Activated all modules for IKIMINA");

  // Create sample members - check if they exist first
  let member1 = await prisma.member.findFirst({
    where: { phone: "+250788222222", ikiminaId: ikimina.id },
  });

  if (!member1) {
    member1 = await prisma.member.create({
      data: {
        fullName: "Jean Mukasa",
        email: "jean@example.rw",
        phone: "+250788222222",
        nid: "1199800000000003",
        address: "Kigali, Gasabo",
        isActive: true,
        ikiminaId: ikimina.id,
      },
    });
  }

  let member2 = await prisma.member.findFirst({
    where: { phone: "+250788333333", ikiminaId: ikimina.id },
  });

  if (!member2) {
    member2 = await prisma.member.create({
      data: {
        fullName: "Marie Uwase",
        email: "marie@example.rw",
        phone: "+250788333333",
        nid: "1199800000000004",
        address: "Kigali, Kicukiro",
        isActive: true,
        ikiminaId: ikimina.id,
      },
    });
  }

  console.log("✅ Created/Verified sample members");

  // Create shares for members (check if they exist first)
  const existingShare1 = await prisma.share.findFirst({
    where: { memberId: member1.id, shareNumber: 1 },
  });

  if (!existingShare1) {
    await prisma.share.create({
      data: {
        shareNumber: 1,
        isActive: true,
        isPaid: false,
        memberId: member1.id,
      },
    });
  }

  const existingShare2 = await prisma.share.findFirst({
    where: { memberId: member2.id, shareNumber: 2 },
  });

  if (!existingShare2) {
    await prisma.share.create({
      data: {
        shareNumber: 2,
        isActive: true,
        isPaid: false,
        memberId: member2.id,
      },
    });
  }

  console.log("✅ Created/Verified shares for members");

  // Create a cycle
  const existingCycle = await prisma.cycle.findFirst({
    where: { ikiminaId: ikimina.id, cycleNumber: 1 },
  });

  if (!existingCycle) {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 7);

    await prisma.cycle.create({
      data: {
        cycleNumber: 1,
        startDate,
        endDate,
        isCompleted: false,
        isLocked: false,
        ikiminaId: ikimina.id,
      },
    });
  }

  console.log("✅ Created/Verified first cycle");

  console.log("\n🎉 Database seeding completed!");
  console.log("\n📝 Login credentials:");
  console.log("PACE Super Admin:");
  console.log("  Email: pacerwanda@gmail.com");
  console.log("  Password: Pa$$word");
  console.log("\nIKIMINA Admin (Demo):");
  console.log("  Email: admin@ikimina-demo.rw");
  console.log("  Password: Pa$$word");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
