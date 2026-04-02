import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";

import { getSessionUser, unauthorizedResponse } from "@/lib/api";
import { connectToDatabase } from "@/lib/db";
import { Asset } from "@/models/Asset";
import { DownloadHistory } from "@/models/DownloadHistory";

export async function GET(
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

  const asset = await Asset.findOne({ _id: id, userId: user.id });
  if (!asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  await DownloadHistory.create({
    userId: user.id,
    assetId: asset._id,
    downloadedAt: new Date(),
  });

  return NextResponse.json({ url: asset.fileUrl });
}
