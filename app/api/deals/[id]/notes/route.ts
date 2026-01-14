export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

interface CreateNoteBody {
  content: string;
  stage: string;
  createdBy?: string;
}

// GET - List notes for a deal
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;

    if (!dealId) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    const notes = await prisma.dealNote.findMany({
      where: { dealId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ notes });
  } catch (error) {
    console.error("Error fetching notes:", error);
    return NextResponse.json(
      { error: "Failed to fetch notes" },
      { status: 500 }
    );
  }
}

// POST - Create a note
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;
    const body: CreateNoteBody = await req.json();

    if (!dealId) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    if (!body.content?.trim()) {
      return NextResponse.json(
        { error: "Note content is required" },
        { status: 400 }
      );
    }

    if (!body.stage?.trim()) {
      return NextResponse.json(
        { error: "Stage is required" },
        { status: 400 }
      );
    }

    // Check if deal exists
    const deal = await prisma.deal.findUnique({
      where: { id: dealId },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    // Create the note
    const note = await prisma.dealNote.create({
      data: {
        dealId,
        content: body.content.trim(),
        stage: body.stage.trim(),
        createdBy: body.createdBy?.trim() || undefined,
      },
    });

    revalidatePath(`/deals/${dealId}`);

    return NextResponse.json({
      success: true,
      note,
    });
  } catch (error) {
    console.error("Error creating note:", error);
    return NextResponse.json(
      { error: "Failed to create note" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a note
export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;
    const { searchParams } = new URL(req.url);
    const noteId = searchParams.get("noteId");

    if (!dealId || !noteId) {
      return NextResponse.json(
        { error: "Missing deal id or note id" },
        { status: 400 }
      );
    }

    // Verify note belongs to deal
    const note = await prisma.dealNote.findFirst({
      where: { id: noteId, dealId },
    });

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    await prisma.dealNote.delete({
      where: { id: noteId },
    });

    revalidatePath(`/deals/${dealId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting note:", error);
    return NextResponse.json(
      { error: "Failed to delete note" },
      { status: 500 }
    );
  }
}
