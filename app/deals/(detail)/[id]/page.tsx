export const runtime = "nodejs";

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { generateMockDealDetail } from "@/lib/mock-deal-data";
import DealDetailClient from "./deal-detail-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function DealDetailPage({ params }: PageProps) {
  const { id } = await params;

  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      contacts: true,
      referrers: true,
      labels: {
        include: {
          label: true,
        },
      },
      assetFinance: true,
    },
  });

  if (!deal) {
    notFound();
  }

  // Generate deal detail with mock activities
  const dealDetail = generateMockDealDetail(deal);

  return <DealDetailClient deal={dealDetail} />;
}
