// lib/types.ts

export type Stage =
  | "ENQUIRY"
  | "OPPORTUNITY"
  | "APPLICATION"
  | "ASSESSMENT"
  | "APPROVAL"
  | "LOAN_DOCUMENT"
  | "SETTLEMENT_QUEUE"
  | "SETTLED"
  | "2025 Settlement"
  | "2024 Settlement"
  | "2023 Settlement"
  | "2022 Settlement"
  | "2021 Settlement"
  | "2020 Settlement"
  | "2019 Settlement";

export const STAGES: Stage[] = [
  "ENQUIRY",
  "OPPORTUNITY",
  "APPLICATION",
  "ASSESSMENT",
  "APPROVAL",
  "LOAN_DOCUMENT",
  "SETTLEMENT_QUEUE",
  "SETTLED",
  "2025 Settlement",
  "2024 Settlement",
  "2023 Settlement",
  "2022 Settlement",
  "2021 Settlement",
  "2020 Settlement",
  "2019 Settlement",
];

// 当前 Deals 页面显示的 stages（不含往年 settlement）
export const CURRENT_STAGES: Stage[] = [
  "ENQUIRY",
  "OPPORTUNITY",
  "APPLICATION",
  "ASSESSMENT",
  "APPROVAL",
  "LOAN_DOCUMENT",
  "SETTLEMENT_QUEUE",
  "SETTLED",
];

// 往年 settlement stages（用于 History 页面）
export const HISTORY_STAGES: Stage[] = [
  "2024 Settlement",
  "2023 Settlement",
  "2022 Settlement",
  "2021 Settlement",
  "2020 Settlement",
  "2019 Settlement",
];

// 用于 column header 显示（你要的 “1. APPLICATION” 这种展示效果在这里做映射）
export const STAGE_LABEL: Record<Stage, string> = {
  ENQUIRY: "ENQUIRY",
  OPPORTUNITY: "OPPORTUNITY",
  APPLICATION: "1. APPLICATION",
  ASSESSMENT: "2. ASSESSMENT",
  APPROVAL: "3. APPROVAL",
  LOAN_DOCUMENT: "4. LOAN DOCUMENT",
  SETTLEMENT_QUEUE: "5. SETTLEMENT QUEUE",
  SETTLED: "6. SETTLED",
  "2025 Settlement": "2025 Settlement",
  "2024 Settlement": "2024 Settlement",
  "2023 Settlement": "2023 Settlement",
  "2022 Settlement": "2022 Settlement",
  "2021 Settlement": "2021 Settlement",
  "2020 Settlement": "2020 Settlement",
  "2019 Settlement": "2019 Settlement",
};

export interface Broker {
  id: string;
  name: string;
  color: string; // Hex code
  avatarUrl?: string;
}

export interface Deal {
  id: string;
  title: string;
  stage: Stage;
  amount?: number;
  brokerId?: string | null;
  ownerId?: string | null;
  ownerUsername?: string | null;
  createdAt: string;
  clientName?: string;
  lostReason?: string | null;
  restoredFromLost?: boolean;
}

// Owner border colors mapping
export const OWNER_BORDER_COLORS: Record<string, string> = {
  admin: "#e2e8f0", // gray/white (default)
  jo: "#86efac",    // light green
  amy: "#93c5fd",   // light blue
};

export interface BoardData {
  deals: Deal[];
  brokers: Broker[];
}
