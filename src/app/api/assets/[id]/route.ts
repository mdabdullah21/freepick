import fs from "node:fs/promises";
import path from "node:path";

import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { getSessionUser, unauthorizedResponse } from "@/lib/api";
import { connectToDatabase } from "@/lib/db";
import { Asset } from "@/models/Asset";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getSessionUser(request);
  if (!user) return unauthorizedResponse();

  await connectToDatabase();
  const { id } = await params;

  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid asset ID." }, { status: 400 });
  }

  const body = await request.json();

  const updates: Record<string, unknown> = {};
  if (typeof body.title === "string") updates.title = body.title.trim();
  if (typeof body.category === "string") updates.category = body.category.trim();
  if (typeof body.source === "string") updates.source = body.source.trim();
  if (typeof body.licenseInfo === "string") updates.licenseInfo = body.licenseInfo.trim();
  if (Array.isArray(body.tags)) {
    updates.tags = body.tags.map((tag: string) => tag.toLowerCase().trim()).filter(Boolean);
  }
  if (typeof body.isFavorite === "boolean") updates.isFavorite = body.isFavorite;

  const asset = await Asset.findOneAndUpdate({ _id: id, userId: user.id }, updates, {
    new: true,
  });
  if (!asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  return NextResponse.json({ asset });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getSessionUser(request);
  if (!user) return unauthorizedResponse();

  await connectToDatabase();
  const { id } = await params;

  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid asset ID." }, { status: 400 });
  }

  const asset = await Asset.findOneAndDelete({ _id: id, userId: user.id });
  if (!asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  if (asset.fileUrl.startsWith("/uploads/")) {
    const filePath = path.join(process.cwd(), "public", asset.fileUrl.replace(/^\//, ""));
    await fs.unlink(filePath).catch(() => null);
  }

  return NextResponse.json({ message: "Asset deleted." });
}
