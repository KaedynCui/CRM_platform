-- AlterTable
ALTER TABLE "DealContact" ADD COLUMN     "entityName" TEXT,
ADD COLUMN     "entityType" TEXT NOT NULL DEFAULT 'PERSON',
ADD COLUMN     "phoneArea" TEXT,
ADD COLUMN     "phonePrefix" TEXT DEFAULT '61',
ALTER COLUMN "firstName" DROP NOT NULL,
ALTER COLUMN "lastName" DROP NOT NULL;
