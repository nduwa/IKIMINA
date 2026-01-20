/*
  Warnings:

  - Made the column `referenceNumber` on table `double_purchases` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "double_purchases" ALTER COLUMN "referenceNumber" SET NOT NULL;
