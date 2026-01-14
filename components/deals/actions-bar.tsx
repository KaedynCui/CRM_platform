"use client";

import React from "react";
import { MessageSquarePlus, Upload, FileText, FileQuestion } from "lucide-react";

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}

function ActionButton({ icon, label, onClick }: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 transition-all shadow-sm"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

interface ActionsBarProps {
  onAddNote?: () => void;
  onUploadFiles?: () => void;
  onCreateDocuments?: () => void;
  onRequestDocuments?: () => void;
}

export default function ActionsBar({
  onAddNote,
  onUploadFiles,
  onCreateDocuments,
  onRequestDocuments,
}: ActionsBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 py-4">
      <ActionButton
        icon={<MessageSquarePlus className="h-4 w-4 text-blue-500" />}
        label="Add note"
        onClick={onAddNote}
      />
      <ActionButton
        icon={<Upload className="h-4 w-4 text-purple-500" />}
        label="Upload files"
        onClick={onUploadFiles}
      />
      <ActionButton
        icon={<FileText className="h-4 w-4 text-orange-500" />}
        label="Create documents"
        onClick={onCreateDocuments}
      />
      <ActionButton
        icon={<FileQuestion className="h-4 w-4 text-pink-500" />}
        label="Request documents"
        onClick={onRequestDocuments}
      />
    </div>
  );
}
