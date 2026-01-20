-- CreateEnum
CREATE TYPE "RevexType" AS ENUM ('INCOME', 'EXPENSE');

-- CreateTable
CREATE TABLE "revex_entries" (
    "__kp_RevexEntry" TEXT NOT NULL,
    "type" "RevexType" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "_kf_CreatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "_kf_IKIMINA" TEXT NOT NULL,

    CONSTRAINT "revex_entries_pkey" PRIMARY KEY ("__kp_RevexEntry")
);

-- AddForeignKey
ALTER TABLE "revex_entries" ADD CONSTRAINT "revex_entries__kf_IKIMINA_fkey" FOREIGN KEY ("_kf_IKIMINA") REFERENCES "ikiminas"("__kp_IKIMINA") ON DELETE CASCADE ON UPDATE CASCADE;
