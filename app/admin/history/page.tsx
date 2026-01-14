export const runtime = "nodejs";

import { prisma } from "@/lib/prisma";
import { HISTORY_STAGES } from "@/lib/types";
import { getCurrentUser } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import HistoryClient from "./history-client";

export default async function HistoryPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const whereClause: { stage: { in: string[] }; ownerId?: string } = {
    stage: { in: HISTORY_STAGES },
  };

  // BROKER can only see their own deals
  if (user.role === "BROKER") {
    whereClause.ownerId = user.id;
  }

  const deals = await prisma.deal.findMany({
    where: whereClause,
    orderBy: [{ stage: "asc" }, { createdAt: "asc" }],
  });

  return <HistoryClient initialDeals={deals as any} />;
}
