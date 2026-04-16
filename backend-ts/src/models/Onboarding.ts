// src/models/Onboarding.ts
// MongoDB Onboarding Model - All collected onboarding data

import mongoose, { Schema, Document } from 'mongoose';

export type OnboardingStep =
  | 'phone'
  | 'legal'
  | 'name'
  | 'passport'
  | 'personal-info'
  | 'selfie'
  | 'verification'
  | 'completed';

export type EmploymentStatus =
  | 'full-time'
  | 'part-time'
  | 'self-employed'
  | 'unemployed'
  | 'retired'
  | 'student';

export type SourceOfFunds =
  | 'employment-income'
  | 'salary-disbursement'
  | 'savings'
  | 'investments'
  | 'inheritance'
  | 'business-income'
  | 'pension'
  | 'other';

export type Industry =
  | 'finance-insurance'
  | 'technology'
  | 'healthcare'
  | 'education'
  | 'retail'
  | 'manufacturing'
  | 'real-estate'
  | 'government'
  | 'hospitality'
  | 'transportation'
  | 'other';

export interface IOnboarding extends Document {
  userId: mongoose.Types.ObjectId;
  email: string;
  
  // Phone
  phoneNumber?: string;
  countryCode?: string;
  
  // Legal
  acceptedPrivacyPolicy: boolean;
  privacyPolicyAcceptedAt?: Date;
  acceptedTerms: boolean;
  termsAcceptedAt?: Date;
  
  // Personal Details
  firstName?: string;
  lastName?: string;
  referralCode?: string;
  dateOfBirth?: string;
  countryOfResidence?: string;
  
  // Address
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  stateOrRegion?: string;
  postalCode?: string;
  
  // Due Diligence
  employmentStatus?: EmploymentStatus;
  sourceOfFunds?: SourceOfFunds;
  industry?: Industry;
  estimatedYearlyIncome?: string;
  
  // Status
  currentStep: OnboardingStep;
  completedAt?: Date;
  
  createdAt: Date;
  updatedAt: Date;
}

const OnboardingSchema = new Schema<IOnboarding>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true },
    
    // Phone
    phoneNumber: { type: String },
    countryCode: { type: String },
    
    // Legal
    acceptedPrivacyPolicy: { type: Boolean, default: false },
    privacyPolicyAcceptedAt: { type: Date },
    acceptedTerms: { type: Boolean, default: false },
    termsAcceptedAt: { type: Date },
    
    // Personal Details
    firstName: { type: String },
    lastName: { type: String },
    referralCode: { type: String },
    dateOfBirth: { type: String },
    countryOfResidence: { type: String },
    
    // Address
    addressLine1: { type: String },
    addressLine2: { type: String },
    city: { type: String },
    stateOrRegion: { type: String },
    postalCode: { type: String },
    
    // Due Diligence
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
    
    // Status
    currentStep: {
      type: String,
      enum: ['phone', 'legal', 'name', 'passport', 'personal-info', 'selfie', 'verification', 'completed'],
      default: 'phone',
    },
    completedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Index for faster lookups
OnboardingSchema.index({ userId: 1 });
OnboardingSchema.index({ email: 1 });

export const Onboarding = mongoose.model<IOnboarding>('Onboarding', OnboardingSchema);
