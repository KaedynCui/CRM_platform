import { prisma } from "@/lib/prisma";

/**
 * Search result type returned by the search function
 */
export interface SearchResult {
  id: string;
  type: "DEAL" | "CONTACT" | "COMPANY";
  title: string;
  subtitle: string;
  url: string;
}

const MAX_RESULTS_PER_TYPE = 8;
const MIN_QUERY_LENGTH = 2;

/**
 * Search for deals and contacts matching the query
 * @param query - Search query string (must be at least 2 characters)
 * @returns Combined array of deal and contact results
 */
export async function search(query: string): Promise<SearchResult[]> {
  const q = query.trim();

  // Return empty if query is too short
  if (q.length < MIN_QUERY_LENGTH) {
    return [];
  }

  // Search deals and contacts in parallel
  const [deals, contacts] = await Promise.all([
    searchDeals(q),
    searchContacts(q),
  ]);

  // Combine results: deals first, then contacts
  return [...deals, ...contacts];
}

/**
 * Search deals by title or notes
 * Only returns ACTIVE deals
 */
async function searchDeals(query: string): Promise<SearchResult[]> {
  const deals = await prisma.deal.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { notes: { contains: query, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      title: true,
      stage: true,
      status: true,
      contacts: {
        where: { type: "Client" },
        take: 1,
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
    take: MAX_RESULTS_PER_TYPE,
    orderBy: { updatedAt: "desc" },
  });

  return deals.map((deal) => {
    // Get primary client name if available
    const primaryContact = deal.contacts[0];
    const clientName = primaryContact
      ? `${primaryContact.firstName} ${primaryContact.lastName}`.trim()
      : null;

    return {
      id: deal.id,
      type: "DEAL" as const,
      title: deal.title,
      subtitle: clientName || deal.stage,
      url: `/deals/${deal.id}`,
    };
  });
}

/**
 * Search contacts by firstName, lastName, entityName, email, or phone
 * Returns both PERSON and COMPANY contacts
 */
async function searchContacts(query: string): Promise<SearchResult[]> {
  const contacts = await prisma.dealContact.findMany({
    where: {
      OR: [
        { firstName: { contains: query, mode: "insensitive" } },
        { lastName: { contains: query, mode: "insensitive" } },
        { entityName: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
        { phone: { contains: query, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      entityType: true,
      firstName: true,
      lastName: true,
      entityName: true,
      email: true,
      phone: true,
      type: true,
    },
    take: MAX_RESULTS_PER_TYPE,
    orderBy: { createdAt: "desc" },
  });

  return contacts.map((contact) => {
    const isCompany = contact.entityType === "COMPANY";
    const title = isCompany
      ? contact.entityName || "Unknown Company"
      : `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "Unknown Contact";
    const subtitle = contact.email || contact.phone || contact.type;

    return {
      id: contact.id,
      type: isCompany ? ("COMPANY" as const) : ("CONTACT" as const),
      title,
      subtitle: subtitle || (isCompany ? "Company" : "Contact"),
      // Navigate to the contact detail page
      url: `/contacts/${contact.id}`,
    };
  });
}
