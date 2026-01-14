"use client";

import dynamic from "next/dynamic";
import type { Deal } from "@/lib/types";

const KanbanBoard = dynamic(() => import("@/components/deals/kanban-board"), {
  ssr: false,
  loading: () => <div className="p-6 text-slate-600">Loading Kanban…</div>,
});

export default function KanbanClient({
  initialDeals,
}: {
  initialDeals: Deal[];
}) {
  return <KanbanBoard initialDeals={initialDeals} />;
}
