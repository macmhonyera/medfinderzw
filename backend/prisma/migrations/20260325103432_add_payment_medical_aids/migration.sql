-- AlterTable
ALTER TABLE "PharmacyBranch" ADD COLUMN     "acceptedMedicalAids" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "paymentMethods" TEXT[] DEFAULT ARRAY[]::TEXT[];
