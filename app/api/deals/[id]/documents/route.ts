export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";

// GET - List documents for a deal
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;

    if (!dealId) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    const documents = await prisma.dealDocument.findMany({
      where: { dealId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("Error fetching documents:", error);
    return NextResponse.json(
      { error: "Failed to fetch documents" },
      { status: 500 }
    );
  }
}

// POST - Upload document(s)
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;

    if (!dealId) {
      return NextResponse.json({ error: "Missing deal id" }, { status: 400 });
    }

    // Check if deal exists
    const deal = await prisma.deal.findUnique({
      where: { id: dealId },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      );
    }

    // Create uploads directory if it doesn't exist
    const uploadDir = path.join(process.cwd(), "public", "uploads", "deals", dealId);
    await mkdir(uploadDir, { recursive: true });

    const uploadedDocuments = [];

    for (const file of files) {
      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      const fileName = `${timestamp}_${sanitizedName}`;
      const filePath = path.join(uploadDir, fileName);

      // Convert file to buffer and save
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await writeFile(filePath, buffer);

      // Store relative URL
      const fileUrl = `/uploads/deals/${dealId}/${fileName}`;

      // Create document record
      const document = await prisma.dealDocument.create({
        data: {
          dealId,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || "application/octet-stream",
          fileUrl,
          uploadedBy: undefined,
        },
      });

      uploadedDocuments.push(document);
    }

    revalidatePath(`/deals/${dealId}`);

    return NextResponse.json({
      success: true,
      documents: uploadedDocuments,
    });
  } catch (error) {
    console.error("Error uploading documents:", error);
    return NextResponse.json(
      { error: "Failed to upload documents" },
      { status: 500 }
    );
  }
}

// PATCH - Update document (rename, lock/unlock)
export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;
    const body = await req.json();
    const { documentId, fileName, isLocked } = body;

    if (!dealId || !documentId) {
      return NextResponse.json(
        { error: "Missing deal id or document id" },
        { status: 400 }
      );
    }

    // Verify document belongs to deal
    const document = await prisma.dealDocument.findFirst({
      where: { id: documentId, dealId },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Check if document is locked (can't modify locked documents except to unlock)
    if (document.isLocked && isLocked !== false) {
      return NextResponse.json(
        { error: "Document is locked and cannot be modified" },
        { status: 403 }
      );
    }

    const updateData: { fileName?: string; isLocked?: boolean } = {};

    if (fileName !== undefined) {
      updateData.fileName = fileName.trim();
    }

    if (isLocked !== undefined) {
      updateData.isLocked = isLocked;
    }

    const updated = await prisma.dealDocument.update({
      where: { id: documentId },
      data: updateData,
    });

    revalidatePath(`/deals/${dealId}`);

    return NextResponse.json({ success: true, document: updated });
  } catch (error) {
    console.error("Error updating document:", error);
    return NextResponse.json(
      { error: "Failed to update document" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a document
export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dealId } = await ctx.params;
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get("documentId");

    if (!dealId || !documentId) {
      return NextResponse.json(
        { error: "Missing deal id or document id" },
        { status: 400 }
      );
    }

    // Verify document belongs to deal
    const document = await prisma.dealDocument.findFirst({
      where: { id: documentId, dealId },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Check if document is locked
    if (document.isLocked) {
      return NextResponse.json(
        { error: "Document is locked and cannot be deleted" },
        { status: 403 }
      );
    }

    // Delete file from filesystem
    try {
      const filePath = path.join(process.cwd(), "public", document.fileUrl);
      await unlink(filePath);
    } catch (fileError) {
      // File might not exist, continue with database deletion
      console.warn("Could not delete file:", fileError);
    }

    await prisma.dealDocument.delete({
      where: { id: documentId },
    });

    revalidatePath(`/deals/${dealId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting document:", error);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}
