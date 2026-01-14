import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { STAGES, Stage } from "@/lib/types";

interface ContactInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  type?: string;
}

interface ReferrerInput {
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

interface CreateDealPayload {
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

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    // Support both old simple format and new structured format
    const isStructuredPayload = body.deal !== undefined;

    if (isStructuredPayload) {
      return handleStructuredCreate(body as CreateDealPayload, session.user.id);
    } else {
      return handleSimpleCreate(body, session.user.id);
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

async function handleSimpleCreate(
  body: {
    title?: string;
    amount?: number;
    stage?: string;
  },
  ownerId: string
) {
  const title = String(body.title ?? "").trim();
  const amount = Number(body.amount ?? 0);
  const stage = String(body.stage ?? "ENQUIRY") as Stage;

  if (!title) {
    return NextResponse.json(
      { success: false, error: "Title is required" },
      { status: 400 }
    );
  }

  if (!STAGES.includes(stage)) {
    return NextResponse.json(
      { success: false, error: "Invalid stage" },
      { status: 400 }
    );
  }

  const maxPosition = await prisma.deal.aggregate({
    where: { stage, status: "ACTIVE" },
    _max: { position: true },
  });
  const position = (maxPosition._max.position ?? -1) + 1;

  const deal = await prisma.deal.create({
    data: {
      title,
      amount: Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0,
      stage,
      status: "ACTIVE",
      position,
      ownerId,
    },
  });

  revalidatePath("/admin/deals");

  return NextResponse.json({ success: true, deal }, { status: 201 });
}

async function handleStructuredCreate(payload: CreateDealPayload, ownerId: string) {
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
    // Calculate position
    const maxPosition = await tx.deal.aggregate({
      where: { stage, status: "ACTIVE" },
      _max: { position: true },
    });
    const position = (maxPosition._max.position ?? -1) + 1;

    // Create the deal
    const deal = await tx.deal.create({
      data: {
        title,
        amount: Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0,
        stage,
        status: "ACTIVE",
        position,
        notes,
        settlementDate,
        customFields: customFieldsJson ?? undefined,
        ownerId,
      },
    });

    // Create contacts
    if (contacts && contacts.length > 0) {
      const validContacts = contacts.filter(
        (c) => c.firstName?.trim() || c.lastName?.trim()
      );
      if (validContacts.length > 0) {
        await tx.dealContact.createMany({
          data: validContacts.map((c) => ({
            dealId: deal.id,
            firstName: c.firstName?.trim() || "",
            lastName: c.lastName?.trim() || "",
            email: c.email?.trim() || null,
            phone: c.phone?.trim() || null,
            type: c.type?.trim() || "Client",
          })),
        });
      }
    }

    // Create referrers
    if (referrers && referrers.length > 0) {
      const validReferrers = referrers.filter((r) => r.name?.trim());
      if (validReferrers.length > 0) {
        await tx.dealReferrer.createMany({
          data: validReferrers.map((r) => ({
            dealId: deal.id,
            name: r.name.trim(),
            type: r.type?.trim() || "Referrer",
            notes: r.notes?.trim() || null,
          })),
        });
      }
    }

    // Handle labels - upsert and connect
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
            dealId: deal.id,
            labelId: label.id,
          },
        });
      }
    }

    // Create asset finance details
    if (assetFinance && Object.values(assetFinance).some((v) => v !== undefined && v !== null && v !== "")) {
      await tx.dealAssetFinance.create({
        data: {
          dealId: deal.id,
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
    }

    return deal;
  });

  revalidatePath("/admin/deals");

  return NextResponse.json(
    { success: true, dealId: result.id, deal: result },
    { status: 201 }
  );
}
