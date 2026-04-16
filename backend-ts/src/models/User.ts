// src/models/User.ts
// MongoDB User Model

import mongoose, { Schema, Document } from 'mongoose';
import {
  UserDetails,
  KycData,
  DueDiligence,
  VerificationHistory,
  LegalDocument,
  OnboardingStep,
  VerificationStatus,
  UserDocument,
  SelfieData,
} from '../types';

export interface IUser extends Document {
  crossmintUserId?: string;
  email: string;
  phoneNumber?: string;
  countryCode?: string;
  referralCode?: string;
  userDetails?: UserDetails;
  kycData?: KycData;
  dueDiligence?: DueDiligence;
  verificationHistory?: VerificationHistory;
  legalDocuments: LegalDocument[];
  documents: UserDocument[];
  selfie?: SelfieData;
  onboardingStep: OnboardingStep;
  verificationStatus: VerificationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const AddressSchema = new Schema({
  line1: { type: String },
  line2: { type: String },
  city: { type: String },
  stateOrRegion: { type: String },
  postalCode: { type: String },
}, { _id: false });

const IdentityDocumentSchema = new Schema({
  type: { type: String, enum: ['passport', 'id-card'] },
  number: { type: String },
  issuingCountryCode: { type: String },
}, { _id: false });

const UserDetailsSchema = new Schema({
  firstName: { type: String },
  lastName: { type: String },
  dateOfBirth: { type: String },
  countryOfResidence: { type: String },
}, { _id: false });

const KycDataSchema = new Schema({
  addressOfResidence: { type: AddressSchema },
  email: { type: String },
  phoneNumber: { type: String },
  identityDocument: { type: IdentityDocumentSchema },
}, { _id: false });

const DueDiligenceSchema = new Schema({
  employmentStatus: {
    type: String,
    enum: ['full-time', 'part-time', 'self-employed', 'unemployed', 'retired', 'student'],
  },
  sourceOfFunds: {
    type: String,
    enum: ['employment-income', 'salary-disbursement', 'savings', 'investments', 'inheritance', 'business-income', 'pension', 'other'],
  },
  industry: {
    type: String,
    enum: ['finance-insurance', 'technology', 'healthcare', 'education', 'retail', 'manufacturing', 'real-estate', 'government', 'hospitality', 'transportation', 'other'],
  },
  estimatedYearlyIncome: { type: String },
}, { _id: false });

const VerificationHistorySchema = new Schema({
  idVerificationTimestamp: { type: String },
  livenessVerificationTimestamp: { type: String },
}, { _id: false });

const LegalDocumentSchema = new Schema({
  type: { type: String, required: true },
  acceptedAt: { type: String, required: true },
  validVersion: { type: Boolean, default: true },
}, { _id: false });

const UserDocumentSchema = new Schema({
  documentType: { type: String, required: true },
  data: { type: String, required: true }, // base64
  uploadedAt: { type: String, required: true },
  expiresAt: { type: String },
}, { _id: false });

const SelfieDataSchema = new Schema({
  imageData: { type: String, required: true },
  idVerificationTimestamp: { type: String, required: true },
  livenessVerificationTimestamp: { type: String, required: true },
  livenessScore: { type: Number, required: true },
}, { _id: false });

const UserSchema = new Schema<IUser>(
  {
    crossmintUserId: { type: String },
    email: { type: String, required: true, unique: true },
    phoneNumber: { type: String },
    countryCode: { type: String },
    referralCode: { type: String },
    userDetails: { type: UserDetailsSchema },
    kycData: { type: KycDataSchema },
    dueDiligence: { type: DueDiligenceSchema },
    verificationHistory: { type: VerificationHistorySchema },
    legalDocuments: { type: [LegalDocumentSchema], default: [] },
    documents: { type: [UserDocumentSchema], default: [] },
    selfie: { type: SelfieDataSchema },
    onboardingStep: {
      type: String,
      enum: ['phone', 'legal', 'name', 'passport', 'personal-info', 'selfie', 'verification', 'completed'],
      default: 'phone',
    },
    verificationStatus: {
      type: String,
      enum: ['not-started', 'pending-privacy-policy', 'requires-data', 'pending-review', 'verified', 'rejected'],
      default: 'not-started',
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model<IUser>('User', UserSchema);
