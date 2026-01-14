"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { DealDetail, PipelineStage } from "@/lib/deal-detail-types";
import Navbar from "@/components/layout/navbar";
import StagePipeline from "@/components/deals/stage-pipeline";
import DealSummaryPanel from "@/components/deals/deal-summary-panel";
import ActionsBar from "@/components/deals/actions-bar";
import ActivityTabs from "@/components/deals/activity-tabs";
import { AddContactButton } from "@/components/deals/add-contact-modal";
import AddNoteModal from "@/components/deals/add-note-modal";
import UploadFilesModal from "@/components/deals/upload-files-modal";

// Stage history record type
interface StageHistoryRecord {
  id: string;
  dealId: string;
  fromStage: string;
  toStage: string;
  source: "KANBAN" | "DETAIL";
  createdAt: string;
}

// Note type
interface DealNoteRecord {
  id: string;
  dealId: string;
  content: string;
  stage: string;
  createdBy: string | null;
  createdAt: string;
}

// Document type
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

interface DealDetailClientProps {
  deal: DealDetail;
}

export default function DealDetailClient({
  deal: initialDeal,
}: DealDetailClientProps) {
  const router = useRouter();
  const [deal, setDeal] = useState(initialDeal);
  const [updating, setUpdating] = useState(false);
  const [stageHistory, setStageHistory] = useState<StageHistoryRecord[]>([]);
  const [notes, setNotes] = useState<DealNoteRecord[]>([]);
  const [documents, setDocuments] = useState<DealDocumentRecord[]>([]);

  // Modal states
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Sync local state with prop changes (e.g., after router.refresh())
  // Use JSON stringify to detect deep changes in the deal object
  useEffect(() => {
    setDeal(initialDeal);
  }, [JSON.stringify(initialDeal)]);

  // Fetch updated deal data (used after adding contacts)
  const refetchDeal = useCallback(async () => {
    try {
      const res = await fetch(`/api/deals/${deal.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.deal) {
          // Transform the API response to match DealDetail format
          setDeal((prev) => ({
            ...prev,
            contacts: data.deal.contacts?.map((c: {
              id: string;
              entityType: string;
              firstName?: string | null;
              lastName?: string | null;
              entityName?: string | null;
              email?: string | null;
              phone?: string | null;
              phonePrefix?: string | null;
              phoneArea?: string | null;
              type: string;
            }) => ({
              id: c.id,
              entityType: (c.entityType === "COMPANY" ? "COMPANY" : "PERSON") as "PERSON" | "COMPANY",
              firstName: c.firstName || undefined,
              lastName: c.lastName || undefined,
              entityName: c.entityName || undefined,
              email: c.email || undefined,
              phone: c.phone || undefined,
              phonePrefix: c.phonePrefix || undefined,
              phoneArea: c.phoneArea || undefined,
              type: c.type,
            })) || [],
          }));
        }
      }
    } catch (error) {
      console.error("Failed to refetch deal:", error);
    }
  }, [deal.id]);

  // Fetch stage history
  const fetchStageHistory = useCallback(async () => {
    try {
      const res = await fetch(`/api/deals/${deal.id}/stage-history`);
      if (res.ok) {
        const data = await res.json();
        setStageHistory(data.history || []);
      }
    } catch (error) {
      console.error("Failed to fetch stage history:", error);
    }
  }, [deal.id]);

  // Fetch notes
  const fetchNotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/deals/${deal.id}/notes`);
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } catch (error) {
      console.error("Failed to fetch notes:", error);
    }
  }, [deal.id]);

  // Fetch documents
  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch(`/api/deals/${deal.id}/documents`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (error) {
      console.error("Failed to fetch documents:", error);
    }
  }, [deal.id]);

  // Load data on mount
  useEffect(() => {
    fetchStageHistory();
    fetchNotes();
    fetchDocuments();
  }, [fetchStageHistory, fetchNotes, fetchDocuments]);

  async function handleStageChange(newStage: PipelineStage) {
    if (newStage === deal.stage || updating) return;

    setUpdating(true);

    // Optimistic update
    setDeal((prev) => ({ ...prev, stage: newStage }));

    try {
      // Use unified stage API
      const res = await fetch(`/api/deals/${deal.id}/stage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toStage: newStage, source: "DETAIL" }),
      });

      if (!res.ok) {
        // Revert on error
        setDeal((prev) => ({ ...prev, stage: initialDeal.stage }));
        console.error("Failed to update stage");
      } else {
        // Refresh stage history to show the new record
        await fetchStageHistory();
        router.refresh();
      }
    } catch (error) {
      // Revert on error
      setDeal((prev) => ({ ...prev, stage: initialDeal.stage }));
      console.error("Failed to update stage:", error);
    } finally {
      setUpdating(false);
    }
  }

  // Action handlers
  const handleAddNote = () => {
    setShowNoteModal(true);
  };

  const handleUploadFiles = () => {
    setShowUploadModal(true);
  };

  const handleCreateDocuments = () => {
    console.log("Create documents - to be implemented");
  };

  const handleRequestDocuments = () => {
    console.log("Request documents - to be implemented");
  };

  // Handle note added
  const handleNoteAdded = () => {
    fetchNotes();
    router.refresh();
  };

  // Handle documents uploaded
  const handleDocumentsUploaded = () => {
    fetchDocuments();
    router.refresh();
  };

  // Handle document actions
  const handleDocumentRename = async (documentId: string, newName: string) => {
    try {
      const res = await fetch(`/api/deals/${deal.id}/documents`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, fileName: newName }),
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (error) {
      console.error("Failed to rename document:", error);
    }
  };

  const handleDocumentLock = async (documentId: string, lock: boolean) => {
    try {
      const res = await fetch(`/api/deals/${deal.id}/documents`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, isLocked: lock }),
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (error) {
      console.error("Failed to update document lock:", error);
    }
  };

  const handleDocumentDelete = async (documentId: string) => {
    try {
      const res = await fetch(`/api/deals/${deal.id}/documents?documentId=${documentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (error) {
      console.error("Failed to delete document:", error);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <Navbar />

      {/* Stage Pipeline - Fixed at top */}
      <StagePipeline
        currentStage={deal.stage}
        onStageChange={handleStageChange}
        disabled={updating}
      />

      {/* Main Content */}
      <main className="flex-1 py-6">
        <div className="max-w-4xl mx-auto px-6 space-y-6">
          {/* Page Actions */}
          <div className="flex items-center justify-end gap-3">
            <AddContactButton
              dealId={deal.id}
              onContactAdded={refetchDeal}
            />
            <Link
              href={`/deals/${deal.id}/edit`}
              className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 transition-colors"
            >
              <Pencil className="h-4 w-4" />
              Edit Deal
            </Link>
          </div>

          {/* Deal Summary Panel */}
          <DealSummaryPanel deal={deal} />

          {/* Actions Bar */}
          <ActionsBar
            onAddNote={handleAddNote}
            onUploadFiles={handleUploadFiles}
            onCreateDocuments={handleCreateDocuments}
            onRequestDocuments={handleRequestDocuments}
          />

          {/* Activity Tabs */}
          <ActivityTabs
            activities={deal.activities}
            stageHistory={stageHistory}
            notes={notes}
            documents={documents}
            onDocumentRename={handleDocumentRename}
            onDocumentLock={handleDocumentLock}
            onDocumentDelete={handleDocumentDelete}
          />
        </div>
      </main>

      {/* Modals */}
      {showNoteModal && (
        <AddNoteModal
          dealId={deal.id}
          currentStage={deal.stage}
          onClose={() => setShowNoteModal(false)}
          onSuccess={handleNoteAdded}
        />
      )}

      {showUploadModal && (
        <UploadFilesModal
          dealId={deal.id}
          onClose={() => setShowUploadModal(false)}
          onSuccess={handleDocumentsUploaded}
        />
      )}
    </div>
  );
}
