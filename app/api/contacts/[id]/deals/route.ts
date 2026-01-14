import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/contacts/[id]/deals - Get all deals associated with a contact
// This finds deals where the contact's firstName + lastName matches any deal's contacts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get the contact first to get their name
    const contact = await prisma.dealContact.findUnique({
      where: { id },
      select: {
        firstName: true,
        lastName: true,
      },
    });

    if (!contact) {
      return NextResponse.json(
        { error: "Contact not found" },
        { status: 404 }
      );
    }

    // Find all deals where a contact with the same name exists
    // This handles cases where the same person appears as a contact on multiple deals
    // Exclude deals that have reached SETTLED stage
    const deals = await prisma.deal.findMany({
      where: {
        contacts: {
          some: {
            firstName: contact.firstName,
            lastName: contact.lastName,
          },
        },
        status: "ACTIVE", // Only show active deals
        stage: { not: "SETTLED" }, // Exclude settled deals from current deals
      },
      select: {
        id: true,
        title: true,
        stage: true,
        amount: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ deals, count: deals.length });
  } catch (error) {
    console.error("Failed to fetch contact deals:", error);
    return NextResponse.json(
      { error: "Failed to fetch deals" },
      { status: 500 }
    );
  }
}
