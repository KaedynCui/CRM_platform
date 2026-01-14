import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import DealForm, { DealFormInitialValues } from "@/components/deals/deal-form";
import { Stage } from "@/lib/types";

interface EditDealPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditDealPage({ params }: EditDealPageProps) {
  const { id } = await params;

  // Fetch deal with all related data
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

  // Transform to form initial values
  const initialValues: DealFormInitialValues = {
    title: deal.title,
    amount: deal.amount,
    stage: deal.stage as Stage,
    settlementDate: deal.settlementDate
      ? deal.settlementDate.toISOString().split("T")[0]
      : "",
    notes: deal.notes ?? "",
    contacts: deal.contacts.map((c) => ({
      id: c.id,
      entityType: (c.entityType === "COMPANY" ? "COMPANY" : "PERSON") as "PERSON" | "COMPANY",
      firstName: c.firstName ?? "",
      lastName: c.lastName ?? "",
      entityName: c.entityName ?? "",
      email: c.email ?? "",
      phone: c.phone ?? "",
      phonePrefix: c.phonePrefix ?? "61",
      phoneArea: c.phoneArea ?? "",
      type: c.type as "Client" | "Guarantor" | "Partner",
    })),
    referrers: deal.referrers.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type as "Referrer" | "Partner",
      notes: r.notes ?? "",
    })),
    labels: deal.labels.map((dl) => dl.label.name),
    assetFinance: deal.assetFinance
      ? {
          lender: deal.assetFinance.lender ?? "",
          equipmentMakeModel: deal.assetFinance.equipmentMakeModel ?? "",
          equipmentValue: deal.assetFinance.equipmentValue?.toString() ?? "",
          buildYear: deal.assetFinance.buildYear?.toString() ?? "",
          financeAmount: deal.assetFinance.financeAmount?.toString() ?? "",
          interestRate: deal.assetFinance.interestRate ?? "",
          balloonAmount: deal.assetFinance.balloonAmount?.toString() ?? "",
          brokerMargin: deal.assetFinance.brokerMargin ?? "",
          financeTermYears: deal.assetFinance.financeTermYears?.toString() ?? "",
        }
      : undefined,
    customFields:
      deal.customFields && typeof deal.customFields === "object"
        ? Object.entries(deal.customFields as Record<string, string>).map(
            ([key, value]) => ({ key, value })
          )
        : [],
  };

  return <DealForm mode="edit" dealId={id} initialValues={initialValues} />;
}
