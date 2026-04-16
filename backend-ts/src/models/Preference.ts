// src/models/Preference.ts
// MongoDB Preference Model - Spending rules for agentic payments

import mongoose, { Schema, Document } from 'mongoose';

export interface IPreference extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  cardId?: mongoose.Types.ObjectId;
  merchantName: string;
  maxAmount: number;
  period: 'transaction' | 'monthly' | 'yearly';
  isEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PreferenceSchema = new Schema<IPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true },
    cardId: { type: Schema.Types.ObjectId, ref: 'Card' },
    merchantName: { type: String, required: true },
    maxAmount: { type: Number, required: true },
    period: {
      type: String,
      enum: ['transaction', 'monthly', 'yearly'],
      default: 'monthly',
    },
    isEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

PreferenceSchema.index({ userId: 1 });
PreferenceSchema.index({ email: 1 });

export const Preference = mongoose.model<IPreference>('Preference', PreferenceSchema);
