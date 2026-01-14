"use client";

import React, { useState, useCallback } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  User,
  DollarSign,
  Building,
  Package,
  Percent,
  UserCircle,
  Tag,
  Calendar,
  Mail,
  Phone,
  Building2,
  Copy,
  Check,
} from "lucide-react";
import { DealDetail, DealContact, getContactDisplayName, formatContactPhone } from "@/lib/deal-detail-types";

interface DealSummaryPanelProps {
  deal: DealDetail;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (dateString?: string) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("en-AU", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

interface SummaryFieldProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}

function SummaryField({ icon, label, value }: SummaryFieldProps) {
  return (
    <div className="flex items-start gap-3 py-3 px-4 rounded-lg hover:bg-slate-50 transition-colors">
      <div className="flex-shrink-0 mt-0.5 text-slate-400">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
          {label}
        </div>
        <div className="text-sm text-slate-900 font-medium">
          {value || <span className="text-slate-400">-</span>}
        </div>
      </div>
    </div>
  );
}

// Copyable field component with feedback
function CopyableField({
  icon,
  value,
  displayValue,
}: {
  icon: React.ReactNode;
  value: string;
  displayValue?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [value]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="group flex items-center gap-1.5 text-xs text-slate-600 hover:text-blue-600 transition-colors cursor-pointer rounded px-1 -mx-1 py-0.5 hover:bg-blue-50"
      title={`Click to copy: ${value}`}
    >
      {icon}
      <span className="truncate">{displayValue || value}</span>
      <span className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        {copied ? (
          <Check className="h-3 w-3 text-green-500" />
        ) : (
          <Copy className="h-3 w-3 text-slate-400" />
        )}
      </span>
      {copied && (
        <span className="text-xs text-green-600 font-medium ml-1">Copied!</span>
      )}
    </button>
  );
}

// Generate initials for avatar
function getInitials(contact: DealContact): string {
  if (contact.entityType === "COMPANY") {
    const name = contact.entityName || "C";
    return name.substring(0, 2).toUpperCase();
  }
  const first = contact.firstName?.charAt(0) || "";
  const last = contact.lastName?.charAt(0) || "";
  return (first + last).toUpperCase() || "?";
}

// Client entry component for displaying individual contacts
function ClientEntry({ contact, dealId }: { contact: DealContact; dealId: string }) {
  const displayName = getContactDisplayName(contact);
  const formattedPhone = formatContactPhone(contact);
  const isCompany = contact.entityType === "COMPANY";
  const initials = getInitials(contact);

  return (
    <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-all border border-slate-100 bg-white shadow-sm hover:shadow-md hover:border-slate-200">
      {/* Avatar with initials */}
      <div className="flex-shrink-0">
        <div
          className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold ${
            isCompany
              ? "bg-purple-100 text-purple-700 border border-purple-200"
              : "bg-blue-100 text-blue-700 border border-blue-200"
          }`}
        >
          {initials}
        </div>
      </div>

      {/* Contact info */}
      <div className="flex-1 min-w-0">
        {/* Name row */}
        <div className="flex items-center gap-2">
          <Link
            href={`/contacts/${contact.id}?fromDealId=${dealId}`}
            className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors truncate"
          >
            {displayName}
          </Link>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${
              isCompany
                ? "bg-purple-50 text-purple-700 border border-purple-100"
                : "bg-blue-50 text-blue-700 border border-blue-100"
            }`}
          >
            {isCompany ? (
              <Building2 className="h-3 w-3 mr-1" />
            ) : (
              <User className="h-3 w-3 mr-1" />
            )}
            {contact.type}
          </span>
        </div>

        {/* Contact details - clickable to copy */}
        <div className="flex flex-col gap-1 mt-2">
          {contact.email && (
            <CopyableField
              icon={<Mail className="h-3.5 w-3.5 flex-shrink-0" />}
              value={contact.email}
            />
          )}
          {formattedPhone && (
            <CopyableField
              icon={<Phone className="h-3.5 w-3.5 flex-shrink-0" />}
              value={contact.phone || ""}
              displayValue={formattedPhone}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function DealSummaryPanel({ deal }: DealSummaryPanelProps) {
  const [expanded, setExpanded] = useState(false);

  // Get all client contacts
  const clientContacts = deal.contacts?.filter((c) => c.type === "Client") || [];
  const allContacts = deal.contacts || [];

  // Get lender from asset finance
  const lender = deal.assetFinance?.lender;
  const productType = deal.assetFinance?.equipmentMakeModel;
  const interestRate = deal.assetFinance?.interestRate;

  // Get owner (mock for now - you can add brokerId later)
  const owner = "John Smith"; // Mock

  // Render clients section
  const clientsValue = allContacts.length > 0 ? (
    <div className="space-y-2">
      {allContacts.map((contact) => (
        <ClientEntry key={contact.id} contact={contact} dealId={deal.id} />
      ))}
    </div>
  ) : (
    <span className="text-slate-400 italic">No clients attached</span>
  );

  // Core fields always visible
  const coreFields = (
    <>
      <div className="col-span-2">
        <SummaryField
          icon={<User className="h-4 w-4" />}
          label={`Clients (${allContacts.length})`}
          value={clientsValue}
        />
      </div>
      <SummaryField
        icon={<DollarSign className="h-4 w-4" />}
        label="Deal Value"
        value={deal.amount > 0 ? formatCurrency(deal.amount) : null}
      />
      <SummaryField
        icon={<Building className="h-4 w-4" />}
        label="Lender"
        value={lender}
      />
      <SummaryField
        icon={<Package className="h-4 w-4" />}
        label="Product Type"
        value={productType}
      />
    </>
  );

  // Extended fields shown when expanded
  const extendedFields = (
    <>
      <SummaryField
        icon={<Percent className="h-4 w-4" />}
        label="Interest Rate"
        value={interestRate}
      />
      <SummaryField
        icon={<UserCircle className="h-4 w-4" />}
        label="Owner"
        value={owner}
      />
      <SummaryField
        icon={<Tag className="h-4 w-4" />}
        label="Labels"
        value={
          deal.labels && deal.labels.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {deal.labels.map((label) => (
                <span
                  key={label.id}
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700"
                >
                  {label.name}
                </span>
              ))}
            </div>
          ) : null
        }
      />
      <SummaryField
        icon={<Calendar className="h-4 w-4" />}
        label="Est. Settlement Date"
        value={formatDate(deal.settlementDate)}
      />
    </>
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
        <h2 className="text-lg font-semibold text-slate-900">{deal.title}</h2>
        <p className="text-sm text-slate-500 mt-0.5">Deal Summary</p>
      </div>

      {/* Fields grid */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {coreFields}
          {expanded && extendedFields}
        </div>
      </div>

      {/* Toggle button */}
      <div className="px-4 pb-4">
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-4 w-4" />
              Show less
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" />
              Show more
            </>
          )}
        </button>
      </div>
    </div>
  );
}
