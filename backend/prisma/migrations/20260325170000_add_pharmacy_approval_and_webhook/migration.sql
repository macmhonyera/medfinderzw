-- AlterTable: add isApproved and registrationNote to Pharmacy
ALTER TABLE "Pharmacy" ADD COLUMN     "isApproved" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "registrationNote" TEXT;

-- AlterTable: add webhookKey to PharmacyBranch
ALTER TABLE "PharmacyBranch" ADD COLUMN     "webhookKey" TEXT;

-- CreateIndex: unique webhook key per branch
CREATE UNIQUE INDEX "PharmacyBranch_webhookKey_key" ON "PharmacyBranch"("webhookKey");
