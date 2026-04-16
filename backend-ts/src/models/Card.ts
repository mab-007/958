// src/models/Card.ts
// MongoDB Card Model - Saved payment cards (mocked for Crossmint integration)

import mongoose, { Schema, Document } from 'mongoose';

export interface ICard extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  last4: string;
  brand: string;
  nickname: string;
  paymentMethodId?: string; // Crossmint paymentMethodId (for future real integration)
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CardSchema = new Schema<ICard>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true },
    last4: { type: String, required: true },
    brand: { type: String, required: true, default: 'Visa' },
    nickname: { type: String, default: '' },
    paymentMethodId: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CardSchema.index({ userId: 1 });
CardSchema.index({ email: 1 });

export const Card = mongoose.model<ICard>('Card', CardSchema);
