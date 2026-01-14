export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

interface CreateContactBody {
  entityType: "PERSON" | "COMPANY";
  type?: string;
  // Person fields
  firstName?: string;
  lastName?: string;
  // Company fields
  entityName?: string;
  // Shared fields
  email?: string;
  phone?: string;
  phonePrefix?: string;
  phoneArea?: string;
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;
    const body: CreateContactBody = await req.json();

    if (!dealId) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    // Validate entityType
    if (!body.entityType || !["PERSON", "COMPANY"].includes(body.entityType)) {
      return NextResponse.json(
        { error: "Invalid entityType. Must be PERSON or COMPANY" },
        { status: 400 }
      );
    }

    // Validate required fields based on entity type
    if (body.entityType === "PERSON") {
      if (!body.firstName?.trim() && !body.lastName?.trim()) {
        return NextResponse.json(
          { error: "First name or last name is required for person contacts" },
          { status: 400 }
        );
      }
    } else if (body.entityType === "COMPANY") {
      if (!body.entityName?.trim()) {
        return NextResponse.json(
          { error: "Entity name is required for company contacts" },
          { status: 400 }
        );
      }
    }

    // Check if deal exists
    const deal = await prisma.deal.findUnique({
      where: { id: dealId },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    // Create the contact
    const contact = await prisma.dealContact.create({
      data: {
        dealId,
        entityType: body.entityType,
        type: body.type?.trim() || "Client",
        firstName: body.entityType === "PERSON" ? (body.firstName?.trim() || undefined) : undefined,
        lastName: body.entityType === "PERSON" ? (body.lastName?.trim() || undefined) : undefined,
        entityName: body.entityType === "COMPANY" ? (body.entityName?.trim() || undefined) : undefined,
        email: body.email?.trim() || undefined,
        phone: body.phone?.trim() || undefined,
        phonePrefix: body.phonePrefix?.trim() || "61",
        phoneArea: body.entityType === "COMPANY" ? (body.phoneArea?.trim() || undefined) : undefined,
      },
    });

    revalidatePath(`/deals/${dealId}`);
    revalidatePath("/admin/deals");

    return NextResponse.json({
      success: true,
      contact,
    });
  } catch (error) {
    console.error("Error creating contact:", error);
    return NextResponse.json(
      { error: "Failed to create contact" },
      { status: 500 }
    );
  }
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;

    if (!dealId) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    const contacts = await prisma.dealContact.findMany({
      where: { dealId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ contacts });
  } catch (error) {
    console.error("Error fetching contacts:", error);
    return NextResponse.json(
      { error: "Failed to fetch contacts" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;
    const { searchParams } = new URL(req.url);
    const contactId = searchParams.get("contactId");

    if (!dealId || !contactId) {
      return NextResponse.json(
        { error: "Missing deal id or contact id" },
        { status: 400 }
      );
    }

    // Verify contact belongs to deal
    const contact = await prisma.dealContact.findFirst({
      where: { id: contactId, dealId },
    });

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    await prisma.dealContact.delete({
      where: { id: contactId },
    });

    revalidatePath(`/deals/${dealId}`);
    revalidatePath("/admin/deals");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting contact:", error);
    return NextResponse.json(
      { error: "Failed to delete contact" },
      { status: 500 }
    );
  }
}
