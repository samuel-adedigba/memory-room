import mongoose, { Schema, models, model } from "mongoose";
import { LETTER_STYLES } from "@/lib/validation";

const LetterSchema = new Schema(
  {
    publicId: { type: String, required: true, unique: true, index: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true, index: true },

    title: { type: String, required: true, maxlength: 100 },
    recipientName: { type: String, required: true, maxlength: 40 },
    authorName: { type: String, required: true, maxlength: 40 },
    body: { type: String, required: true, maxlength: 4000 },
    style: { type: String, enum: LETTER_STYLES, default: "classic-handwritten" },

    contributorTokenHash: { type: String, required: true },
    letterDate: { type: Date },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

LetterSchema.index({ roomId: 1, createdAt: -1 });
LetterSchema.index({ roomId: 1, letterDate: -1 });

export type LetterDocument = mongoose.InferSchemaType<typeof LetterSchema> & { _id: mongoose.Types.ObjectId };

export const Letter = models.Letter || model("Letter", LetterSchema);
