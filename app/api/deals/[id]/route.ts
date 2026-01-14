export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { STAGES, Stage } from "@/lib/types";

interface ContactInput {
  id?: string;
  entityType?: "PERSON" | "COMPANY";
  firstName?: string;
  lastName?: string;
  entityName?: string;
  email?: string;
  phone?: string;
  phonePrefix?: string;
  phoneArea?: string;
  type?: string;
}

interface ReferrerInput {
  id?: string;
  name: string;
  type?: string;
  notes?: string;
}

interface AssetFinanceInput {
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

interface CustomFieldInput {
  key: string;
  value: string;
}

interface FullUpdatePayload {
  deal: {
    title: string;
    stage?: string;
    amount?: number;
    notes?: string;
    settlementDate?: string;
  };
  contacts?: ContactInput[];
  referrers?: ReferrerInput[];
  labels?: string[];
  assetFinance?: AssetFinanceInput | null;
  customFields?: CustomFieldInput[] | Record<string, string>;
}

interface SimpleUpdatePayload {
  stage?: Stage;
  createdAt?: string;
  position?: number;
  status?: string;
  lostReason?: string;
  restoredFromLost?: boolean;
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = await req.json();

    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    // Check if this is a full update (has deal object) or simple update
    const isFullUpdate = body.deal !== undefined;

    if (isFullUpdate) {
      return handleFullUpdate(id, body as FullUpdatePayload);
    } else {
      return handleSimpleUpdate(id, body as SimpleUpdatePayload);
    }
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}

async function handleSimpleUpdate(id: string, body: SimpleUpdatePayload) {
  const stage = body.stage as Stage | undefined;
  const createdAt = body.createdAt;
  const position = body.position;
  const status = body.status;
  const lostReason = body.lostReason;
  const restoredFromLost = body.restoredFromLost;

  // Validate stage only if provided
  if (stage && !STAGES.includes(stage)) {
    return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
  }

  // Validate status only if provided
  const validStatuses = ["ACTIVE", "LOST", "HISTORY"];
  if (status && !validStatuses.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  // Build update data dynamically
  const updateData: Record<string, unknown> = {};
  if (stage) updateData.stage = stage;
  if (createdAt) updateData.createdAt = new Date(createdAt);
  if (typeof position === "number") updateData.position = position;
  if (status) updateData.status = status;
  if (lostReason) updateData.lostReason = lostReason;
  if (typeof restoredFromLost === "boolean") updateData.restoredFromLost = restoredFromLost;

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const updated = await prisma.deal.update({
    where: { id },
    data: updateData,
  });

  revalidatePath("/admin/deals");
  revalidatePath("/admin/lost");
  revalidatePath("/admin/history");

  return NextResponse.json(updated);
}

async function handleFullUpdate(id: string, payload: FullUpdatePayload) {
  const { deal: dealInput, contacts, referrers, labels, assetFinance, customFields } = payload;

  // Validate required fields
  const title = String(dealInput.title ?? "").trim();
  if (!title) {
    return NextResponse.json(
      { success: false, error: "Title is required" },
      { status: 400 }
    );
  }

  const stage = String(dealInput.stage ?? "ENQUIRY") as Stage;
  if (!STAGES.includes(stage)) {
    return NextResponse.json(
      { success: false, error: "Invalid stage" },
      { status: 400 }
    );
  }

  // Check if deal exists
  const existingDeal = await prisma.deal.findUnique({
    where: { id },
    include: {
      contacts: true,
      referrers: true,
      labels: true,
      assetFinance: true,
    },
  });

  if (!existingDeal) {
    return NextResponse.json(
      { success: false, error: "Deal not found" },
      { status: 404 }
    );
  }

  const amount = Number(dealInput.amount ?? 0);
  const notes = dealInput.notes?.trim() || null;
  const settlementDate = dealInput.settlementDate
    ? new Date(dealInput.settlementDate)
    : null;

  // Convert customFields array to object if needed
  let customFieldsJson: Record<string, string> | null = null;
  if (customFields) {
    if (Array.isArray(customFields)) {
      customFieldsJson = {};
      for (const cf of customFields) {
        if (cf.key?.trim() && cf.value?.trim()) {
          customFieldsJson[cf.key.trim()] = cf.value.trim();
        }
      }
      if (Object.keys(customFieldsJson).length === 0) {
        customFieldsJson = null;
      }
    } else {
      customFieldsJson = customFields;
    }
  }

  // Use transaction for all operations
  const result = await prisma.$transaction(async (tx) => {
    // Update the deal
    const deal = await tx.deal.update({
      where: { id },
      data: {
        title,
        amount: Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0,
        stage,
        notes,
        settlementDate,
        customFields: customFieldsJson ?? undefined,
      },
    });

    // Handle contacts - delete old ones and create new ones
    await tx.dealContact.deleteMany({ where: { dealId: id } });
    if (contacts && contacts.length > 0) {
      const validContacts = contacts.filter((c) =>
        c.entityType === "COMPANY"
          ? c.entityName?.trim()
          : (c.firstName?.trim() || c.lastName?.trim())
      );
      if (validContacts.length > 0) {
        await tx.dealContact.createMany({
          data: validContacts.map((c) => ({
            dealId: id,
            entityType: c.entityType || "PERSON",
            firstName: c.entityType === "PERSON" ? (c.firstName?.trim() || undefined) : undefined,
            lastName: c.entityType === "PERSON" ? (c.lastName?.trim() || undefined) : undefined,
            entityName: c.entityType === "COMPANY" ? (c.entityName?.trim() || undefined) : undefined,
            email: c.email?.trim() || undefined,
            phone: c.phone?.trim() || undefined,
            phonePrefix: c.phonePrefix?.trim() || "61",
            phoneArea: c.entityType === "COMPANY" ? (c.phoneArea?.trim() || undefined) : undefined,
            type: c.type?.trim() || "Client",
          })),
        });
      }
    }

    // Handle referrers - delete old ones and create new ones
    await tx.dealReferrer.deleteMany({ where: { dealId: id } });
    if (referrers && referrers.length > 0) {
      const validReferrers = referrers.filter((r) => r.name?.trim());
      if (validReferrers.length > 0) {
        await tx.dealReferrer.createMany({
          data: validReferrers.map((r) => ({
            dealId: id,
            name: r.name.trim(),
            type: r.type?.trim() || "Referrer",
            notes: r.notes?.trim() || null,
          })),
        });
      }
    }

    // Handle labels - delete old connections and create new ones
    await tx.dealLabel.deleteMany({ where: { dealId: id } });
    if (labels && labels.length > 0) {
      const uniqueLabels = [...new Set(labels.map((l) => l.trim()).filter(Boolean))];

      for (const labelName of uniqueLabels) {
        // Upsert label (create if not exists)
        const label = await tx.label.upsert({
          where: { name: labelName },
          create: { name: labelName },
          update: {},
        });

        // Connect label to deal
        await tx.dealLabel.create({
          data: {
            dealId: id,
            labelId: label.id,
          },
        });
      }
    }

    // Handle asset finance - update or create or delete
    if (assetFinance && Object.values(assetFinance).some((v) => v !== undefined && v !== null && v !== "")) {
      await tx.dealAssetFinance.upsert({
        where: { dealId: id },
        create: {
          dealId: id,
          lender: assetFinance.lender?.trim() || null,
          equipmentMakeModel: assetFinance.equipmentMakeModel?.trim() || null,
          equipmentValue: assetFinance.equipmentValue ?? null,
          buildYear: assetFinance.buildYear ?? null,
          financeAmount: assetFinance.financeAmount ?? null,
          interestRate: assetFinance.interestRate?.trim() || null,
          balloonAmount: assetFinance.balloonAmount ?? null,
          brokerMargin: assetFinance.brokerMargin?.trim() || null,
          financeTermYears: assetFinance.financeTermYears ?? null,
        },
        update: {
          lender: assetFinance.lender?.trim() || null,
          equipmentMakeModel: assetFinance.equipmentMakeModel?.trim() || null,
          equipmentValue: assetFinance.equipmentValue ?? null,
          buildYear: assetFinance.buildYear ?? null,
          financeAmount: assetFinance.financeAmount ?? null,
          interestRate: assetFinance.interestRate?.trim() || null,
          balloonAmount: assetFinance.balloonAmount ?? null,
          brokerMargin: assetFinance.brokerMargin?.trim() || null,
          financeTermYears: assetFinance.financeTermYears ?? null,
        },
      });
    } else if (existingDeal.assetFinance) {
      // If no asset finance data provided but exists, delete it
      await tx.dealAssetFinance.delete({ where: { dealId: id } });
    }

    return deal;
  });

  revalidatePath("/admin/deals");
  revalidatePath("/admin/lost");
  revalidatePath("/admin/history");
  revalidatePath(`/deals/${id}`);

  return NextResponse.json(
    { success: true, dealId: result.id, deal: result },
    { status: 200 }
  );
}
