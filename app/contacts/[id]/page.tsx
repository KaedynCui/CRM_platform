export const runtime = "nodejs";

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ContactDetailClient from "./contact-detail-client";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fromDealId?: string }>;
}

export default async function ContactDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { fromDealId } = await searchParams;

  const contact = await prisma.dealContact.findUnique({
    where: { id },
    include: {
      deal: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  if (!contact) {
    notFound();
  }

  return <ContactDetailClient contact={contact} fromDealId={fromDealId} />;
}
