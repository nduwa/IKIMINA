-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'PACE_ADMIN', 'IKIMINA_ADMIN', 'IKIMINA_TREASURER', 'IKIMINA_MEMBER');

-- CreateEnum
CREATE TYPE "UserScope" AS ENUM ('PACE', 'IKIMINA');

-- CreateEnum
CREATE TYPE "CycleType" AS ENUM ('WEEKLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "CycleFrequency" AS ENUM ('WEEKLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "PayoutType" AS ENUM ('REGULAR', 'DOUBLE_PURCHASE');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'ACTIVE', 'COMPLETED');

-- CreateEnum
CREATE TYPE "DoublePurchaseStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PenaltyType" AS ENUM ('LATE_CONTRIBUTION', 'MISSED_CONTRIBUTION', 'LATE_LOAN_REPAYMENT', 'MANUAL');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ANNOUNCEMENT', 'REMINDER', 'PAYOUT_ALERT', 'CONTRIBUTION_DUE', 'LOAN_APPROVED', 'LOAN_REJECTED');

-- CreateTable
CREATE TABLE "users" (
    "__kp_User" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "nid" TEXT,
    "pid" TEXT,
    "role" "UserRole" NOT NULL,
    "scope" "UserScope" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLogin" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_IKIMINA" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("__kp_User")
);

-- CreateTable
CREATE TABLE "ikiminas" (
    "__kp_IKIMINA" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "description" TEXT,
    "registrationNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "cycleType" "CycleType" NOT NULL DEFAULT 'WEEKLY',
    "contributionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cycleFrequency" "CycleFrequency" NOT NULL DEFAULT 'WEEKLY',
    "gracePeriodDays" INTEGER,
    "lateFeeBeforePayout" DOUBLE PRECISION,
    "lateFeeAfterPayout" DOUBLE PRECISION,
    "payoutRules" TEXT,
    "penaltyRules" TEXT,
    "absenceFee" DOUBLE PRECISION,
    "penaltyGraceDays" INTEGER,
    "doublePurchaseRules" TEXT,
    "doublePurchaseEnabled" BOOLEAN NOT NULL DEFAULT false,
    "maxSharesPerMember" INTEGER DEFAULT 2,
    "doublePurchaseRates" TEXT,
    "loanRules" TEXT,
    "maxLoanAmount" DOUBLE PRECISION,
    "loanInterestRate" DOUBLE PRECISION,
    "cycleDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_CreatedBy" TEXT NOT NULL,

    CONSTRAINT "ikiminas_pkey" PRIMARY KEY ("__kp_IKIMINA")
);

-- CreateTable
CREATE TABLE "payout_amounts" (
    "__kp_PayoutAmount" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "payout_amounts_pkey" PRIMARY KEY ("__kp_PayoutAmount")
);

-- CreateTable
CREATE TABLE "share_amounts" (
    "__kp_ShareAmount" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "description" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "share_amounts_pkey" PRIMARY KEY ("__kp_ShareAmount")
);

-- CreateTable
CREATE TABLE "seasons" (
    "__kp_Season" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "seasons_pkey" PRIMARY KEY ("__kp_Season")
);

-- CreateTable
CREATE TABLE "module_activations" (
    "__kp_ModuleActivation" TEXT NOT NULL,
    "moduleName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "activatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "module_activations_pkey" PRIMARY KEY ("__kp_ModuleActivation")
);

-- CreateTable
CREATE TABLE "members" (
    "__kp_Member" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT NOT NULL,
    "nid" TEXT,
    "pid" TEXT,
    "address" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "members_pkey" PRIMARY KEY ("__kp_Member")
);

-- CreateTable
CREATE TABLE "shares" (
    "__kp_Share" TEXT NOT NULL,
    "shareNumber" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_Member" TEXT,
    "_kf_Season" TEXT,

    CONSTRAINT "shares_pkey" PRIMARY KEY ("__kp_Share")
);

-- CreateTable
CREATE TABLE "cycles" (
    "__kp_Cycle" TEXT NOT NULL,
    "cycleNumber" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "isLocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "cycles_pkey" PRIMARY KEY ("__kp_Cycle")
);

-- CreateTable
CREATE TABLE "weeks" (
    "__kp_Week" TEXT NOT NULL,
    "weekNumber" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_Cycle" TEXT NOT NULL,

    CONSTRAINT "weeks_pkey" PRIMARY KEY ("__kp_Week")
);

-- CreateTable
CREATE TABLE "contributions" (
    "__kp_Contribution" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "arrears" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_Share" TEXT NOT NULL,
    "_kf_Cycle" TEXT NOT NULL,
    "_kf_Week" TEXT,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "contributions_pkey" PRIMARY KEY ("__kp_Contribution")
);

-- CreateTable
CREATE TABLE "payouts" (
    "__kp_Payout" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payoutType" "PayoutType" NOT NULL DEFAULT 'REGULAR',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_Share" TEXT NOT NULL,
    "_kf_Cycle" TEXT NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("__kp_Payout")
);

-- CreateTable
CREATE TABLE "loans" (
    "__kp_Loan" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "interestRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "status" "LoanStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_Member" TEXT NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "loans_pkey" PRIMARY KEY ("__kp_Loan")
);

-- CreateTable
CREATE TABLE "loan_repayments" (
    "__kp_LoanRepayment" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_Loan" TEXT NOT NULL,
    "_kf_Cycle" TEXT NOT NULL,

    CONSTRAINT "loan_repayments_pkey" PRIMARY KEY ("__kp_LoanRepayment")
);

-- CreateTable
CREATE TABLE "double_purchases" (
    "__kp_DoublePurchase" TEXT NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "remainingCycles" INTEGER,
    "status" "DoublePurchaseStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_Share" TEXT NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "double_purchases_pkey" PRIMARY KEY ("__kp_DoublePurchase")
);

-- CreateTable
CREATE TABLE "penalties" (
    "__kp_Penalty" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "penaltyType" "PenaltyType" NOT NULL,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "isAutoCalculated" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_Member" TEXT NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "penalties_pkey" PRIMARY KEY ("__kp_Penalty")
);

-- CreateTable
CREATE TABLE "notifications" (
    "__kp_Notification" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "notificationType" "NotificationType" NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_User" TEXT,
    "_kf_IKIMINA" TEXT,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("__kp_Notification")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "__kp_AuditLog" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "oldValue" TEXT,
    "newValue" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "_kf_User" TEXT NOT NULL,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("__kp_AuditLog")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_nid_key" ON "users"("nid");

-- CreateIndex
CREATE UNIQUE INDEX "users_pid_key" ON "users"("pid");

-- CreateIndex
CREATE UNIQUE INDEX "ikiminas_registrationNumber_key" ON "ikiminas"("registrationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "module_activations__kf_IKIMINA_moduleName_key" ON "module_activations"("_kf_IKIMINA", "moduleName");

-- CreateIndex
CREATE UNIQUE INDEX "members_nid_key" ON "members"("nid");

-- CreateIndex
CREATE UNIQUE INDEX "members_pid_key" ON "members"("pid");

-- CreateIndex
CREATE UNIQUE INDEX "shares_shareNumber_key" ON "shares"("shareNumber");

-- CreateIndex
CREATE UNIQUE INDEX "cycles__kf_IKIMINA_cycleNumber_key" ON "cycles"("_kf_IKIMINA", "cycleNumber");

-- CreateIndex
CREATE UNIQUE INDEX "weeks__kf_Cycle_weekNumber_key" ON "weeks"("_kf_Cycle", "weekNumber");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ikiminas" ADD CONSTRAINT "ikiminas__kf_CreatedBy_fkey" FOREIGN KEY ("_kf_CreatedBy") REFERENCES "users"("__kp_User") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_amounts" ADD CONSTRAINT "payout_amounts__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "share_amounts" ADD CONSTRAINT "share_amounts__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seasons" ADD CONSTRAINT "seasons__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_activations" ADD CONSTRAINT "module_activations__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shares" ADD CONSTRAINT "shares__kf_Member_fkey" FOREIGN KEY ("_kf_Member") REFERENCES "members"("__kp_Member") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shares" ADD CONSTRAINT "shares__kf_Season_fkey" FOREIGN KEY ("_kf_Season") REFERENCES "seasons"("__kp_Season") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cycles" ADD CONSTRAINT "cycles__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weeks" ADD CONSTRAINT "weeks__kf_Cycle_fkey" FOREIGN KEY ("_kf_Cycle") REFERENCES "cycles"("__kp_Cycle") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions__kf_Cycle_fkey" FOREIGN KEY ("_kf_Cycle") REFERENCES "cycles"("__kp_Cycle") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions__kf_Week_fkey" FOREIGN KEY ("_kf_Week") REFERENCES "weeks"("__kp_Week") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions__kf_Share_fkey" FOREIGN KEY ("_kf_Share") REFERENCES "shares"("__kp_Share") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts__kf_Cycle_fkey" FOREIGN KEY ("_kf_Cycle") REFERENCES "cycles"("__kp_Cycle") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts__kf_Share_fkey" FOREIGN KEY ("_kf_Share") REFERENCES "shares"("__kp_Share") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans__kf_Member_fkey" FOREIGN KEY ("_kf_Member") REFERENCES "members"("__kp_Member") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loan_repayments" ADD CONSTRAINT "loan_repayments__kf_Cycle_fkey" FOREIGN KEY ("_kf_Cycle") REFERENCES "cycles"("__kp_Cycle") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loan_repayments" ADD CONSTRAINT "loan_repayments__kf_Loan_fkey" FOREIGN KEY ("_kf_Loan") REFERENCES "loans"("__kp_Loan") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "double_purchases" ADD CONSTRAINT "double_purchases__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "double_purchases" ADD CONSTRAINT "double_purchases__kf_Share_fkey" FOREIGN KEY ("_kf_Share") REFERENCES "shares"("__kp_Share") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penalties" ADD CONSTRAINT "penalties__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penalties" ADD CONSTRAINT "penalties__kf_Member_fkey" FOREIGN KEY ("_kf_Member") REFERENCES "members"("__kp_Member") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications__kf_User_fkey" FOREIGN KEY ("_kf_User") REFERENCES "users"("__kp_User") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs__kf_User_fkey" FOREIGN KEY ("_kf_User") REFERENCES "users"("__kp_User") ON DELETE RESTRICT ON UPDATE CASCADE;
