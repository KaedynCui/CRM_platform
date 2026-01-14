export const runtime = "nodejs";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import LostClient from "./lost-client";

export default async function LostPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const whereClause: { status: string; ownerId?: string } = {
    status: "LOST",
  };

  // BROKER can only see their own deals
  if (user.role === "BROKER") {
    whereClause.ownerId = user.id;
  }

  const deals = await prisma.deal.findMany({
    where: whereClause,
    select: {
      id: true,
      title: true,
      stage: true,
      amount: true,
      brokerId: true,
      createdAt: true,
      lostReason: true,
    },
    orderBy: [{ stage: "asc" }, { position: "asc" }, { createdAt: "asc" }],
  });

  return <LostClient initialDeals={deals as any} />;
}
