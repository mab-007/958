// src/types/index.ts
// Type definitions for 958 Neo Bank

export interface UserDetails {
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  countryOfResidence?: string;
}

export interface AddressOfResidence {
  line1: string;
  line2?: string;
  city: string;
  stateOrRegion?: string;
  postalCode: string;
}

export interface IdentityDocument {
  type: 'passport' | 'id-card';
  number?: string;
  issuingCountryCode?: string;
}

export interface KycData {
  addressOfResidence?: AddressOfResidence;
  email: string;
  phoneNumber?: string;
  identityDocument?: IdentityDocument;
}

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

export interface DueDiligence {
  employmentStatus: EmploymentStatus;
  sourceOfFunds: SourceOfFunds;
  industry?: Industry;
  estimatedYearlyIncome?: string;
}

export interface VerificationHistory {
  idVerificationTimestamp: string;
  livenessVerificationTimestamp: string;
}

export interface LegalDocument {
  type: string;
  acceptedAt: string;
  validVersion?: boolean;
}

export type OnboardingStep =
  | 'phone'
  | 'legal'
  | 'name'
  | 'passport'
  | 'personal-info'
  | 'selfie'
  | 'verification'
  | 'completed';

export type VerificationStatus =
  | 'not-started'
  | 'pending-privacy-policy'
  | 'requires-data'
  | 'pending-review'
  | 'verified'
  | 'rejected';

export interface UserDocument {
  documentType: string;
  data: string; // base64
  uploadedAt: string;
  expiresAt?: string;
}

export interface SelfieData {
  imageData: string; // base64
  idVerificationTimestamp: string;
  livenessVerificationTimestamp: string;
  livenessScore: number;
}

export interface CrossmintEligibility {
  type: string;
  status: VerificationStatus;
  missingData?: string[];
  missingDocuments?: string[];
}
