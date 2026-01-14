export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  const headerSecret = req.headers.get("x-webhook-secret");

  if (!secret || headerSecret !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await req.json();
  const { dealId, status } = payload;

  if (!dealId || !status) {
    return NextResponse.json(
      { error: "Missing dealId/status" },
      { status: 400 }
    );
  }

  // 获取变更前的 stage
  const existingDeal = await prisma.deal.findUnique({
    where: { id: dealId },
    select: { stage: true },
  });

  if (!existingDeal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const previousStage = existingDeal.stage;
  const newStage = status;

  // 更新 deal stage
  await prisma.deal.update({
    where: { id: dealId },
    data: { stage: newStage },
  });

  // 记录 stage 变更日志
  await prisma.dealEvent.create({
    data: {
      dealId,
      type: "STAGE_CHANGE",
      source: "webhook",
      payload: {
        previousStage,
        newStage,
        changedAt: new Date().toISOString(),
      },
    },
  });

  return NextResponse.json({ success: true });
}
