export const runtime = "nodejs";

import { prisma } from "@/lib/prisma";
import { CURRENT_STAGES } from "@/lib/types";
import KanbanBoardClickable from "@/components/deals/kanban-board-clickable";

export default async function DealsKanbanPage() {
  const deals = await prisma.deal.findMany({
    where: {
      stage: { in: CURRENT_STAGES },
      status: "ACTIVE",
    },
    orderBy: [{ stage: "asc" }, { position: "asc" }, { createdAt: "asc" }],
  });

  return <KanbanBoardClickable initialDeals={deals as any} />;
}
