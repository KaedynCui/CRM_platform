"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, Filter, LayoutGrid, ArrowUpDown, Bell, ChevronDown, RotateCcw, Plus, X } from "lucide-react";
import { Deal, STAGE_LABEL } from "@/lib/types";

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

type LostReason = (typeof LOST_REASONS)[number];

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

interface LostClientProps {
  initialDeals: Deal[];
}

function DealCard({ deal, onRestore }: { deal: Deal; onRestore: (id: string) => void }) {
  return (
    <div className="group relative rounded-md border border-slate-200 shadow-sm hover:shadow hover:border-slate-300 transition-all bg-white">
      <div className="rounded-md bg-white" style={{ borderLeftWidth: "6px", borderLeftColor: "#ef4444" }}>
        <div className="px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {deal.title}
              </div>
              {deal.amount !== undefined && deal.amount > 0 && (
                <div className="text-xs text-slate-500 mt-1">
                  {formatAUD(deal.amount)}
                </div>
              )}
              <div className="text-xs text-slate-400 mt-1">
                Stage: {STAGE_LABEL[deal.stage] ?? deal.stage}
              </div>
            </div>
            <button
              onClick={() => onRestore(deal.id)}
              className="text-slate-400 hover:text-green-600 opacity-0 group-hover:opacity-100 transition-opacity p-1"
              title="Restore to Active"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LostClient({ initialDeals }: LostClientProps) {
  const router = useRouter();
  const [deals, setDeals] = React.useState<Deal[]>(initialDeals ?? []);

  React.useEffect(() => setDeals(initialDeals ?? []), [initialDeals]);

  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDivElement | null>(null);

  // Deals dropdown menu
  const [dealsMenuOpen, setDealsMenuOpen] = React.useState(false);
  const dealsMenuRef = React.useRef<HTMLDivElement | null>(null);

  // Custom columns
  const [customReasons, setCustomReasons] = React.useState<string[]>([]);
  const [showAddColumnModal, setShowAddColumnModal] = React.useState(false);
  const [newColumnName, setNewColumnName] = React.useState("");

  const allReasons = useMemo(() => {
    return [...LOST_REASONS, ...customReasons];
  }, [customReasons]);

  function handleAddColumn() {
    const trimmed = newColumnName.trim();
    if (!trimmed) return;
    if (allReasons.includes(trimmed as any)) {
      alert("Column already exists");
      return;
    }
    setCustomReasons((prev) => [...prev, trimmed]);
    setNewColumnName("");
    setShowAddColumnModal(false);
  }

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

  async function handleRestore(dealId: string) {
    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACTIVE", restoredFromLost: true }),
      });
      if (res.ok) {
        setDeals((prev) => prev.filter((d) => d.id !== dealId));
        router.refresh();
      }
    } catch (e) {
      console.error("Failed to restore deal:", e);
    }
  }

  // Group deals by lostReason
  const dealsByReason = useMemo(() => {
    const grouped: Record<string, Deal[]> = {};
    for (const reason of allReasons) {
      grouped[reason] = [];
    }
    // Also add an "Other" category for deals without a recognized lostReason
    grouped["Other"] = [];

    for (const deal of deals) {
      const reason = deal.lostReason;
      if (reason && allReasons.includes(reason as any)) {
        grouped[reason].push(deal);
      } else {
        grouped["Other"].push(deal);
      }
    }
    return grouped;
  }, [deals, allReasons]);

  // 统计
  const { totalCount, totalAmount } = useMemo(() => {
    let sumAmount = 0;
    for (const d of deals) {
      sumAmount += toNumber((d as any).amount);
    }
    return {
      totalCount: deals.length,
      totalAmount: sumAmount,
    };
  }, [deals]);

  // Calculate stats per reason
  const getReasonStats = (reason: string) => {
    const reasonDeals = dealsByReason[reason] || [];
    const count = reasonDeals.length;
    const amount = reasonDeals.reduce((sum, d) => sum + toNumber(d.amount), 0);
    return { count, amount };
  };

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

          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search deals, contacts..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
          </div>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            {/* Deals Dropdown */}
            <div className="relative" ref={dealsMenuRef}>
              <button
                type="button"
                onClick={() => setDealsMenuOpen((v) => !v)}
                className="flex items-center gap-1 text-blue-600 font-semibold hover:text-blue-700 transition-colors"
              >
                Deals
                <ChevronDown className={`h-4 w-4 transition-transform ${dealsMenuOpen ? "rotate-180" : ""}`} />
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
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 bg-slate-50 font-medium"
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
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <span className="text-slate-500">Settings</span>
                    </button>

                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <span className="text-slate-500">Sign out</span>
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
            <h1 className="text-2xl font-bold text-slate-900">Lost Deals</h1>
            <Badge className="bg-red-100 text-red-700 border-red-200 px-3 py-1">
              {formatAUD(totalAmount)}
            </Badge>
            <Badge className="bg-red-100 text-red-700 border-red-200 px-3 py-1">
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
          </div>
        </div>
      </div>

      {/* Lost Deals Kanban Board */}
      <main className="flex-1 overflow-x-auto bg-slate-100/50">
        <div className="flex gap-4 p-6 min-w-max h-full">
          {allReasons.map((reason) => {
            const stats = getReasonStats(reason);
            const reasonDeals = dealsByReason[reason] || [];
            const isCustom = customReasons.includes(reason);

            return (
              <div
                key={reason}
                className="flex flex-col w-72 min-w-[288px] bg-slate-50 rounded-lg border border-slate-200"
              >
                {/* Column Header */}
                <div className="sticky top-0 z-10 px-3 py-3 bg-slate-100/90 backdrop-blur rounded-t-lg border-b border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm text-slate-700 truncate" title={reason}>
                      {reason}
                    </h3>
                    <Badge className={`text-xs ${isCustom ? "bg-purple-100 text-purple-700 border-purple-200" : "bg-red-100 text-red-700 border-red-200"}`}>
                      {stats.count}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatAUD(stats.amount)}
                  </div>
                </div>

                {/* Column Content */}
                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {reasonDeals.length === 0 ? (
                    <div className="rounded-md border border-dashed border-slate-300 bg-white/50 px-3 py-6 text-center">
                      <div className="text-slate-400 text-xs">No deals</div>
                    </div>
                  ) : (
                    reasonDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} onRestore={handleRestore} />
                    ))
                  )}
                </div>
              </div>
            );
          })}

          {/* Other column for deals without recognized lostReason */}
          {dealsByReason["Other"]?.length > 0 && (
            <div className="flex flex-col w-72 min-w-[288px] bg-slate-50 rounded-lg border border-slate-200">
              <div className="sticky top-0 z-10 px-3 py-3 bg-slate-100/90 backdrop-blur rounded-t-lg border-b border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-sm text-slate-700">
                    Other
                  </h3>
                  <Badge className="bg-slate-200 text-slate-600 border-slate-300 text-xs">
                    {dealsByReason["Other"].length}
                  </Badge>
                </div>
                <div className="text-xs text-slate-500">
                  {formatAUD(dealsByReason["Other"].reduce((sum, d) => sum + toNumber(d.amount), 0))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {dealsByReason["Other"].map((deal) => (
                  <DealCard key={deal.id} deal={deal} onRestore={handleRestore} />
                ))}
              </div>
            </div>
          )}

          {/* Add Column Button */}
          <div className="flex flex-col w-72 min-w-[288px]">
            <button
              onClick={() => setShowAddColumnModal(true)}
              className="flex items-center justify-center gap-2 w-full h-12 rounded-lg border-2 border-dashed border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
            >
              <Plus className="h-5 w-5" />
              <span className="font-medium">Add Column</span>
            </button>
          </div>
        </div>
      </main>

      {/* Add Column Modal */}
      {showAddColumnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="text-lg font-semibold text-slate-900">Add New Column</h3>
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
