import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

// Generate random number in range
function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate fake Rwandan names
const firstNames = [
  "Jean",
  "Marie",
  "Paul",
  "Pierre",
  "Patrick",
  "Claude",
  "Michel",
  "Bernard",
  "François",
  "Joseph",
  "Alphonse",
  "Xavier",
  "David",
  "Benoit",
  "Christophe",
  "Marie-Louise",
  "Antoinette",
  "Beatrice",
  "Catherine",
  "Diane",
  "Francine",
  "Georgette",
  "Helene",
  "Irene",
  "Jacqueline",
  "Katharine",
  "Louise",
  "Micheline",
  "Nathalie",
  "Odette",
  "Pauline",
  "Rachel",
  "Sylvia",
  "Teresa",
  "Uvonne",
  "Valerie",
  "Winnie",
  "Xavier",
  "Yvette",
  "Zoe",
];

const lastNames = [
  "Mukasa",
  "Uwase",
  "Kamali",
  "Nyamwaya",
  "Habimana",
  "Rutayisire",
  "Mwiza",
  "Gasasira",
  "Niyonkuru",
  "Bizimana",
  "Mugisha",
  "Nkurunziza",
  "Kayitare",
  "Habiyaremye",
  "Rukundo",
  "Mbabazi",
  "Kanyarwanda",
  "Turatsinze",
  "Ntaganda",
  "Gahigi",
  "Hakizimana",
  "Karangwa",
  "Kamanzi",
  "Kagaba",
  "Sebera",
  "Nyirubwami",
  "Rwisumo",
  "Ndagijimana",
  "Mwijande",
  "Umuhire",
  "Niyitanga",
  "Hirwa",
  "Kagiraneza",
  "Kalisa",
  "Kanyamulenge",
  "Nyamurundi",
];

function generateName(): [string, string] {
  return [
    firstNames[Math.floor(Math.random() * firstNames.length)],
    lastNames[Math.floor(Math.random() * lastNames.length)],
  ];
}

async function main() {
  console.log("🌱 Starting comprehensive database seeding...");

  // Create default PACE Super Admin (if not exists)
  const hashedPassword = await hash("Pa$$word", 10);

  const paceAdmin = await prisma.user.upsert({
    where: { email: "pacerwanda@gmail.com" },
    update: {},
    create: {
      email: "pacerwanda@gmail.com",
      phone: "+250788000000",
      passwordHash: hashedPassword,
      fullName: "Pace Super Admin",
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
      name: "IKIMINA Demo Group - Kirehe Village",
      description: "Comprehensive IKIMINA group with full transaction data",
      registrationNumber: "IKIMINA-001",
      location: "Kirehe, Ngoma District",
      isActive: true,
      cycleType: "WEEKLY",
      cycleFrequency: "WEEKLY",
      contributionAmount: 15000,
      shareAmountPerContribution: 5000,
      gracePeriodDays: 3,
      lateFeeBeforePayout: 2000,
      lateFeeAfterPayout: 3000,
      absenceFee: 1000,
      penaltyGraceDays: 7,
      doublePurchaseEnabled: true,
      maxSharesPerMember: 2,
      maxLoanAmount: 200000,
      loanInterestRate: 5,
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
      fullName: "Kirehe Admin",
      nid: "1199800000000002",
      role: "IKIMINA_ADMIN",
      scope: "IKIMINA",
      ikiminaId: ikimina.id,
      isActive: true,
    },
  });

  console.log("✅ Created/Verified IKIMINA Admin:", ikiminaAdmin.email);

  // Create IKIMINA Treasurer
  const ikiminaTreasurer = await prisma.user.upsert({
    where: { email: "treasurer@ikimina-demo.rw" },
    update: {},
    create: {
      email: "treasurer@ikimina-demo.rw",
      phone: "+250788111112",
      passwordHash: hashedPassword,
      fullName: "Treasurer Member",
      nid: "1199800000000003",
      role: "IKIMINA_TREASURER",
      scope: "IKIMINA",
      ikiminaId: ikimina.id,
      isActive: true,
    },
  });

  console.log("✅ Created/Verified IKIMINA Treasurer:", ikiminaTreasurer.email);

  // Create active season for IKIMINA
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

  // Create 40+ members with realistic data
  console.log("👥 Creating 45 members with detailed profiles...");
  const members: any[] = [];

  for (let i = 0; i < 45; i++) {
    const [firstName, lastName] = generateName();
    const phone = `+25078800${String(i).padStart(4, "0")}`;
    const nid = `119980000000${String(i + 4).padStart(4, "0")}`;

    const member = await prisma.member.upsert({
      where: { nid },
      update: {},
      create: {
        fullName: `${firstName} ${lastName}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@ikimina.rw`,
        phone,
        nid,
        pid: `MBR-${String(i + 1).padStart(3, "0")}`,
        address: `Kirehe District, Block ${String(Math.floor(i / 5) + 1).padStart(2, "0")}`,
        isActive: true,
        ikiminaId: ikimina.id,
      },
    });
    members.push(member);
  }

  console.log(`✅ Created 45 members`);

  // Create shares for all members (2 per member for double purchase simulation)
  console.log("📊 Creating shares for all members...");
  const shares: any[] = [];
  let shareNumber = 1;

  for (let i = 0; i < members.length; i++) {
    const member = members[i];

    // Primary share
    const share1 = await prisma.share.upsert({
      where: { shareNumber: shareNumber },
      update: {},
      create: {
        shareNumber: shareNumber++,
        isActive: true,
        isPaid: i < 20, // First 20 members have paid
        paidAt:
          i < 20
            ? new Date(Date.now() - randomBetween(1, 30) * 24 * 60 * 60 * 1000)
            : null,
        memberId: member.id,
        seasonId: activeSeason.id,
      },
    });
    shares.push(share1);

    // Secondary share (for diversity in transactions)
    if (i % 3 === 0) {
      const share2 = await prisma.share.upsert({
        where: { shareNumber: shareNumber },
        update: {},
        create: {
          shareNumber: shareNumber++,
          isActive: true,
          isPaid: false,
          memberId: member.id,
          seasonId: activeSeason.id,
        },
      });
      shares.push(share2);
    }
  }

  console.log(`✅ Created ${shares.length} shares`);

  // Create multiple cycles for comprehensive transaction data
  console.log("🔄 Creating 6 cycles with weeks...");
  const cycles: any[] = [];
  let currentDate = new Date("2025-12-01");

  for (let cycleNum = 1; cycleNum <= 6; cycleNum++) {
    const cycleStart = new Date(currentDate);
    const cycleEnd = new Date(cycleStart);
    cycleEnd.setDate(cycleEnd.getDate() + 7);

    const cycle = await prisma.cycle.upsert({
      where: {
        ikiminaId_cycleNumber: {
          ikiminaId: ikimina.id,
          cycleNumber: cycleNum,
        },
      },
      update: {},
      create: {
        cycleNumber: cycleNum,
        startDate: cycleStart,
        endDate: cycleEnd,
        isActive: cycleNum === 6,
        isCompleted: cycleNum < 6,
        isLocked: false,
        bankBalance: randomBetween(500000, 2000000),
        ikiminaId: ikimina.id,
      },
    });
    cycles.push(cycle);

    // Create weeks within each cycle
    for (let weekNum = 1; weekNum <= 4; weekNum++) {
      const weekStart = new Date(cycleStart);
      weekStart.setDate(weekStart.getDate() + (weekNum - 1));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 1);

      await prisma.week.upsert({
        where: {
          cycleId_weekNumber: {
            cycleId: cycle.id,
            weekNumber: weekNum,
          },
        },
        update: {},
        create: {
          weekNumber: weekNum,
          startDate: weekStart,
          endDate: weekEnd,
          isCurrent: cycleNum === 6 && weekNum === 1,
          cycleId: cycle.id,
        },
      });
    }

    currentDate = cycleEnd;
  }

  console.log(`✅ Created 6 cycles with 24 weeks`);

  // Create contributions for members across cycles
  console.log("💰 Creating contributions...");
  let contributionCount = 0;

  for (const share of shares) {
    for (const cycle of cycles) {
      // Random chance of contribution (60% of shares contribute per cycle)
      if (Math.random() < 0.7) {
        const isLate = Math.random() < 0.15;
        const week = await prisma.week.findFirst({
          where: { cycleId: cycle.id },
        });

        await prisma.contribution.create({
          data: {
            amount:
              ikimina.contributionAmount! +
              (isLate ? randomBetween(500, 2000) : 0),
            paidAt: new Date(
              cycle.startDate.getTime() +
                randomBetween(0, 7 * 24 * 60 * 60 * 1000),
            ),
            isLate,
            arrears: isLate ? randomBetween(500, 3000) : 0,
            shareId: share.id,
            cycleId: cycle.id,
            weekId: week?.id || "",
            ikiminaId: ikimina.id,
          },
        });
        contributionCount++;
      }
    }
  }

  console.log(`✅ Created ${contributionCount} contributions`);

  // Create payouts
  console.log("💸 Creating payouts...");
  let payoutCount = 0;

  for (const cycle of cycles.slice(0, 3)) {
    // First 3 cycles completed
    for (const share of shares.slice(0, 30)) {
      if (Math.random() < 0.8) {
        await prisma.payout.create({
          data: {
            amount: randomBetween(800000, 1500000),
            paidAt: new Date(
              cycle.endDate.getTime() -
                randomBetween(0, 2 * 24 * 60 * 60 * 1000),
            ),
            payoutType: Math.random() < 0.1 ? "DOUBLE_PURCHASE" : "REGULAR",
            shareId: share.id,
            cycleId: cycle.id,
            ikiminaId: ikimina.id,
          },
        });
        payoutCount++;
      }
    }
  }

  console.log(`✅ Created ${payoutCount} payouts`);

  // Create loans
  console.log("🏦 Creating loans...");
  let loanCount = 0;

  for (const member of members.slice(0, 15)) {
    const numberOfLoans = Math.random() < 0.5 ? 1 : 2;

    for (let i = 0; i < numberOfLoans; i++) {
      const loanAmount = randomBetween(50000, 200000);
      const interestRate = 5;
      const totalAmount = loanAmount * (1 + interestRate / 100);

      const loan = await prisma.loan.create({
        data: {
          amount: loanAmount,
          interestRate,
          totalAmount,
          status: i === 0 ? "ACTIVE" : "PENDING",
          requestedAt: new Date(
            Date.now() - randomBetween(10, 60) * 24 * 60 * 60 * 1000,
          ),
          approvedAt:
            i === 0
              ? new Date(
                  Date.now() - randomBetween(5, 60) * 24 * 60 * 60 * 1000,
                )
              : null,
          memberId: member.id,
          ikiminaId: ikimina.id,
        },
      });
      loanCount++;
    }
  }

  console.log(`✅ Created ${loanCount} loans`);

  // Create loan repayments
  console.log("📋 Creating loan repayments...");
  let repaymentCount = 0;

  const activeLoan = await prisma.loan.findFirst({
    where: { ikiminaId: ikimina.id, status: "ACTIVE" },
  });

  if (activeLoan) {
    for (const cycle of cycles.slice(0, 4)) {
      if (Math.random() < 0.75) {
        const repaymentAmount =
          activeLoan.totalAmount / 4 + randomBetween(-5000, 5000);

        await prisma.loanRepayment.create({
          data: {
            amount: repaymentAmount,
            paidAt: new Date(
              cycle.startDate.getTime() +
                randomBetween(0, 7 * 24 * 60 * 60 * 1000),
            ),
            isLate: Math.random() < 0.2,
            loanId: activeLoan.id,
            cycleId: cycle.id,
          },
        });
        repaymentCount++;
      }
    }
  }

  console.log(`✅ Created ${repaymentCount} loan repayments`);

  // Create double purchases
  console.log("🔢 Creating double purchases...");
  let doublePurchaseCount = 0;

  for (const share of shares.slice(0, 12)) {
    if (Math.random() < 0.6) {
      const doublePurchase = await prisma.doublePurchase.create({
        data: {
          referenceNumber: `DP-${ikimina.id.substring(0, 8).toUpperCase()}-${String(doublePurchaseCount + 1).padStart(4, "0")}`,
          cost: randomBetween(800000, 1500000),
          remainingCycles: randomBetween(0, 12),
          status: Math.random() < 0.7 ? "APPROVED" : "PENDING",
          requestedAt: new Date(
            Date.now() - randomBetween(5, 45) * 24 * 60 * 60 * 1000,
          ),
          approvedAt:
            Math.random() < 0.7
              ? new Date(
                  Date.now() - randomBetween(0, 40) * 24 * 60 * 60 * 1000,
                )
              : null,
          doubleRateName: `Rate ${randomBetween(1, 3)}x`,
          doubleRateAmount: randomBetween(200000, 400000),
          shareId: share.id,
          ikiminaId: ikimina.id,
        },
      });
      doublePurchaseCount++;
    }
  }

  console.log(`✅ Created ${doublePurchaseCount} double purchases`);

  // Create penalties
  console.log("⚠️ Creating penalties...");
  let penaltyCount = 0;

  for (const member of members.slice(0, 30)) {
    const numberOfPenalties = randomBetween(0, 3);

    for (let i = 0; i < numberOfPenalties; i++) {
      const penaltyTypes: any[] = [
        "LATE_CONTRIBUTION",
        "MISSED_CONTRIBUTION",
        "LATE_LOAN_REPAYMENT",
        "MANUAL",
      ];
      const penaltyType =
        penaltyTypes[Math.floor(Math.random() * penaltyTypes.length)];

      await prisma.penalty.create({
        data: {
          amount: randomBetween(1000, 10000),
          reason: `${penaltyType} - ${new Date().toLocaleDateString()}`,
          penaltyType,
          isPaid: Math.random() < 0.4,
          paidAt:
            Math.random() < 0.4
              ? new Date(
                  Date.now() - randomBetween(0, 30) * 24 * 60 * 60 * 1000,
                )
              : null,
          isAutoCalculated: penaltyType !== "MANUAL",
          memberId: member.id,
          ikiminaId: ikimina.id,
        },
      });
      penaltyCount++;
    }
  }

  console.log(`✅ Created ${penaltyCount} penalties`);

  // Create payout amounts (configuration)
  console.log("📌 Creating payout amount configurations...");
  const payoutAmounts = [
    { amount: 500000, description: "Standard Payout Amount" },
    { amount: 750000, description: "Mid-Level Payout" },
    { amount: 1000000, description: "Premium Payout Amount" },
    { amount: 1500000, description: "Maximum Payout Amount" },
  ];

  for (let i = 0; i < payoutAmounts.length; i++) {
    await prisma.payoutAmount.upsert({
      where: {
        id: `payout-amount-${ikimina.id}-${i}`,
      },
      update: {},
      create: {
        id: `payout-amount-${ikimina.id}-${i}`,
        amount: payoutAmounts[i].amount,
        description: payoutAmounts[i].description,
        isActive: i < 3,
        ikiminaId: ikimina.id,
      },
    });
  }

  console.log(
    `✅ Created ${payoutAmounts.length} payout amount configurations`,
  );

  // Create share amounts (configuration)
  console.log("📌 Creating share amount configurations...");
  const shareAmounts = [
    { amount: 5000, description: "Standard Share", isDefault: true },
    { amount: 10000, description: "Premium Share", isDefault: false },
    { amount: 15000, description: "VIP Share", isDefault: false },
  ];

  for (let i = 0; i < shareAmounts.length; i++) {
    await prisma.shareAmount.upsert({
      where: {
        id: `share-amount-${ikimina.id}-${i}`,
      },
      update: {},
      create: {
        id: `share-amount-${ikimina.id}-${i}`,
        amount: shareAmounts[i].amount,
        description: shareAmounts[i].description,
        isDefault: shareAmounts[i].isDefault,
        isActive: true,
        ikiminaId: ikimina.id,
      },
    });
  }

  console.log(`✅ Created ${shareAmounts.length} share amount configurations`);

  // Create REVEX entries (Revenue & Expenses)
  console.log("📊 Creating REVEX entries...");
  let revexCount = 0;

  const revexCategories = {
    INCOME: ["Member Contributions", "Loan Interest", "Penalties", "Donations"],
    EXPENSE: [
      "Administrative Costs",
      "Office Supplies",
      "Bank Fees",
      "Staff Expenses",
    ],
  };

  for (const cycle of cycles) {
    // Income entries
    for (let i = 0; i < 3; i++) {
      const incomeCategories = revexCategories.INCOME;
      await prisma.revexEntry.create({
        data: {
          type: "INCOME",
          amount: randomBetween(100000, 500000),
          category:
            incomeCategories[
              Math.floor(Math.random() * incomeCategories.length)
            ],
          description: `Income entry for cycle ${cycle.cycleNumber}`,
          date: new Date(cycle.startDate),
          createdBy: paceAdmin.id,
          ikiminaId: ikimina.id,
        },
      });
      revexCount++;
    }

    // Expense entries
    for (let i = 0; i < 2; i++) {
      const expenseCategories = revexCategories.EXPENSE;
      await prisma.revexEntry.create({
        data: {
          type: "EXPENSE",
          amount: randomBetween(10000, 100000),
          category:
            expenseCategories[
              Math.floor(Math.random() * expenseCategories.length)
            ],
          description: `Expense entry for cycle ${cycle.cycleNumber}`,
          date: new Date(cycle.startDate),
          createdBy: paceAdmin.id,
          ikiminaId: ikimina.id,
        },
      });
      revexCount++;
    }
  }

  console.log(`✅ Created ${revexCount} REVEX entries`);

  // Create notifications
  console.log("📢 Creating notifications...");
  let notificationCount = 0;

  const notificationMessages = [
    {
      title: "Contribution Due",
      message: "Your contribution for this cycle is due soon",
    },
    {
      title: "Payout Available",
      message: "Your payout is now available for collection",
    },
    { title: "Loan Approved", message: "Your loan request has been approved" },
    {
      title: "Penalty Applied",
      message: "A penalty has been applied to your account",
    },
    {
      title: "System Announcement",
      message: "New policies have been implemented",
    },
  ];

  for (let i = 0; i < 50; i++) {
    const notification =
      notificationMessages[
        Math.floor(Math.random() * notificationMessages.length)
      ];

    await prisma.notification.create({
      data: {
        title: notification.title,
        message: notification.message,
        notificationType: [
          "REMINDER",
          "PAYOUT_ALERT",
          "LOAN_APPROVED",
          "WARNING",
          "INFO",
        ][Math.floor(Math.random() * 5)] as any,
        isRead: Math.random() < 0.6,
        sentAt: new Date(
          Date.now() - randomBetween(0, 90) * 24 * 60 * 60 * 1000,
        ),
        userId: Math.random() < 0.5 ? ikiminaAdmin.id : undefined,
        ikiminaId: ikimina.id,
      },
    });
    notificationCount++;
  }

  console.log(`✅ Created ${notificationCount} notifications`);

  // Create audit logs
  console.log("📝 Creating audit logs...");
  let auditCount = 0;

  const auditActions = [
    { action: "CREATE", entity: "Member" },
    { action: "UPDATE", entity: "Contribution" },
    { action: "APPROVE", entity: "Loan" },
    { action: "PROCESS", entity: "Payout" },
    { action: "APPLY", entity: "Penalty" },
    { action: "DELETE", entity: "DoublePurchase" },
  ];

  for (let i = 0; i < 30; i++) {
    const auditAction =
      auditActions[Math.floor(Math.random() * auditActions.length)];

    await prisma.auditLog.create({
      data: {
        action: auditAction.action,
        entityType: auditAction.entity,
        entityId: `entity-${i}`,
        oldValue: i % 3 === 0 ? JSON.stringify({ status: "PENDING" }) : null,
        newValue: i % 3 === 0 ? JSON.stringify({ status: "APPROVED" }) : null,
        ipAddress: `192.168.1.${randomBetween(1, 254)}`,
        userId: ikiminaAdmin.id,
      },
    });
    auditCount++;
  }

  console.log(`✅ Created ${auditCount} audit logs`);

  // Print summary
  console.log("\n" + "=".repeat(70));
  console.log("🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY!");
  console.log("=".repeat(70));
  console.log("\n📊 DATA SUMMARY:");
  console.log(`  • IKIMINA Groups: 1`);
  console.log(`  • Members: 45`);
  console.log(`  • Shares: ${shares.length}`);
  console.log(`  • Cycles: 6`);
  console.log(`  • Weeks: 24`);
  console.log(`  • Contributions: ${contributionCount}`);
  console.log(`  • Payouts: ${payoutCount}`);
  console.log(`  • Loans: ${loanCount}`);
  console.log(`  • Loan Repayments: ${repaymentCount}`);
  console.log(`  • Double Purchases: ${doublePurchaseCount}`);
  console.log(`  • Penalties: ${penaltyCount}`);
  console.log(`  • REVEX Entries: ${revexCount}`);
  console.log(`  • Notifications: ${notificationCount}`);
  console.log(`  • Audit Logs: ${auditCount}`);

  console.log("\n🔐 LOGIN CREDENTIALS:");
  console.log("━".repeat(70));
  console.log("PACE Super Admin:");
  console.log("  📧 Email: pacerwanda@gmail.com");
  console.log("  🔑 Password: Pa$$word");
  console.log("\nIKIMINA Admin:");
  console.log("  📧 Email: admin@ikimina-demo.rw");
  console.log("  🔑 Password: Pa$$word");
  console.log("\nIKIMINA Treasurer:");
  console.log("  📧 Email: treasurer@ikimina-demo.rw");
  console.log("  🔑 Password: Pa$$word");
  console.log("━".repeat(70) + "\n");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
