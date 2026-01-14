-- CreateEnum
CREATE TYPE "Stage" AS ENUM ('ENQUIRY', 'OPPORTUNITY', 'APPLICATION_1', 'ASSESSMENT_2', 'APPROVAL_3');

-- CreateTable
CREATE TABLE "Deal" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "stage" "Stage" NOT NULL DEFAULT 'ENQUIRY',
    "position" INTEGER NOT NULL DEFAULT 0,
    "brokerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Deal_pkey" PRIMARY KEY ("id")
);
