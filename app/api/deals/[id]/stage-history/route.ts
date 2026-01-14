export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;

    if (!id) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    // Check if deal exists
    const deal = await prisma.deal.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    // Get stage history sorted by createdAt DESC
    const history = await prisma.dealStageHistory.findMany({
      where: { dealId: id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ ok: true, history });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
