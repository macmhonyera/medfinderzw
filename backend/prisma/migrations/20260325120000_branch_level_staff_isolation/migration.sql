-- AlterTable: add branchId to PharmacyStaff
ALTER TABLE "PharmacyStaff" ADD COLUMN "branchId" TEXT;

-- AddForeignKey: PharmacyStaff.branchId -> PharmacyBranch.id
ALTER TABLE "PharmacyStaff" ADD CONSTRAINT "PharmacyStaff_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "PharmacyBranch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- DropIndex: old unique constraint
DROP INDEX "PharmacyStaff_userId_pharmacyId_key";

-- CreateIndex: new composite unique constraint
CREATE UNIQUE INDEX "PharmacyStaff_userId_pharmacyId_branchId_key" ON "PharmacyStaff"("userId", "pharmacyId", "branchId");
