import mongoose, { Schema, models, model } from "mongoose";

const MemorySchema = new Schema(
  {
    publicId: { type: String, required: true, unique: true, index: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true, index: true },

    mediaType: { type: String, enum: ["image", "video"], required: true },
    cloudinaryPublicId: { type: String, required: true },
    optimizedUrl: { type: String, required: true },
    thumbnailUrl: { type: String, required: true },
    downloadUrl: { type: String, required: true },

    originalFilename: { type: String, maxlength: 200 },
    bytes: { type: Number, required: true },
    mimeType: { type: String, required: true },
    width: { type: Number },
    height: { type: Number },
    duration: { type: Number },

    caption: { type: String, maxlength: 500 },
    contributorName: { type: String, maxlength: 40 },
    contributorTokenHash: { type: String, required: true },

    memoryDate: { type: Date },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

MemorySchema.index({ roomId: 1, createdAt: -1 });
MemorySchema.index({ roomId: 1, memoryDate: -1 });

export type MemoryDocument = mongoose.InferSchemaType<typeof MemorySchema> & { _id: mongoose.Types.ObjectId };

export const Memory = models.Memory || model("Memory", MemorySchema);
