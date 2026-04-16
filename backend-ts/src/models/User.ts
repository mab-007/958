// src/models/User.ts
// MongoDB User Model - Basic user authentication info

import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  crossmintUserId?: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    crossmintUserId: { type: String },
    email: { type: String, required: true, unique: true },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model<IUser>('User', UserSchema);
