// src/services/crossmint.ts
// Crossmint API Integration Service

import axios, { AxiosInstance } from 'axios';
import { IUser } from '../models/User';

const CROSSMINT_API_URL = process.env.CROSSMINT_API_URL || 'https://staging.crossmint.com/api/2025-06-09';
const CROSSMINT_SERVER_API_KEY = process.env.CROSSMINT_SERVER_API_KEY || '';

class CrossmintService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: CROSSMINT_API_URL,
      headers: {
        'X-API-KEY': CROSSMINT_SERVER_API_KEY,
        'Content-Type': 'application/json',
      },
    });
  }

  // Create user locator from email
  private getUserLocator(email: string): string {
    // Use email-based locator
    return `email:${email}`;
  }

  // Accept Privacy Policy
  async acceptPrivacyPolicy(email: string): Promise<any> {
    const userLocator = this.getUserLocator(email);
    const response = await this.client.put(`/users/${userLocator}/legal-documents`, {
      type: 'crossmint-privacy-policy',
      acceptedAt: new Date().toISOString(),
    });
    return response.data;
  }

  // Create or Update User
  async upsertUser(user: IUser): Promise<any> {
    const userLocator = this.getUserLocator(user.email);
    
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
    if (user.kycData) {
      payload.kycData = {
        email: user.email,
        phoneNumber: user.phoneNumber ? `${user.countryCode}${user.phoneNumber}` : undefined,
        addressOfResidence: user.kycData.addressOfResidence,
        identityDocument: user.kycData.identityDocument,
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

    const response = await this.client.put(`/users/${userLocator}`, payload);
    return response.data;
  }

  // Upload Document
  async uploadDocument(
    email: string,
    documentType: string,
    data: string,
    expiresAt?: string
  ): Promise<any> {
    const userLocator = this.getUserLocator(email);
    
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

    const response = await this.client.post('/documents', payload);
    return response.data;
  }

  // Trigger Identity Verification
  async triggerVerification(email: string): Promise<any> {
    const userLocator = this.getUserLocator(email);
    const response = await this.client.put(`/users/${userLocator}/identity-verification`);
    return response.data;
  }

  // Get Verification Status
  async getVerificationStatus(email: string): Promise<any> {
    const userLocator = this.getUserLocator(email);
    const response = await this.client.get(`/users/${userLocator}/identity-verification`);
    return response.data;
  }

  // Get User
  async getUser(email: string): Promise<any> {
    const userLocator = this.getUserLocator(email);
    const response = await this.client.get(`/users/${userLocator}`);
    return response.data;
  }
}

export const crossmintService = new CrossmintService();
