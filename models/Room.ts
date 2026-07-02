import mongoose, { Schema, models, model } from "mongoose";
import { THEME_IDS } from "@/lib/themes";

const SpecialDateSchema = new Schema(
  {
    label: {
      type: String,
      enum: ["anniversary", "birthday", "friendship-date", "graduation", "other"],
      required: true,
    },
    customLabel: { type: String, maxlength: 60 },
    date: { type: Date, required: true },
  },
  { _id: false }
);

const RoomSchema = new Schema(
  {
    publicId: { type: String, required: true, unique: true, index: true },
    shareSlug: { type: String, required: true, unique: true, index: true },

    // Never store the raw room code — only a salted HMAC hash of it.
    roomCodeHash: { type: String, required: true },
    // Non-sensitive display hint, e.g. "BLOOM-****-**", shown to the owner
    // so they can recognize their code without exposing the full secret
    // in logs or the database in plaintext.
    roomCodeDisplayHint: { type: String },

    title: { type: String, required: true, maxlength: 80 },
    roomType: {
      type: String,
      enum: ["friends", "couple", "family", "classmates", "other"],
      required: true,
    },
    participantNames: {
      type: [String],
      validate: {
        validator: (arr: string[]) => arr.length >= 2 && arr.length <= 5,
        message: "A room needs between two and five participant names",
      },
      required: true,
    },
    description: { type: String, maxlength: 300 },
    theme: { type: String, enum: THEME_IDS, default: "soft-pink-diary" },
    coverMediaId: { type: String, default: null },
    specialDates: { type: [SpecialDateSchema], default: [] },

    ownerTokenHash: { type: String, required: true },

    archivedAt: { type: Date, default: null },
    storageUsageBytes: { type: Number, default: 0 },
    totalMediaCount: { type: Number, default: 0 },
    totalLetterCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

RoomSchema.index({ createdAt: -1 });
RoomSchema.index({ archivedAt: 1 });

export type RoomDocument = mongoose.InferSchemaType<typeof RoomSchema> & { _id: mongoose.Types.ObjectId };

export const Room = models.Room || model("Room", RoomSchema);
