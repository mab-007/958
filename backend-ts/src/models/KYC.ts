// src/models/KYC.ts
// MongoDB KYC Model - Passport images, selfie, and verification data

import mongoose, { Schema, Document } from 'mongoose';

export type VerificationStatus =
  | 'not-started'
  | 'pending-privacy-policy'
  | 'requires-data'
  | 'pending-review'
  | 'verified'
  | 'rejected';

export type DocumentType =
  | 'passport-front'
  | 'passport-back'
  | 'id-card-front'
  | 'id-card-back';

export interface IKYCDocument {
  documentType: DocumentType;
  // Store as S3 path or base64 buffer reference
  storagePath?: string; // S3 path when using cloud storage
  imageData?: string; // Base64 data for local/temp storage
  storageType: 'local' | 's3';
  uploadedAt: Date;
  expiresAt?: Date;
  fileSize?: number;
  mimeType?: string;
}

export interface ISelfieData {
  storagePath?: string; // S3 path
  imageData?: string; // Base64 data
  storageType: 'local' | 's3';
  capturedAt: Date;
  fileSize?: number;
}

export interface ILivenessData {
  score: number; // 0-100
  passed: boolean;
  timestamp: Date;
  method: 'device-camera' | 'sdk';
}

export interface IVerificationHistory {
  idVerificationTimestamp?: Date;
  livenessVerificationTimestamp?: Date;
  crossmintVerificationId?: string;
  status: VerificationStatus;
  statusUpdatedAt: Date;
  rejectionReason?: string;
}

export interface IKYC extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  
  // Legal Acceptance
  acceptedPrivacyPolicy: boolean;
  privacyPolicyAcceptedAt?: Date;
  acceptedTerms: boolean;
  termsAcceptedAt?: Date;
  
  // Documents (Passport/ID)
  documents: IKYCDocument[];
  
  // Selfie
  selfie?: ISelfieData;
  
  // Liveness
  liveness?: ILivenessData;
  
  // Verification
  verificationHistory: IVerificationHistory[];
  currentVerificationStatus: VerificationStatus;
  
  // Crossmint Integration
  crossmintUserId?: string;
  crossmintVerificationTriggered: boolean;
  crossmintVerificationTriggeredAt?: Date;
  
  createdAt: Date;
  updatedAt: Date;
}

const KYCDocumentSchema = new Schema<IKYCDocument>(
  {
    documentType: {
      type: String,
      enum: ['passport-front', 'passport-back', 'id-card-front', 'id-card-back'],
      required: true,
    },
    storagePath: { type: String },
    imageData: { type: String }, // Base64, can be large
    storageType: {
      type: String,
      enum: ['local', 's3'],
      default: 'local',
    },
    uploadedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date },
    fileSize: { type: Number },
    mimeType: { type: String },
  },
  { _id: false }
);

const SelfieDataSchema = new Schema<ISelfieData>(
  {
    storagePath: { type: String },
    imageData: { type: String },
    storageType: {
      type: String,
      enum: ['local', 's3'],
      default: 'local',
    },
    capturedAt: { type: Date, default: Date.now },
    fileSize: { type: Number },
  },
  { _id: false }
);

const LivenessDataSchema = new Schema<ILivenessData>(
  {
    score: { type: Number, required: true, min: 0, max: 100 },
    passed: { type: Boolean, required: true },
    timestamp: { type: Date, default: Date.now },
    method: {
      type: String,
      enum: ['device-camera', 'sdk'],
      default: 'device-camera',
    },
  },
  { _id: false }
);

const VerificationHistorySchema = new Schema<IVerificationHistory>(
  {
    idVerificationTimestamp: { type: Date },
    livenessVerificationTimestamp: { type: Date },
    crossmintVerificationId: { type: String },
    status: {
      type: String,
      enum: ['not-started', 'pending-privacy-policy', 'requires-data', 'pending-review', 'verified', 'rejected'],
      required: true,
    },
    statusUpdatedAt: { type: Date, default: Date.now },
    rejectionReason: { type: String },
  },
  { _id: false }
);

const KYCSchema = new Schema<IKYC>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true },
    
    // Legal Acceptance
    acceptedPrivacyPolicy: { type: Boolean, default: false },
    privacyPolicyAcceptedAt: { type: Date },
    acceptedTerms: { type: Boolean, default: false },
    termsAcceptedAt: { type: Date },
    
    // Documents
    documents: { type: [KYCDocumentSchema], default: [] },
    
    // Selfie
    selfie: { type: SelfieDataSchema },
    
    // Liveness
    liveness: { type: LivenessDataSchema },
    
    // Verification
    verificationHistory: { type: [VerificationHistorySchema], default: [] },
    currentVerificationStatus: {
      type: String,
      enum: ['not-started', 'pending-privacy-policy', 'requires-data', 'pending-review', 'verified', 'rejected'],
      default: 'not-started',
    },
    
    // Crossmint
    crossmintUserId: { type: String },
    crossmintVerificationTriggered: { type: Boolean, default: false },
    crossmintVerificationTriggeredAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Indexes
KYCSchema.index({ userId: 1 });
KYCSchema.index({ email: 1 });
KYCSchema.index({ currentVerificationStatus: 1 });

export const KYC = mongoose.model<IKYC>('KYC', KYCSchema);
