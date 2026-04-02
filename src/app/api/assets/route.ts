import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { getSessionUser, unauthorizedResponse } from "@/lib/api";
import { connectToDatabase } from "@/lib/db";
import { Asset } from "@/models/Asset";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

function parseTags(input: string | null) {
  if (!input) return [];
  return input
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
}

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return unauthorizedResponse();

  await connectToDatabase();

  const search = request.nextUrl.searchParams.get("search");
  const tag = request.nextUrl.searchParams.get("tag");
  const category = request.nextUrl.searchParams.get("category");
  const favorites = request.nextUrl.searchParams.get("favorites");

  const query: Record<string, unknown> = { userId: user.id };
  if (search) {
    query.$text = { $search: search };
  }
  if (tag) {
    query.tags = tag.toLowerCase();
  }
  if (category) {
    query.category = category;
  }
  if (favorites === "true") {
    query.isFavorite = true;
  }

  const assets = await Asset.find(query).sort({ createdAt: -1 });
  return NextResponse.json({ assets });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return unauthorizedResponse();

  await connectToDatabase();

  const formData = await request.formData();
  const file = formData.get("file");
  const title = formData.get("title")?.toString().trim();
  const tags = parseTags(formData.get("tags")?.toString() ?? null);
  const category = formData.get("category")?.toString().trim() || "uncategorized";
  const source = formData.get("source")?.toString().trim() ?? "";
  const licenseInfo = formData.get("licenseInfo")?.toString().trim() ?? "";

  if (!(file instanceof File) || !title) {
    return NextResponse.json({ error: "File and title are required." }, { status: 400 });
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json({ error: "File exceeds 100MB size limit." }, { status: 400 });
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storedFileName = `${Date.now()}-${randomUUID()}-${safeName}`;
  const targetPath = path.join(uploadsDir, storedFileName);
  const bytes = Buffer.from(await file.arrayBuffer());

  await fs.writeFile(targetPath, bytes);

  const asset = await Asset.create({
    userId: user.id,
    title,
    tags,
    category,
    source,
    licenseInfo,
    fileUrl: `/uploads/${storedFileName}`,
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    size: file.size,
  });

  return NextResponse.json({ asset }, { status: 201 });
}
