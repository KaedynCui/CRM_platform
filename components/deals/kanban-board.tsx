"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Filter,
  LayoutGrid,
  ArrowUpDown,
  MoreHorizontal,
  Bell,
  ChevronDown,
  XCircle,
  RotateCcw,
  Plus,
  X,
} from "lucide-react";
import {
  Deal,
  CURRENT_STAGES,
  STAGE_LABEL,
  Stage,
  OWNER_BORDER_COLORS,
} from "@/lib/types";

import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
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
import SearchBar from "@/components/search-bar";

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
}

function ColumnDroppable({
  stage,
  children,
}: {
  stage: Stage;
  children: React.ReactNode;
}) {
  const { setNodeRef } = useDroppable({ id: stage });
  return (
    <div
      ref={setNodeRef}
      className="flex-1 overflow-y-auto pr-2 pb-10 space-y-2"
    >
      {children}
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
  onMarkAsLost,
  onCardClick,
}: {
  deal: Deal;
  onMarkAsLost: (dealId: string, reason: string) => void;
  onCardClick?: (dealId: string) => void;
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

  // Use owner-based border color
  const ownerKey = deal.ownerUsername?.toLowerCase() ?? "admin";
  const borderColor =
    OWNER_BORDER_COLORS[ownerKey] ?? OWNER_BORDER_COLORS["admin"] ?? "#e2e8f0";
  const bgColor = hexToRgba(borderColor, 0.08);

  const handleCardClick = () => {
    // Only navigate if not dragging and menu is closed
    if (!isDragging && !menuOpen) {
      onCardClick?.(deal.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleCardClick}
      className="group relative rounded-md border border-slate-200 shadow-sm hover:shadow hover:border-slate-300 transition-all bg-white select-none cursor-pointer active:cursor-grabbing"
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
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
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

export default function KanbanBoard({ initialDeals }: KanbanBoardProps) {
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
  const activeDeal = useMemo(
    () => (activeId ? deals.find((d) => d.id === activeId) : undefined),
    [activeId, deals]
  );

  const [hoverStage, setHoverStage] = React.useState<Stage | null>(null);
  const [hoverOverId, setHoverOverId] = React.useState<string | null>(null);

  // Memoized lookup map from deal.id to deal.stage
  const dealIdToStage = useMemo(() => {
    const map = new Map<string, Stage>();
    for (const deal of deals) {
      map.set(deal.id, deal.stage);
    }
    return map;
  }, [deals]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 10 } })
  );

  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDivElement | null>(null);

  const [dealsMenuOpen, setDealsMenuOpen] = React.useState(false);
  const dealsMenuRef = React.useRef<HTMLDivElement | null>(null);

  const [customStages, setCustomStages] = React.useState<string[]>([]);
  const [showAddColumnModal, setShowAddColumnModal] = React.useState(false);
  const [newColumnName, setNewColumnName] = React.useState("");

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
      if (
        dealsMenuRef.current &&
        !dealsMenuRef.current.contains(e.target as Node)
      ) {
        setDealsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const allStages = useMemo(() => {
    return [...CURRENT_STAGES, ...customStages] as string[];
  }, [customStages]);

  const dealsByStage = useMemo(() => {
    const map: Record<string, Deal[]> = {};
    for (const s of allStages) map[s] = [];
    for (const d of deals) {
      const s = d.stage;
      if (!map[s]) map[s] = [];
      map[s].push(d);
    }
    for (const s of allStages) {
      map[s]?.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    return map as Record<string, Deal[]>;
  }, [deals, allStages]);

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

  async function persistReorder(stage: Stage, orderedIds: string[]) {
    if (!orderedIds) return;
    await fetch("/api/deals/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage, orderedIds }),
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

  function handleAddColumn() {
    const trimmed = newColumnName.trim();
    if (!trimmed) return;
    if (allStages.includes(trimmed)) {
      alert("Column already exists");
      return;
    }
    setCustomStages((prev) => [...prev, trimmed]);
    setNewColumnName("");
    setShowAddColumnModal(false);
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function onDragOver(e: DragOverEvent) {
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) {
      setHoverStage(null);
      setHoverOverId(null);
      return;
    }

    setHoverOverId(overId);

    // Check if overId is a stage (column)
    if (allStages.includes(overId)) {
      setHoverStage(overId as Stage);
      return;
    }

    // Otherwise, overId is a deal card - resolve its stage from the lookup map
    const stage = dealIdToStage.get(overId);
    setHoverStage(stage ?? null);
  }

  function onDragCancel() {
    setActiveId(null);
    setHoverStage(null);
    setHoverOverId(null);
  }

  async function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    setHoverStage(null);
    setHoverOverId(null);

    const active = String(e.active.id);
    const over = e.over?.id ? String(e.over.id) : null;
    if (!over) return;

    const fromStage = findStageOfDeal(active);
    if (!fromStage) return;

    // over 可能是 stage（列容器），也可能是另一个 deal.id（卡片）
    const toStage = (CURRENT_STAGES as string[]).includes(over)
      ? (over as Stage)
      : (findStageOfDeal(over) as Stage | null);

    if (!toStage) return;

    // Same column reorder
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
        await persistReorder(
          fromStage,
          reordered.map((d) => d.id)
        );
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

    const previousDeals = deals;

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
        setDeals(previousDeals);
        router.refresh();
        return;
      }
    } catch {
      setDeals(previousDeals);
      router.refresh();
      return;
    }

    try {
      await persistReorder(
        fromStage,
        newFrom.map((d) => d.id)
      );
      await persistReorder(
        toStage,
        newTo.map((d) => d.id)
      );
    } catch {
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="flex h-16 items-center pl-2 pr-6 gap-4">
          <div
            className="flex items-center cursor-pointer py-2 -ml-1 pl-1 pr-2"
            onClick={() => router.push("/admin/deals")}
          >
            <Image
              src="/LifexLogo.png"
              alt="LifeX CRM"
              width={180}
              height={52}
              priority
              className="h-10 w-auto opacity-95 hover:opacity-100 transition"
            />
          </div>

          <SearchBar />

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            {/* Deals Dropdown */}
            <div className="relative" ref={dealsMenuRef}>
              <button
                type="button"
                onClick={() => setDealsMenuOpen((v) => !v)}
                className="flex items-center gap-1 text-blue-600 font-semibold hover:text-blue-700 transition-colors"
              >
                Deals
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    dealsMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dealsMenuOpen && (
                <div className="absolute left-0 mt-2 w-40 rounded-lg bg-white shadow-lg border border-slate-200 z-50 overflow-hidden">
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => {
                      router.push("/admin/deals");
                      setDealsMenuOpen(false);
                    }}
                  >
                    Deals
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => {
                      router.push("/admin/lost");
                      setDealsMenuOpen(false);
                    }}
                  >
                    Lost
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => {
                      router.push("/admin/history");
                      setDealsMenuOpen(false);
                    }}
                  >
                    History
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => router.push("/admin/Dashboard")}
              className="hover:text-slate-900 transition-colors"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <Button variant="ghost" className="px-2 w-9 h-9">
              <Bell className="h-5 w-5" />
            </Button>

            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold border border-indigo-200 hover:ring-2 hover:ring-indigo-300 transition"
                aria-label="User menu"
              >
                JD
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white shadow-lg border border-slate-200 z-50 overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3 border-b">
                    <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-white font-semibold">
                      LT
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        LifeX Team
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        THINK ADVANCE SOLUTIONS T/A LIFEX
                      </div>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => {
                        setUserMenuOpen(false);
                        router.push("/settings");
                      }}
                    >
                      <span className="text-slate-500">⚙️</span>
                      Settings
                    </button>

                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => signOut({ callbackUrl: "/login" })}
                    >
                      <span className="text-slate-500">⏻</span>
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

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
            {allStages.map((stage: string) => {
              const stageDeals = dealsByStage[stage] ?? [];
              const stat = stageStats[String(stage)] ?? { count: 0, amount: 0 };
              const isCustom = customStages.includes(stage);

              return (
                <div key={stage} className="flex flex-col w-[320px] h-full">
                  <div className="flex flex-col gap-1 mb-3">
                    <div className="flex items-center justify-between text-slate-700 font-semibold text-sm">
                      <span className="uppercase tracking-wider">
                        {STAGE_LABEL[stage as Stage] ?? stage}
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
                        stageDeals.length
                          ? isCustom
                            ? "bg-purple-500"
                            : "bg-blue-500"
                          : "bg-slate-200"
                      }`}
                    />
                  </div>

                  <SortableContext
                    items={stageDeals.map((d) => d.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <ColumnDroppable stage={stage as Stage}>
                      {(() => {
                        // Compute insertion index for drop preview
                        let insertIndex: number | null = null;
                        if (activeId && hoverStage === stage) {
                          // Check if hoverOverId is a deal in this column
                          const hoverDealIndex = stageDeals.findIndex(
                            (d) => d.id === hoverOverId
                          );
                          if (hoverDealIndex !== -1) {
                            // Preview before the hovered deal
                            insertIndex = hoverDealIndex;
                          } else if (hoverOverId === stage) {
                            // Hovering the column itself
                            insertIndex =
                              stageDeals.length === 0 ? 0 : stageDeals.length;
                          }
                        }

                        const dropPreview = (
                          <div
                            key="drop-preview"
                            className="rounded-md border-2 border-dashed border-blue-300 bg-blue-50/60 px-3 py-2 text-xs text-blue-700"
                          >
                            Drop items here
                          </div>
                        );

                        // Build the list with preview at the correct position
                        const elements: React.ReactNode[] = [];

                        stageDeals.forEach((deal, i) => {
                          // Render preview before this card if insertIndex matches
                          if (insertIndex === i) {
                            elements.push(dropPreview);
                          }
                          elements.push(
                            <DealCardSortable
                              key={deal.id}
                              deal={deal}
                              onMarkAsLost={markAsLost}
                              onCardClick={(id) => router.push(`/deals/${id}`)}
                            />
                          );
                        });

                        // Render preview at end if insertIndex equals stageDeals.length
                        if (insertIndex === stageDeals.length) {
                          elements.push(dropPreview);
                        }

                        return elements;
                      })()}

                      {/* Empty column placeholder - suppressed when hover preview is visible */}
                      {stageDeals.length === 0 && !(activeId && hoverStage === stage) && (
                        <div className="rounded-md border border-dashed border-slate-200 bg-white px-3 py-2 text-xs text-slate-400">
                          Drop here
                        </div>
                      )}
                    </ColumnDroppable>
                  </SortableContext>
                </div>
              );
            })}

            {/* Add Column Button */}
            <div className="flex flex-col w-[320px] h-full">
              <button
                onClick={() => setShowAddColumnModal(true)}
                className="flex items-center justify-center gap-2 w-full h-12 rounded-lg border-2 border-dashed border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
              >
                <Plus className="h-5 w-5" />
                <span className="font-medium">Add Column</span>
              </button>
            </div>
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

      {/* Add Column Modal */}
      {showAddColumnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="text-lg font-semibold text-slate-900">
                Add New Column
              </h3>
              <button
                onClick={() => {
                  setShowAddColumnModal(false);
                  setNewColumnName("");
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Column Name
              </label>
              <input
                type="text"
                value={newColumnName}
                onChange={(e) => setNewColumnName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddColumn();
                }}
                placeholder="Enter column name..."
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 px-4 py-3 border-t bg-slate-50 rounded-b-lg">
              <button
                onClick={() => {
                  setShowAddColumnModal(false);
                  setNewColumnName("");
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddColumn}
                disabled={!newColumnName.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Column
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
