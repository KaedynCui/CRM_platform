export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/deals/reorder
 *
 * This API ONLY handles ordering (createdAt adjustment).
 * It does NOT update stage - stage updates must go through POST /api/deals/[id]/stage
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      orderedIds?: string[];
    };

    const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds : [];

    // Allow empty array: means the column is emptied
    if (orderedIds.length === 0) {
      return NextResponse.json({ success: true }, { status: 200 });
    }

    // If only one deal, no reordering needed
    if (orderedIds.length === 1) {
      return NextResponse.json({ success: true }, { status: 200 });
    }

    // Get current createdAt timestamps
    const existingDeals = await prisma.deal.findMany({
      where: { id: { in: orderedIds } },
      select: { id: true, createdAt: true },
    });

    // Collect and sort timestamps
    const timestamps = existingDeals
      .map((d) => d.createdAt.getTime())
      .sort((a, b) => a - b);

    const minTime = timestamps[0];
    const maxTime = timestamps[timestamps.length - 1];
    const timeRange = maxTime - minTime || 1000; // Ensure non-zero range

    // Update createdAt ONLY (no stage update)
    await prisma.$transaction(
      orderedIds.map((id, idx) => {
        const newTime = minTime + (timeRange * idx) / (orderedIds.length - 1);

        return prisma.deal.update({
          where: { id },
          data: {
            createdAt: new Date(newTime),
          },
        });
      })
    );

    revalidatePath("/admin/deals");
    revalidatePath("/deals");

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
