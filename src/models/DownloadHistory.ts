import { model, models, Schema, Types } from "mongoose";

export type DownloadHistoryDocument = {
  userId: Types.ObjectId;
  assetId: Types.ObjectId;
  downloadedAt: Date;
};

const downloadHistorySchema = new Schema<DownloadHistoryDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    assetId: { type: Schema.Types.ObjectId, ref: "Asset", required: true, index: true },
    downloadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const DownloadHistory =
  models.DownloadHistory ||
  model<DownloadHistoryDocument>("DownloadHistory", downloadHistorySchema);
