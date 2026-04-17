// src/models/Wallet.ts
// MongoDB Wallet Model - Crossmint wallet info linked to user

import mongoose, { Schema, Document } from 'mongoose';

export interface IWallet extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  walletAddress: string;
  chain: string;
  walletType: string;
  cachedBalance: string;
  balanceUpdatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WalletSchema = new Schema<IWallet>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true },
    walletAddress: { type: String, required: true },
    chain: { type: String, required: true },
    walletType: { type: String, default: 'crossmint' },
    cachedBalance: { type: String, default: '0' },
    balanceUpdatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

// Indexes
WalletSchema.index({ userId: 1 });
WalletSchema.index({ email: 1 });
WalletSchema.index({ walletAddress: 1 }, { unique: true });

export const Wallet = mongoose.model<IWallet>('Wallet', WalletSchema);
