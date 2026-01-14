// lib/mock-deal-data.ts
import { DealDetail, ActivityItem } from "./deal-detail-types";

// Mock activities for demo
const mockActivities: ActivityItem[] = [
  {
    id: "act-1",
    type: "automation",
    author: "System",
    content: "Deal automatically moved to Application stage based on document submission",
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 min ago
  },
  {
    id: "act-2",
    type: "note",
    author: "John Smith",
    authorAvatar: "JS",
    content: "Client confirmed they want to proceed with the equipment purchase. Waiting for additional income documentation.",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
  },
  {
    id: "act-3",
    type: "task",
    author: "Sarah Chen",
    authorAvatar: "SC",
    content: "Follow up with client regarding bank statements",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
    metadata: { completed: true },
  },
  {
    id: "act-4",
    type: "document",
    author: "John Smith",
    authorAvatar: "JS",
    content: "Uploaded: Driver License, Proof of Income",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
  },
  {
    id: "act-5",
    type: "stage_change",
    author: "System",
    content: "Stage changed from Enquiry to Opportunity",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), // 3 days ago
  },
];

// Generate mock deal data from real deal
export function generateMockDealDetail(deal: {
  id: string;
  title: string;
  stage: string;
  status: string;
  amount: number;
  notes?: string | null;
  settlementDate?: Date | null;
  customFields?: unknown;
  createdAt: Date;
  updatedAt: Date;
  contacts?: Array<{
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
  }>;
  referrers?: Array<{
    id: string;
    name: string;
    type: string;
    notes?: string | null;
  }>;
  labels?: Array<{
    label: {
      id: string;
      name: string;
    };
  }>;
  assetFinance?: {
    id: string;
    lender?: string | null;
    equipmentMakeModel?: string | null;
    equipmentValue?: number | null;
    buildYear?: number | null;
    financeAmount?: number | null;
    interestRate?: string | null;
    balloonAmount?: number | null;
    brokerMargin?: string | null;
    financeTermYears?: number | null;
  } | null;
}): DealDetail {
  return {
    id: deal.id,
    title: deal.title,
    stage: deal.stage,
    status: deal.status,
    amount: deal.amount,
    notes: deal.notes || undefined,
    settlementDate: deal.settlementDate?.toISOString(),
    customFields: (deal.customFields && typeof deal.customFields === 'object' && !Array.isArray(deal.customFields))
      ? deal.customFields as Record<string, string>
      : undefined,
    createdAt: deal.createdAt.toISOString(),
    updatedAt: deal.updatedAt.toISOString(),
    contacts: (deal.contacts || []).map((c) => ({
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
    })),
    referrers: (deal.referrers || []).map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      notes: r.notes || undefined,
    })),
    labels: (deal.labels || []).map((dl) => ({
      id: dl.label.id,
      name: dl.label.name,
    })),
    assetFinance: deal.assetFinance
      ? {
          id: deal.assetFinance.id,
          lender: deal.assetFinance.lender || undefined,
          equipmentMakeModel: deal.assetFinance.equipmentMakeModel || undefined,
          equipmentValue: deal.assetFinance.equipmentValue || undefined,
          buildYear: deal.assetFinance.buildYear || undefined,
          financeAmount: deal.assetFinance.financeAmount || undefined,
          interestRate: deal.assetFinance.interestRate || undefined,
          balloonAmount: deal.assetFinance.balloonAmount || undefined,
          brokerMargin: deal.assetFinance.brokerMargin || undefined,
          financeTermYears: deal.assetFinance.financeTermYears || undefined,
        }
      : undefined,
    activities: mockActivities,
  };
}
