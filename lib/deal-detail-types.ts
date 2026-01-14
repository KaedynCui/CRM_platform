// lib/deal-detail-types.ts

export type EntityType = "PERSON" | "COMPANY";

export interface DealContact {
  id: string;
  entityType: EntityType;
  firstName?: string;
  lastName?: string;
  entityName?: string;
  email?: string;
  phone?: string;
  phonePrefix?: string;
  phoneArea?: string;
  type: string;
}

// Helper to get display name for a contact
export function getContactDisplayName(contact: DealContact): string {
  if (contact.entityType === "COMPANY") {
    return contact.entityName || "Unnamed Company";
  }
  const parts = [contact.firstName, contact.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : "Unnamed Contact";
}

// Helper to format phone number
export function formatContactPhone(contact: DealContact): string | null {
  if (!contact.phone) return null;
  const prefix = contact.phonePrefix || "61";
  if (contact.entityType === "COMPANY" && contact.phoneArea) {
    return `+${prefix} ${contact.phoneArea} ${contact.phone}`;
  }
  return `+${prefix} ${contact.phone}`;
}

export interface DealReferrer {
  id: string;
  name: string;
  type: string;
  notes?: string;
}

export interface DealLabel {
  id: string;
  name: string;
  color?: string;
}

export interface DealAssetFinance {
  id: string;
  lender?: string;
  equipmentMakeModel?: string;
  equipmentValue?: number;
  buildYear?: number;
  financeAmount?: number;
  interestRate?: string;
  balloonAmount?: number;
  brokerMargin?: string;
  financeTermYears?: number;
}

export interface ActivityItem {
  id: string;
  type: "note" | "task" | "automation" | "stage_change" | "document";
  author: string;
  authorAvatar?: string;
  content: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface DealDetail {
  id: string;
  title: string;
  stage: string;
  status: string;
  amount: number;
  notes?: string;
  settlementDate?: string;
  customFields?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  contacts: DealContact[];
  referrers: DealReferrer[];
  labels: DealLabel[];
  assetFinance?: DealAssetFinance;
  activities: ActivityItem[];
}

// Pipeline stages for the detail page
export const PIPELINE_STAGES = [
  { key: "ENQUIRY", label: "Enquiry" },
  { key: "OPPORTUNITY", label: "Opportunity" },
  { key: "APPLICATION", label: "Application" },
  { key: "ASSESSMENT", label: "Assessment" },
  { key: "APPROVAL", label: "Approval" },
  { key: "LOAN_DOCUMENT", label: "Loan Document" },
  { key: "SETTLEMENT_QUEUE", label: "Settlement Queue" },
  { key: "SETTLED", label: "Settled" },
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number]["key"];
