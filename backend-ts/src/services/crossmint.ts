// src/services/crossmint.ts
// Crossmint API Integration Service

import axios from 'axios';
import { IUser } from '../models/User';

// Helper function to create axios client with proper headers
function createClient() {
  const apiUrl = process.env.CROSSMINT_API_URL || 'https://staging.crossmint.com/api/2025-06-09';
  const apiKey = process.env.CROSSMINT_SERVER_API_KEY || '';
  
  return axios.create({
    baseURL: apiUrl,
    timeout: 30000,
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
  });
}

// Create user locator from email
function getUserLocator(email: string): string {
  return `email:${email}`;
}

// Accept Privacy Policy
export async function acceptPrivacyPolicy(email: string): Promise<any> {
  const client = createClient();
  const userLocator = getUserLocator(email);
  const response = await client.put(`/users/${userLocator}/legal-documents`, {
    type: 'crossmint-privacy-policy',
    acceptedAt: new Date().toISOString(),
  });
  return response.data;
}

// Create or Update User
export async function upsertUser(user: IUser): Promise<any> {
  const client = createClient();
  const userLocator = getUserLocator(user.email);
  
  const payload: any = {};

  // Add userDetails if available
  if (user.userDetails) {
    payload.userDetails = {
      firstName: user.userDetails.firstName,
      lastName: user.userDetails.lastName,
      dateOfBirth: user.userDetails.dateOfBirth,
      countryOfResidence: user.userDetails.countryOfResidence,
    };
  }

  // Add kycData if available
  if (user.kycData || user.phoneNumber) {
    payload.kycData = {
      email: user.email,
      phoneNumber: user.phoneNumber ? `${user.countryCode}${user.phoneNumber}` : undefined,
      addressOfResidence: user.kycData?.addressOfResidence,
      identityDocument: user.kycData?.identityDocument,
    };
  }

  // Add dueDiligence if available
  if (user.dueDiligence) {
    payload.dueDiligence = {
      employmentStatus: user.dueDiligence.employmentStatus,
      sourceOfFunds: user.dueDiligence.sourceOfFunds,
      industry: user.dueDiligence.industry,
      estimatedYearlyIncome: user.dueDiligence.estimatedYearlyIncome,
    };
  }

  // Add verificationHistory if available
  if (user.verificationHistory) {
    payload.verificationHistory = {
      idVerificationTimestamp: user.verificationHistory.idVerificationTimestamp,
      livenessVerificationTimestamp: user.verificationHistory.livenessVerificationTimestamp,
    };
  }

  const response = await client.put(`/users/${userLocator}`, payload);
  return response.data;
}

// Upload Document
export async function uploadDocument(
  email: string,
  documentType: string,
  data: string,
  expiresAt?: string
): Promise<any> {
  const client = createClient();
  const userLocator = getUserLocator(email);
  
  const payload: any = {
    reference: {
      userLocator,
    },
    documentType,
    data, // base64 encoded image
  };

  if (expiresAt) {
    payload.expiresAt = expiresAt;
  }

  const response = await client.post('/documents', payload);
  return response.data;
}

// Trigger Identity Verification
export async function triggerVerification(email: string): Promise<any> {
  const client = createClient();
  const userLocator = getUserLocator(email);
  const response = await client.put(`/users/${userLocator}/identity-verification`);
  return response.data;
}

// Get Verification Status
export async function getVerificationStatus(email: string): Promise<any> {
  const client = createClient();
  const userLocator = getUserLocator(email);
  const response = await client.get(`/users/${userLocator}/identity-verification`);
  return response.data;
}

// Get User
export async function getUser(email: string): Promise<any> {
  const client = createClient();
  const userLocator = getUserLocator(email);
  const response = await client.get(`/users/${userLocator}`);
  return response.data;
}

// Export all functions as a namespace for backwards compatibility
export const crossmintService = {
  acceptPrivacyPolicy,
  upsertUser,
  uploadDocument,
  triggerVerification,
  getVerificationStatus,
  getUser,
};
