export const runtime = "nodejs";

import { prisma } from "@/lib/prisma";
import { CURRENT_STAGES } from "@/lib/types";
import { getCurrentUser } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import KanbanClient from "./kanban-client";

export default async function DealsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const whereClause: { stage: { in: string[] }; status: string; ownerId?: string } = {
    stage: { in: CURRENT_STAGES },
    status: "ACTIVE",
  };

  // BROKER can only see their own deals
  if (user.role === "BROKER") {
    whereClause.ownerId = user.id;
  }

  const deals = await prisma.deal.findMany({
    where: whereClause,
    orderBy: [{ stage: "asc" }, { position: "asc" }, { createdAt: "asc" }],
    include: {
      owner: {
        select: {
          username: true,
        },
      },
    },
  });

  // Map deals to include ownerUsername
  const dealsWithOwner = deals.map((deal) => ({
    ...deal,
    ownerUsername: deal.owner?.username ?? null,
  }));

  return <KanbanClient initialDeals={dealsWithOwner as any} />;
}
