"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquarePlus,
  MessageSquare,
  Briefcase,
  X,
  Activity,
  CheckCircle,
} from "lucide-react";

interface ContactNote {
  id: string;
  content: string;
  createdBy: string | null;
  createdAt: string;
}

interface ContactDeal {
  id: string;
  title: string;
  stage: string;
  amount: number;
  createdAt: string;
}

interface CompletedDeal {
  id: string;
  title: string;
  stage: string;
  amount: number;
  settlementDate: string | null;
  settledAt: string;
  createdAt: string;
}

interface ContactActivitySectionProps {
  contactId: string;
}

function formatRelativeTime(timestamp: string): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-AU", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

const formatAUD = (amount: number) =>
  new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(amount);

const STAGE_LABEL: Record<string, string> = {
  ENQUIRY: "Enquiry",
  OPPORTUNITY: "Opportunity",
  APPLICATION: "Application",
  ASSESSMENT: "Assessment",
  APPROVAL: "Approval",
  LOAN_DOCUMENT: "Loan Document",
  SETTLEMENT_QUEUE: "Settlement Queue",
  SETTLED: "Settled",
};

function NoteCard({ note }: { note: ContactNote }) {
  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center border border-blue-200">
          <MessageSquare className="h-4 w-4 text-blue-500" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-semibold text-slate-900">
            {note.createdBy || "You"}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
            Note
          </span>
          <span className="text-xs text-slate-500">
            {formatRelativeTime(note.createdAt)}
          </span>
        </div>
        <div className="text-sm text-slate-700 whitespace-pre-wrap">
          {note.content}
        </div>
      </div>
    </div>
  );
}

function DealCard({
  deal,
  onClick,
}: {
  deal: ContactDeal;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all text-left"
    >
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200">
          <Briefcase className="h-4 w-4 text-emerald-500" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-semibold text-slate-900 truncate">
            {deal.title}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium">
            {STAGE_LABEL[deal.stage] || deal.stage}
          </span>
          {deal.amount > 0 && <span>{formatAUD(deal.amount)}</span>}
        </div>
      </div>
    </button>
  );
}

function CompletedDealCard({
  deal,
  onClick,
}: {
  deal: CompletedDeal;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-green-300 hover:shadow-sm transition-all text-left"
    >
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center border border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-semibold text-slate-900 truncate">
            {deal.title}
          </span>
          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
            Settled
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {deal.amount > 0 && <span>{formatAUD(deal.amount)}</span>}
          <span>Settled {formatRelativeTime(deal.settledAt)}</span>
        </div>
      </div>
    </button>
  );
}

export default function ContactActivitySection({
  contactId,
}: ContactActivitySectionProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"notes" | "deals" | "completed">("notes");
  const [notes, setNotes] = useState<ContactNote[]>([]);
  const [deals, setDeals] = useState<ContactDeal[]>([]);
  const [dealsCount, setDealsCount] = useState(0);
  const [completedDeals, setCompletedDeals] = useState<CompletedDeal[]>([]);
  const [completedDealsCount, setCompletedDealsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Add note states
  const [showAddNote, setShowAddNote] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchNotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/contacts/${contactId}/notes`);
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } catch (error) {
      console.error("Failed to fetch notes:", error);
    }
  }, [contactId]);

  const fetchDeals = useCallback(async () => {
    try {
      const res = await fetch(`/api/contacts/${contactId}/deals`);
      if (res.ok) {
        const data = await res.json();
        setDeals(data.deals || []);
        setDealsCount(data.count || 0);
      }
    } catch (error) {
      console.error("Failed to fetch deals:", error);
    }
  }, [contactId]);

  const fetchCompletedDeals = useCallback(async () => {
    try {
      const res = await fetch(`/api/contacts/${contactId}/completed-deals`);
      if (res.ok) {
        const data = await res.json();
        setCompletedDeals(data.deals || []);
        setCompletedDealsCount(data.count || 0);
      }
    } catch (error) {
      console.error("Failed to fetch completed deals:", error);
    }
  }, [contactId]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchNotes(), fetchDeals(), fetchCompletedDeals()]);
      setLoading(false);
    };
    loadData();
  }, [fetchNotes, fetchDeals, fetchCompletedDeals]);

  const handleSaveNote = async () => {
    if (!noteContent.trim() || saving) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/contacts/${contactId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteContent.trim() }),
      });

      if (res.ok) {
        setNoteContent("");
        setShowAddNote(false);
        await fetchNotes(); // Refresh notes list
      } else {
        console.error("Failed to save note");
      }
    } catch (error) {
      console.error("Failed to save note:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelNote = () => {
    setNoteContent("");
    setShowAddNote(false);
  };

  const handleDealClick = (dealId: string) => {
    router.push(`/deals/${dealId}`);
  };

  const TABS = [
    { key: "notes" as const, label: "Notes" },
    { key: "deals" as const, label: `Current deals (${dealsCount})` },
    { key: "completed" as const, label: `Completed deals (${completedDealsCount})` },
  ];

  return (
    <div className="space-y-4">
      {/* Add Note Button */}
      <div className="flex items-center">
        <button
          onClick={() => setShowAddNote(true)}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 transition-all shadow-sm"
        >
          <MessageSquarePlus className="h-4 w-4 text-blue-500" />
          <span>Add note</span>
        </button>
      </div>

      {/* Add Note Form */}
      {showAddNote && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Add Note</h3>
            <button
              onClick={handleCancelNote}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Write your note here..."
            className="w-full h-24 px-3 py-2 text-sm text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            autoFocus
          />
          <div className="flex items-center justify-end gap-2 mt-3">
            <button
              onClick={handleCancelNote}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveNote}
              disabled={!noteContent.trim() || saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      )}

      {/* Tabs Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tabs header */}
        <div className="border-b border-slate-200">
          <div className="flex">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`
                  px-6 py-3.5 text-sm font-medium transition-colors relative
                  ${
                    activeTab === tab.key
                      ? "text-blue-600"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }
                `}
              >
                {tab.label}
                {activeTab === tab.key && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="p-4">
          {loading ? (
            <div className="py-12 text-center">
              <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-3" />
              <p className="text-sm text-slate-500">Loading...</p>
            </div>
          ) : activeTab === "notes" ? (
            notes.length > 0 ? (
              <div className="space-y-3">
                {notes.map((note) => (
                  <NoteCard key={note.id} note={note} />
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <MessageSquare className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">No notes yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Click &quot;Add note&quot; to create one
                </p>
              </div>
            )
          ) : activeTab === "deals" ? (
            deals.length > 0 ? (
              <div className="space-y-3">
                {deals.map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onClick={() => handleDealClick(deal.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <Activity className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">No active deals</p>
              </div>
            )
          ) : completedDeals.length > 0 ? (
            <div className="space-y-3">
              {completedDeals.map((deal) => (
                <CompletedDealCard
                  key={deal.id}
                  deal={deal}
                  onClick={() => handleDealClick(deal.id)}
                />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <CheckCircle className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">No completed deals</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
