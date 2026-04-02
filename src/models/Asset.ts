import { model, models, Schema, Types } from "mongoose";

export type AssetDocument = {
  userId: Types.ObjectId;
  title: string;
  tags: string[];
  category: string;
  source?: string;
  licenseInfo?: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  size: number;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const assetSchema = new Schema<AssetDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    category: { type: String, default: "uncategorized", trim: true, index: true },
    source: { type: String, trim: true },
    licenseInfo: { type: String, trim: true },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    isFavorite: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

assetSchema.index({ title: "text", tags: "text", source: "text", category: "text" });

export const Asset = models.Asset || model<AssetDocument>("Asset", assetSchema);
