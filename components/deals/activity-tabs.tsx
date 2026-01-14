"use client";

import React, { useState, useMemo } from "react";
import {
  Zap,
  MessageSquare,
  FileText,
  Activity,
  CheckCircle2,
  ArrowRight,
  Upload,
  GitBranch,
  Download,
  Pencil,
  Lock,
  Unlock,
  Trash2,
  Eye,
  MoreHorizontal,
  X,
} from "lucide-react";
import { ActivityItem } from "@/lib/deal-detail-types";

// Stage history record type
interface StageHistoryRecord {
  id: string;
  dealId: string;
  fromStage: string;
  toStage: string;
  source: "KANBAN" | "DETAIL";
  createdAt: string;
}

// Note record type
interface DealNoteRecord {
  id: string;
  dealId: string;
  content: string;
  stage: string;
  createdBy: string | null;
  createdAt: string;
}

// Document record type
interface DealDocumentRecord {
  id: string;
  dealId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string;
  isLocked: boolean;
  uploadedBy: string | null;
  createdAt: string;
}

const TABS = [
  { key: "all", label: "All" },
  { key: "notes", label: "Notes" },
  { key: "documents", label: "Documents" },
  { key: "activity", label: "Activity" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

interface ActivityTabsProps {
  activities: ActivityItem[];
  stageHistory?: StageHistoryRecord[];
  notes?: DealNoteRecord[];
  documents?: DealDocumentRecord[];
  onDocumentRename?: (documentId: string, newName: string) => void;
  onDocumentLock?: (documentId: string, lock: boolean) => void;
  onDocumentDelete?: (documentId: string) => void;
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

function getActivityIcon(type: ActivityItem["type"]) {
  switch (type) {
    case "automation":
      return <Zap className="h-4 w-4 text-amber-500" />;
    case "note":
      return <MessageSquare className="h-4 w-4 text-blue-500" />;
    case "task":
      return <ListTodo className="h-4 w-4 text-emerald-500" />;
    case "document":
      return <Upload className="h-4 w-4 text-purple-500" />;
    case "stage_change":
      return <ArrowRight className="h-4 w-4 text-slate-500" />;
    default:
      return <Activity className="h-4 w-4 text-slate-400" />;
  }
}

function getActivityTypeBadge(type: ActivityItem["type"]) {
  const styles: Record<ActivityItem["type"], string> = {
    automation: "bg-amber-100 text-amber-700",
    note: "bg-blue-100 text-blue-700",
    task: "bg-emerald-100 text-emerald-700",
    document: "bg-purple-100 text-purple-700",
    stage_change: "bg-slate-100 text-slate-700",
  };

  const labels: Record<ActivityItem["type"], string> = {
    automation: "Automation",
    note: "Note",
    task: "Task",
    document: "Document",
    stage_change: "Stage Change",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${styles[type]}`}
    >
      {labels[type]}
    </span>
  );
}

function ActivityCard({ activity }: { activity: ActivityItem }) {
  const isTask = activity.type === "task";
  const isCompleted = isTask && Boolean(activity.metadata?.completed);

  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      {/* Avatar/Icon column */}
      <div className="flex-shrink-0">
        {activity.authorAvatar ? (
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-sm font-semibold text-slate-600 border border-slate-200">
            {activity.authorAvatar}
          </div>
        ) : (
          <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
            {getActivityIcon(activity.type)}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-semibold text-slate-900">
            {activity.author}
          </span>
          {getActivityTypeBadge(activity.type)}
          <span className="text-xs text-slate-500">
            {formatRelativeTime(activity.timestamp)}
          </span>
        </div>

        {/* Content */}
        <div
          className={`text-sm text-slate-700 ${
            isCompleted ? "line-through text-slate-400" : ""
          }`}
        >
          {activity.content}
        </div>

        {/* Task completion indicator */}
        {isTask && isCompleted && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Completed</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Stage history card component
function StageHistoryCard({ record }: { record: StageHistoryRecord }) {
  const sourceLabel = record.source === "KANBAN" ? "Kanban" : "Detail Page";
  const sourceBadgeStyle =
    record.source === "KANBAN"
      ? "bg-indigo-100 text-indigo-700"
      : "bg-teal-100 text-teal-700";

  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      {/* Icon column */}
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-orange-50 to-orange-100 flex items-center justify-center border border-orange-200">
          <GitBranch className="h-4 w-4 text-orange-500" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-semibold text-slate-900">
            Stage Changed
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${sourceBadgeStyle}`}
          >
            {sourceLabel}
          </span>
          <span className="text-xs text-slate-500">
            {formatRelativeTime(record.createdAt)}
          </span>
        </div>

        {/* Stage transition */}
        <div className="flex items-center gap-2 text-sm">
          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium">
            {record.fromStage}
          </span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded font-medium">
            {record.toStage}
          </span>
        </div>
      </div>
    </div>
  );
}

// Note card component
function NoteCard({ note }: { note: DealNoteRecord }) {
  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center border border-blue-200">
          <MessageSquare className="h-4 w-4 text-blue-500" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-semibold text-slate-900">
            {note.createdBy || "System"}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
            Note
          </span>
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
            {note.stage}
          </span>
          <span className="text-xs text-slate-500">
            {formatRelativeTime(note.createdAt)}
          </span>
        </div>
        <p className="text-sm text-slate-700 whitespace-pre-wrap">{note.content}</p>
      </div>
    </div>
  );
}

// Format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

// Document card component
function DocumentCard({
  document,
  onRename,
  onLock,
  onDelete,
}: {
  document: DealDocumentRecord;
  onRename?: (documentId: string, newName: string) => void;
  onLock?: (documentId: string, lock: boolean) => void;
  onDelete?: (documentId: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(document.fileName);

  const handleRename = () => {
    if (newName.trim() && newName !== document.fileName) {
      onRename?.(document.id, newName.trim());
    }
    setRenaming(false);
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      onDelete?.(document.id);
    }
    setMenuOpen(false);
  };

  return (
    <div className="flex gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center border border-purple-200">
          <FileText className="h-4 w-4 text-purple-500" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          {renaming ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={handleRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRename();
                  if (e.key === "Escape") {
                    setNewName(document.fileName);
                    setRenaming(false);
                  }
                }}
                className="px-2 py-1 text-sm text-slate-900 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
              <button
                onClick={() => {
                  setNewName(document.fileName);
                  setRenaming(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <span className="text-sm font-semibold text-slate-900 truncate">
                {document.fileName}
              </span>
              {document.isLocked && (
                <Lock className="h-3.5 w-3.5 text-amber-500" />
              )}
            </>
          )}
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
            Document
          </span>
          <span className="text-xs text-slate-500">
            {formatRelativeTime(document.createdAt)}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span>{formatFileSize(document.fileSize)}</span>
          <span>{document.fileType}</span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {/* Preview */}
        <a
          href={document.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
          title="Preview"
        >
          <Eye className="h-4 w-4" />
        </a>
        {/* Download */}
        <a
          href={document.fileUrl}
          download={document.fileName}
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
          title="Download"
        >
          <Download className="h-4 w-4" />
        </a>
        {/* More menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg border border-slate-200 z-10 py-1">
              <button
                onClick={() => {
                  setRenaming(true);
                  setMenuOpen(false);
                }}
                disabled={document.isLocked}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Pencil className="h-4 w-4" />
                Rename
              </button>
              <button
                onClick={() => {
                  onLock?.(document.id, !document.isLocked);
                  setMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                {document.isLocked ? (
                  <>
                    <Unlock className="h-4 w-4" />
                    Unlock
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Lock
                  </>
                )}
              </button>
              <button
                onClick={handleDelete}
                disabled={document.isLocked}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Union type for combined feed items
type FeedItem =
  | { type: "activity"; data: ActivityItem; timestamp: string }
  | { type: "stageHistory"; data: StageHistoryRecord; timestamp: string }
  | { type: "note"; data: DealNoteRecord; timestamp: string }
  | { type: "document"; data: DealDocumentRecord; timestamp: string };

export default function ActivityTabs({
  activities,
  stageHistory = [],
  notes = [],
  documents = [],
  onDocumentRename,
  onDocumentLock,
  onDocumentDelete,
}: ActivityTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("all");

  // Combine and sort all items
  const combinedFeed = useMemo(() => {
    const items: FeedItem[] = [];

    // Add activities
    activities.forEach((activity) => {
      items.push({
        type: "activity",
        data: activity,
        timestamp: activity.timestamp,
      });
    });

    // Add stage history records
    stageHistory.forEach((record) => {
      items.push({
        type: "stageHistory",
        data: record,
        timestamp: record.createdAt,
      });
    });

    // Add notes
    notes.forEach((note) => {
      items.push({
        type: "note",
        data: note,
        timestamp: note.createdAt,
      });
    });

    // Add documents
    documents.forEach((doc) => {
      items.push({
        type: "document",
        data: doc,
        timestamp: doc.createdAt,
      });
    });

    // Sort by timestamp (newest first)
    items.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return items;
  }, [activities, stageHistory, notes, documents]);

  // Filter based on active tab
  const filteredFeed = useMemo(() => {
    return combinedFeed.filter((item) => {
      if (activeTab === "all") return true;

      if (item.type === "stageHistory") {
        return activeTab === "activity";
      }

      if (item.type === "note") {
        return activeTab === "notes";
      }

      if (item.type === "document") {
        return activeTab === "documents";
      }

      const activity = item.data as ActivityItem;
      if (activeTab === "notes") return activity.type === "note";
      if (activeTab === "documents") return activity.type === "document";
      if (activeTab === "activity")
        return (
          activity.type === "automation" || activity.type === "stage_change"
        );
      return true;
    });
  }, [combinedFeed, activeTab]);

  return (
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

      {/* Activity feed */}
      <div className="p-4">
        {filteredFeed.length > 0 ? (
          <div className="space-y-3">
            {filteredFeed.map((item) => {
              if (item.type === "stageHistory") {
                return (
                  <StageHistoryCard
                    key={`stage-${item.data.id}`}
                    record={item.data as StageHistoryRecord}
                  />
                );
              }
              if (item.type === "note") {
                return (
                  <NoteCard
                    key={`note-${item.data.id}`}
                    note={item.data as DealNoteRecord}
                  />
                );
              }
              if (item.type === "document") {
                return (
                  <DocumentCard
                    key={`doc-${item.data.id}`}
                    document={item.data as DealDocumentRecord}
                    onRename={onDocumentRename}
                    onLock={onDocumentLock}
                    onDelete={onDocumentDelete}
                  />
                );
              }
              return (
                <ActivityCard
                  key={`activity-${item.data.id}`}
                  activity={item.data as ActivityItem}
                />
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <Activity className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No activity to display</p>
          </div>
        )}
      </div>
    </div>
  );
}
