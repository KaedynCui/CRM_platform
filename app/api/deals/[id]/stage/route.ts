export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { STAGES, Stage } from "@/lib/types";

type StageSource = "KANBAN" | "DETAIL";

interface StageUpdateBody {
  toStage: string;
  source: StageSource;
}

// 可证伪证据链 - 获取 DB hash (sha256 前12位) 和 hint (前18后18)
function getDbEvidence(): { hash: string; hint: string } {
  const dbUrl = process.env.DATABASE_URL || "";
  const hash = createHash("sha256").update(dbUrl).digest("hex").slice(0, 12);
  let hint = "";
  if (dbUrl.length <= 40) {
    hint = dbUrl;
  } else {
    hint = `${dbUrl.slice(0, 18)}...${dbUrl.slice(-18)}`;
  }
  return { hash, hint };
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  // 可证伪证据链 - 在最开头打印 NEXT_DB_HASH + HINT
  const dbEvidence = getDbEvidence();
  console.log("=== NEXT_DB_HASH ===", {
    HASH: dbEvidence.hash,
    HINT: dbEvidence.hint,
    timestamp: new Date().toISOString(),
  });

  try {
    const { id } = await ctx.params;
    const body = (await req.json()) as StageUpdateBody;

    // 可证伪证据链 - API 收到请求的回显
    console.log("=== STAGE API HIT ===", {
      id,
      receivedBody: body,
      toStage: body.toStage,
      source: body.source,
      timestamp: new Date().toISOString(),
    });

    if (!id) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    const { toStage, source } = body;

    // Validate input
    if (!toStage) {
      return NextResponse.json({ error: "Missing toStage" }, { status: 400 });
    }

    if (!source || !["KANBAN", "DETAIL"].includes(source)) {
      return NextResponse.json(
        { error: "Invalid source. Must be 'KANBAN' or 'DETAIL'" },
        { status: 400 }
      );
    }

    // Validate stage value
    if (!STAGES.includes(toStage as Stage)) {
      return NextResponse.json({ error: "Invalid stage value" }, { status: 400 });
    }

    // Find the deal
    const deal = await prisma.deal.findUnique({
      where: { id },
      select: { id: true, stage: true },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const fromStage = deal.stage;

    // If toStage equals current stage, skip update and history
    if (toStage === fromStage) {
      console.log("=== STAGE API SKIP (same stage) ===", { id, fromStage, toStage });
      const currentDeal = await prisma.deal.findUnique({ where: { id } });
      const historyCount = await prisma.dealStageHistory.count({ where: { dealId: id } });
      return NextResponse.json({
        ok: true,
        deal: currentDeal,
        wroteHistory: false,
        historyCountForDeal: historyCount,
        dbEvidence,
      });
    }

    console.log("=== STAGE API WRITING HISTORY ===", {
      id,
      fromStage,
      toStage,
      source,
    });

    // Use transaction to update deal stage and insert history record
    // 可证伪证据链 - 捕获 history 记录作为插入成功的证据
    const [updatedDeal, history] = await prisma.$transaction([
      prisma.deal.update({
        where: { id },
        data: { stage: toStage },
      }),
      prisma.dealStageHistory.create({
        data: {
          dealId: id,
          fromStage,
          toStage,
          source,
        },
      }),
    ]);

    // 可证伪证据链 - 写入后立即查询该 dealId 的 history count
    const historyCount = await prisma.dealStageHistory.count({
      where: { dealId: id },
    });

    // 可证伪证据链 - 打印 history 记录证明插入成功
    console.log("=== STAGE API SUCCESS ===", {
      id,
      wroteHistory: true,
      historyId: history.id,
      historyCreatedAt: history.createdAt,
      historyCountForDeal: historyCount,
    });

    // Revalidate paths
    revalidatePath("/admin/deals");
    revalidatePath("/deals");
    revalidatePath(`/deals/${id}`);

    return NextResponse.json({
      ok: true,
      deal: updatedDeal,
      wroteHistory: true,
      // 可证伪证据链 - history 记录作为插入成功的证据
      history: {
        id: history.id,
        createdAt: history.createdAt,
        fromStage: history.fromStage,
        toStage: history.toStage,
        source: history.source,
      },
      // 可证伪证据链 - 该 dealId 的 history 记录总数
      historyCountForDeal: historyCount,
      // 可证伪证据链 - 回显收到的参数
      received: {
        id,
        toStage,
        source,
        fromStage,
      },
      // 可证伪证据链 - Next 运行时的 DB hash + hint
      dbEvidence,
    });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
