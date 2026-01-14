"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Filter,
  LayoutGrid,
  ArrowUpDown,
  MoreHorizontal,
  XCircle,
  RotateCcw,
} from "lucide-react";
import Navbar from "@/components/layout/navbar";
import { Deal, Broker, CURRENT_STAGES, STAGE_LABEL, Stage } from "@/lib/types";

import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  DragOverlay,
  useDroppable,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const toNumber = (v: unknown) => {
  const n =
    typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const formatAUD = (amount: number) =>
  new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(amount);

const Button = ({
  children,
  variant = "primary",
  className = "",
  ...props
}: any) => {
  const base =
    "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-50 h-9 px-4 py-2";
  const variants: any = {
    primary: "bg-slate-900 text-slate-50 hover:bg-slate-900/90 shadow",
    outline:
      "border border-slate-200 bg-white hover:bg-slate-100 hover:text-slate-900 text-slate-700",
    ghost: "hover:bg-slate-100 hover:text-slate-900 text-slate-600",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-100/80",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

const Badge = ({ children, className = "" }: any) => (
  <div
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none text-slate-950 border-slate-200 ${className}`}
  >
    {children}
  </div>
);

// Drop placeholder component - shows when dragging over a column
function DropPlaceholder() {
  return (
    <div className="rounded-md border-2 border-dashed border-blue-300 bg-blue-50/50 px-3 py-4 flex items-center justify-center transition-all animate-pulse">
      <span className="text-sm font-medium text-blue-500">Drop here</span>
    </div>
  );
}

function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace("#", "").trim();
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface KanbanBoardProps {
  initialDeals: Deal[];
  brokers?: Broker[];
}

function ColumnDroppable({
  stage,
  children,
  isOver,
  isDragging,
}: {
  stage: Stage;
  children: React.ReactNode;
  isOver: boolean;
  isDragging: boolean;
}) {
  const { setNodeRef } = useDroppable({ id: stage });
  return (
    <div
      ref={setNodeRef}
      className={`flex-1 overflow-y-auto pr-2 pb-10 space-y-2 transition-colors rounded-lg ${
        isOver ? "bg-blue-50/30 ring-2 ring-blue-200 ring-inset" : ""
      }`}
    >
      {children}
      {/* Show placeholder at the end when dragging over this column */}
      {isDragging && isOver && <DropPlaceholder />}
    </div>
  );
}

const LOST_REASONS = [
  "贵",
  "客人不做",
  "联系不上/不回消息",
  "被拒",
  "找了别人/车行",
  "条件不好",
  "潜在客户",
  "Lost Deal From Carsfinance",
  "Lost Leads Rednote",
] as const;

function DealCardSortable({
  deal,
  broker,
  onMarkAsLost,
  onCardClick,
}: {
  deal: Deal;
  broker?: Broker;
  onMarkAsLost: (dealId: string, reason: string) => void;
  onCardClick: (dealId: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: deal.id });

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [showLostReasons, setShowLostReasons] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setShowLostReasons(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [menuOpen]);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const borderColor = broker?.color ?? "#e2e8f0";
  const bgColor = broker?.color ? hexToRgba(broker.color, 0.08) : "#ffffff";

  const handleCardClick = () => {
    if (!menuOpen && !isDragging) {
      onCardClick(deal.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleCardClick}
      className="group relative rounded-md border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer active:cursor-grabbing bg-white select-none"
      aria-label={`Deal ${deal.title}`}
    >
      <div
        className="rounded-md"
        style={{
          backgroundColor: bgColor,
          borderLeftWidth: "6px",
          borderLeftColor: borderColor,
        }}
      >
        <div className="px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {deal.title}
              </div>
              {deal.amount && deal.amount > 0 && (
                <div className="text-xs text-slate-500 mt-0.5">
                  {formatAUD(deal.amount)}
                </div>
              )}
              {deal.restoredFromLost && (
                <div className="flex items-center gap-1 mt-1">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-700 border border-green-200">
                    <RotateCcw className="h-2.5 w-2.5" />
                    Restored
                  </span>
                </div>
              )}
            </div>

            <div className="relative" ref={menuRef}>
              <button
                className="text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="More"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setMenuOpen((v) => !v);
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 top-6 w-48 rounded-md bg-white shadow-lg border border-slate-200 z-50 overflow-hidden"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                >
                  {!showLostReasons ? (
                    <button
                      className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setShowLostReasons(true);
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Mark as Lost
                    </button>
                  ) : (
                    <div className="py-1">
                      <div className="px-3 py-1.5 text-xs font-semibold text-slate-500 border-b border-slate-100">
                        Select Reason
                      </div>
                      {LOST_REASONS.map((reason) => (
                        <button
                          key={reason}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setMenuOpen(false);
                            setShowLostReasons(false);
                            onMarkAsLost(deal.id, reason);
                          }}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function KanbanBoardClickable({
  initialDeals,
  brokers,
}: KanbanBoardProps) {
  const router = useRouter();

  React.useEffect(() => {
    const t = setInterval(() => {
      router.refresh();
    }, 5000);
    return () => clearInterval(t);
  }, [router]);

  const [deals, setDeals] = React.useState<Deal[]>(initialDeals ?? []);
  React.useEffect(() => setDeals(initialDeals ?? []), [initialDeals]);

  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [overColumnId, setOverColumnId] = React.useState<string | null>(null);
  const activeDeal = useMemo(
    () => (activeId ? deals.find((d) => d.id === activeId) : undefined),
    [activeId, deals]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const brokerById = useMemo(() => {
    const map = new Map<string, Broker>();
    (brokers ?? []).forEach((b) => map.set(b.id, b));
    return map;
  }, [brokers]);

  const dealsByStage = useMemo(() => {
    const map: Record<string, Deal[]> = {};
    for (const s of CURRENT_STAGES) map[s] = [];
    for (const d of deals) {
      const s = d.stage;
      if (!map[s]) map[s] = [];
      map[s].push(d);
    }
    for (const s of CURRENT_STAGES) {
      map[s].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    return map as Record<Stage, Deal[]>;
  }, [deals]);

  const { totalCount, totalAmount, stageStats } = useMemo(() => {
    const stats: Record<string, { count: number; amount: number }> = {};
    let sumAmount = 0;

    for (const d of deals) {
      const stageKey = String((d as any).stage ?? "UNKNOWN");
      const amount = toNumber((d as any).amount);
      sumAmount += amount;

      if (!stats[stageKey]) stats[stageKey] = { count: 0, amount: 0 };
      stats[stageKey].count += 1;
      stats[stageKey].amount += amount;
    }

    return {
      totalCount: deals.length,
      totalAmount: sumAmount,
      stageStats: stats,
    };
  }, [deals]);

  function findStageOfDeal(dealId: string): Stage | null {
    const d = deals.find((x) => x.id === dealId);
    return d?.stage ?? null;
  }

  // Persist ordering only (no stage update - stage is handled by unified API)
  async function persistReorder(orderedIds: string[]) {
    if (!orderedIds || orderedIds.length === 0) return;
    await fetch("/api/deals/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds }),
    });
  }

  async function markAsLost(dealId: string, reason: string) {
    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "LOST", lostReason: reason }),
      });
      if (res.ok) {
        setDeals((prev) => prev.filter((d) => d.id !== dealId));
        router.refresh();
      }
    } catch (e) {
      console.error("Failed to mark deal as lost:", e);
      router.refresh();
    }
  }

  // Navigate to deal detail page
  function handleCardClick(dealId: string) {
    router.push(`/deals/${dealId}`);
  }

  function onDragStart(e: DragStartEvent) {
    console.log("🟢 DRAG START:", e.active.id);
    setActiveId(String(e.active.id));
  }

  function onDragOver(e: DragOverEvent) {
    const over = e.over?.id ? String(e.over.id) : null;
    console.log("🔵 DRAG OVER:", over);

    if (!over) {
      setOverColumnId(null);
      return;
    }

    // Determine which column we're over
    const overIsStage = (CURRENT_STAGES as string[]).includes(over);
    if (overIsStage) {
      console.log("🔵 Over stage column:", over);
      setOverColumnId(over);
    } else {
      // over is a deal id, find its stage
      const dealStage = findStageOfDeal(over);
      console.log("🔵 Over deal, stage:", dealStage);
      setOverColumnId(dealStage);
    }
  }

  function onDragCancel() {
    setActiveId(null);
    setOverColumnId(null);
  }

  async function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    setOverColumnId(null);

    const active = String(e.active.id);
    const over = e.over?.id ? String(e.over.id) : null;

    if (!over) return;

    const fromStage = findStageOfDeal(active);
    if (!fromStage) return;

    const overIsStage = (CURRENT_STAGES as string[]).includes(over);
    const toStage = overIsStage
      ? (over as Stage)
      : (findStageOfDeal(over) as Stage | null);

    if (!toStage) return;

    if (fromStage === toStage) {
      const items = dealsByStage[fromStage];
      const oldIndex = items.findIndex((d) => d.id === active);
      const newIndex = items.findIndex((d) => d.id === over);

      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(items, oldIndex, newIndex);

      const timestamps = items
        .map((d) => new Date(d.createdAt).getTime())
        .sort((a, b) => a - b);
      const minTime = timestamps[0];
      const maxTime = timestamps[timestamps.length - 1];
      const timeRange = maxTime - minTime;

      setDeals((prev) => {
        const others = prev.filter((d) => d.stage !== fromStage);
        const updatedStage = reordered.map((d, idx) => {
          const newTime =
            reordered.length === 1
              ? minTime
              : minTime + (timeRange * idx) / (reordered.length - 1);
          return {
            ...d,
            createdAt: new Date(newTime).toISOString(),
          };
        });
        return [...others, ...updatedStage];
      });

      try {
        // Same-column reorder: only update ordering, no stage change
        await persistReorder(reordered.map((d) => d.id));
      } catch {
        router.refresh();
      }
      return;
    }

    // Cross-column move
    const fromItems = dealsByStage[fromStage];
    const toItems = dealsByStage[toStage];

    const moving = deals.find((d) => d.id === active);
    if (!moving) return;

    const toTimestamps = toItems.map((d) => new Date(d.createdAt).getTime());
    const newCreatedAt =
      toTimestamps.length > 0
        ? new Date(Math.max(...toTimestamps) + 1000).toISOString()
        : new Date().toISOString();

    const newFrom = fromItems.filter((d) => d.id !== active);
    const newTo = [
      ...toItems,
      { ...moving, stage: toStage, createdAt: newCreatedAt },
    ];

    setDeals((prev) => {
      const keep = prev.filter(
        (d) => d.stage !== fromStage && d.stage !== toStage
      );
      return [...keep, ...newFrom, ...newTo];
    });

    try {
      const stageRes = await fetch(`/api/deals/${active}/stage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toStage, source: "KANBAN" }),
      });

      if (!stageRes.ok) {
        router.refresh();
        return;
      }

      // STEP 2: Update ordering in both columns (no stage update)
      await persistReorder(newFrom.map((d) => d.id));
      await persistReorder(newTo.map((d) => d.id));

      // STEP 3: Update createdAt for the moved deal
      await fetch(`/api/deals/${active}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ createdAt: newCreatedAt }),
      });
    } catch (error) {
      console.error("Drag operation failed:", error);
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navbar */}
      <Navbar />

      {/* Header controls */}
      <div className="px-6 py-4 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-slate-900">Deals</h1>
            <Badge className="bg-slate-100 text-slate-700 border-slate-200 px-3 py-1">
              {formatAUD(totalAmount)}
            </Badge>
            <Badge className="bg-slate-100 text-slate-700 border-slate-200 px-3 py-1">
              #{totalCount} Deals
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2">
              <LayoutGrid className="h-4 w-4" /> LIST
            </Button>
            <Button variant="outline" className="gap-2">
              <ArrowUpDown className="h-4 w-4" /> SORT
            </Button>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" /> FILTERS
            </Button>
            <button
              onClick={() => router.push("/admin/deals/new")}
              className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 active:scale-[0.99]"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[14px] leading-none">
                +
              </span>
              ADD NEW
            </button>
          </div>
        </div>
      </div>

      {/* Debug Bar */}
      <div className="px-6 py-2 bg-yellow-100 border-b border-yellow-300 text-sm font-mono">
        <span className="font-bold">DEBUG:</span>{" "}
        activeId={activeId ?? "null"} | overColumnId={overColumnId ?? "null"} | isDragging={!!activeId ? "true" : "false"}
      </div>

      {/* Kanban */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden bg-slate-100/50 p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
        >
          <div className="flex gap-6 h-full min-w-max">
            {CURRENT_STAGES.map((stage: Stage) => {
              const stageDeals = dealsByStage[stage] ?? [];
              const stat = stageStats[String(stage)] ?? { count: 0, amount: 0 };

              return (
                <div key={stage} className="flex flex-col w-[320px] h-full">
                  <div className="flex flex-col gap-1 mb-3">
                    <div className="flex items-center justify-between text-slate-700 font-semibold text-sm">
                      <span className="uppercase tracking-wider">
                        {STAGE_LABEL[stage]}
                      </span>

                      <div className="flex items-center gap-2">
                        <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">
                          {formatAUD(stat.amount)}
                        </span>
                        <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">
                          #{stat.count}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`h-1 w-full rounded-full mt-1 ${
                        stageDeals.length ? "bg-blue-500" : "bg-slate-200"
                      }`}
                    />
                  </div>

                  <SortableContext
                    items={stageDeals.map((d) => d.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <ColumnDroppable
                      stage={stage}
                      isOver={overColumnId === stage}
                      isDragging={!!activeId}
                    >
                      {stageDeals.map((deal) => {
                        const broker = deal.brokerId
                          ? brokerById.get(deal.brokerId)
                          : undefined;
                        return (
                          <DealCardSortable
                            key={deal.id}
                            deal={deal}
                            broker={broker}
                            onMarkAsLost={markAsLost}
                            onCardClick={handleCardClick}
                          />
                        );
                      })}

                      {stageDeals.length === 0 && !activeId && (
                        <div className="rounded-md border border-dashed border-slate-200 bg-white px-3 py-2 text-xs text-slate-400">
                          No deals
                        </div>
                      )}
                    </ColumnDroppable>
                  </SortableContext>
                </div>
              );
            })}
          </div>

          <DragOverlay>
            {activeDeal ? (
              <div className="rounded-md border border-slate-200 shadow bg-white px-3 py-2 w-[300px]">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {activeDeal.title}
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}
