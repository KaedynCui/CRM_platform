import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/contacts/[id]/completed-deals - Get completed deals matching contact's name, email, and phone
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get the contact first to get their matching criteria
    const contact = await prisma.dealContact.findUnique({
      where: { id },
      select: {
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
      },
    });

    if (!contact) {
      return NextResponse.json(
        { error: "Contact not found" },
        { status: 404 }
      );
    }

    // Build the matching criteria - must match name AND (email OR phone if they exist)
    const matchConditions: Record<string, string | null | undefined>[] = [];

    // Base condition: name must match (for person contacts)
    // or entity name must match (for company contacts)
    const baseCondition: Record<string, string | null | undefined> = {};
    if (contact.firstName) baseCondition.firstName = contact.firstName;
    if (contact.lastName) baseCondition.lastName = contact.lastName;

    // If contact has email, also require email match
    if (contact.email) {
      matchConditions.push({
        ...baseCondition,
        email: contact.email,
      });
    }

    // If contact has phone, also require phone match
    if (contact.phone) {
      matchConditions.push({
        ...baseCondition,
        phone: contact.phone,
      });
    }

    // If no email or phone, just match by name
    if (matchConditions.length === 0) {
      matchConditions.push(baseCondition);
    }

    // Find all completed deals (SETTLED stage) where contact matches
    const deals = await prisma.deal.findMany({
      where: {
        contacts: {
          some: {
            OR: matchConditions,
          },
        },
        stage: "SETTLED",
      },
      select: {
        id: true,
        title: true,
        stage: true,
        amount: true,
        settlementDate: true,
        createdAt: true,
        stageHistory: {
          where: {
            toStage: "SETTLED",
          },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            createdAt: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Format the response with settlement date from history if available
    const formattedDeals = deals.map((deal) => ({
      id: deal.id,
      title: deal.title,
      stage: deal.stage,
      amount: deal.amount,
      settlementDate: deal.settlementDate,
      settledAt: deal.stageHistory[0]?.createdAt || deal.settlementDate || deal.createdAt,
      createdAt: deal.createdAt,
    }));

    return NextResponse.json({ deals: formattedDeals, count: formattedDeals.length });
  } catch (error) {
    console.error("Failed to fetch completed deals:", error);
    return NextResponse.json(
      { error: "Failed to fetch completed deals" },
      { status: 500 }
    );
  }
}
