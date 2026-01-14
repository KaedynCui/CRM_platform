import { prisma } from "../lib/prisma";
import { hashSync } from "bcryptjs";

async function main() {
  // ========== Seed Users ==========
  const users = [
    { id: "seed-user-admin", username: "admin", role: "ADMIN" as const },
    { id: "seed-user-amy", username: "amy", role: "BROKER" as const },
    { id: "seed-user-jo", username: "jo", role: "BROKER" as const },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        username: u.username,
        role: u.role,
        passwordHash: hashSync(u.username, 10),
      },
      create: {
        id: u.id,
        username: u.username,
        role: u.role,
        passwordHash: hashSync(u.username, 10),
      },
    });
  }
  console.log("✅ Users seeded: admin, amy, jo");

  // ========== Seed Deals ==========
  await prisma.deal.upsert({
    where: { id: "seed-deal-1" },
    update: {
      title: "Tom – First Home Buyer",
      amount: 650000,
      stage: "ENQUIRY",
      position: 0,
    },
    create: {
      id: "seed-deal-1",
      title: "Tom – First Home Buyer",
      amount: 650000,
      stage: "ENQUIRY",
      position: 0,
    },
  });

  await prisma.deal.upsert({
    where: { id: "seed-deal-2" },
    update: {
      title: "Amy – Refinance",
      amount: 820000,
      stage: "APPLICATION",
      position: 0,
    },
    create: {
      id: "seed-deal-2",
      title: "Amy – Refinance",
      amount: 820000,
      stage: "APPLICATION",
      position: 0,
    },
  });

  await prisma.deal.upsert({
    where: { id: "seed-deal-3" },
    update: {
      title: "Leo – Investor Loan",
      amount: 1200000,
      stage: "ASSESSMENT",
      position: 0,
    },
    create: {
      id: "seed-deal-3",
      title: "Leo – Investor Loan",
      amount: 1200000,
      stage: "ASSESSMENT",
      position: 0,
    },
  });

  console.log("✅ Seed finished");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
