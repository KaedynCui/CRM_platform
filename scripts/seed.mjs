import "dotenv/config";
import { PrismaClient } from "../generated/prisma/index.js";

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL, // 关键：显式传入
});

async function main() {
  await prisma.deal.createMany({
    data: [
      { title: "John - Enquiry", amount: 8000, stage: "ENQUIRY", position: 0 },
      { title: "Amy - Enquiry", amount: 12000, stage: "ENQUIRY", position: 1 },
      {
        title: "Tom - Opportunity",
        amount: 25000,
        stage: "OPPORTUNITY",
        position: 0,
      },
    ],
  });

  console.log("✅ Seed done");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
