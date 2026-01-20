/*
  Warnings:

  - A unique constraint covering the columns `[referenceNumber]` on the table `double_purchases` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "double_purchases" ADD COLUMN     "referenceNumber" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "double_purchases_referenceNumber_key" ON "double_purchases"("referenceNumber");
