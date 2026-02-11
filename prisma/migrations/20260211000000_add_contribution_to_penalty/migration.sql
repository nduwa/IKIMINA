-- AlterTable
ALTER TABLE "penalties" ADD COLUMN "_kf_Contribution" TEXT;

-- AddForeignKey
ALTER TABLE "penalties" ADD CONSTRAINT "penalties__kf_Contribution_fkey" FOREIGN KEY ("_kf_Contribution") REFERENCES "contributions"("__kp_Contribution") ON DELETE CASCADE ON UPDATE CASCADE;
