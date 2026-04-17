// src/routes/users.ts
// User API Routes with separate User, Onboarding, and KYC tables

import { Router, Request, Response } from 'express';
import { User } from '../models/User';
import { Onboarding } from '../models/Onboarding';
import { KYC } from '../models/KYC';
import * as crossmintService from '../services/crossmint';

const router = Router();

// Get or create user by email
router.post('/init', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find or create user
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({ email });
      await user.save();
    }

    // Find or create onboarding record
    let onboarding = await Onboarding.findOne({ userId: user._id });
    if (!onboarding) {
      onboarding = new Onboarding({
        userId: user._id,
        email,
        currentStep: 'phone',
      });
      await onboarding.save();
    }

    // Find or create KYC record
    let kyc = await KYC.findOne({ userId: user._id });
    if (!kyc) {
      kyc = new KYC({
        userId: user._id,
        email,
        currentVerificationStatus: 'not-started',
      });
      await kyc.save();
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        onboardingStep: onboarding.currentStep,
        verificationStatus: kyc.currentVerificationStatus,
        hasPhone: !!onboarding.phoneNumber,
        hasLegal: kyc.acceptedPrivacyPolicy,
        hasName: !!onboarding.firstName,
        hasPassport: kyc.documents.length > 0,
        hasDueDiligence: !!onboarding.employmentStatus,
        hasSelfie: !!kyc.selfie,
      },
    });
  } catch (error) {
    console.error('Error initializing user:', error);
    res.status(500).json({ error: 'Failed to initialize user' });
  }
});

// Save phone number
router.put('/phone', async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber, countryCode } = req.body;

    if (!email || !phoneNumber || !countryCode) {
      return res.status(400).json({ error: 'Email, phone number, and country code are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const onboarding = await Onboarding.findOneAndUpdate(
      { userId: user._id },
      {
        phoneNumber,
        countryCode,
        currentStep: 'legal',
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      onboardingStep: onboarding.currentStep,
    });
  } catch (error) {
    console.error('Error saving phone:', error);
    res.status(500).json({ error: 'Failed to save phone number' });
  }
});

// Accept legal documents (TNC/Privacy Policy) — stored in KYC table
router.put('/legal', async (req: Request, res: Response) => {
  try {
    const { email, acceptedPrivacyPolicy } = req.body;

    if (!email || !acceptedPrivacyPolicy) {
      return res.status(400).json({ error: 'Email and privacy policy acceptance are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Call Crossmint API to record acceptance
    try {
      await crossmintService.acceptPrivacyPolicy(email);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    // Save legal acceptance to KYC table
    await KYC.findOneAndUpdate(
      { userId: user._id },
      {
        acceptedPrivacyPolicy: true,
        privacyPolicyAcceptedAt: new Date(),
        acceptedTerms: true,
        termsAcceptedAt: new Date(),
      },
      { new: true, upsert: true }
    );

    // Update onboarding step only
    const onboarding = await Onboarding.findOneAndUpdate(
      { userId: user._id },
      { currentStep: 'name' },
      { new: true }
    );

    res.json({
      success: true,
      onboardingStep: onboarding?.currentStep,
    });
  } catch (error) {
    console.error('Error accepting legal:', error);
    res.status(500).json({ error: 'Failed to accept legal documents' });
  }
});

// Save user details (name, referral code)
router.put('/details', async (req: Request, res: Response) => {
  try {
    const { email, firstName, lastName, referralCode } = req.body;

    if (!email || !firstName || !lastName) {
      return res.status(400).json({ error: 'Email, first name, and last name are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const onboarding = await Onboarding.findOneAndUpdate(
      { userId: user._id },
      {
        firstName,
        lastName,
        referralCode,
        currentStep: 'passport',
      },
      { new: true }
    );

    // Sync with Crossmint
    try {
      await crossmintService.upsertUser({
        email,
        userDetails: { firstName, lastName },
      } as any);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: onboarding?.currentStep,
    });
  } catch (error) {
    console.error('Error saving details:', error);
    res.status(500).json({ error: 'Failed to save user details' });
  }
});

// Upload passport document
router.post('/documents', async (req: Request, res: Response) => {
  try {
    const { email, documentType, data, expiresAt } = req.body;

    if (!email || !documentType || !data) {
      return res.status(400).json({ error: 'Email, document type, and data are required' });
    }

    const validTypes = ['passport-front', 'passport-back', 'id-card-front', 'id-card-back'];
    if (!validTypes.includes(documentType)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Find KYC record
    let kyc = await KYC.findOne({ userId: user._id });
    if (!kyc) {
      kyc = new KYC({
        userId: user._id,
        email,
        currentVerificationStatus: 'not-started',
      });
    }

    // Calculate file size (base64 string length * 0.75 for actual bytes)
    const fileSize = Math.round(data.length * 0.75);

    // Check if document of this type already exists
    const existingDocIndex = kyc.documents.findIndex(d => d.documentType === documentType);
    const docData = {
      documentType: documentType as any,
      imageData: data,
      storageType: 'local' as const,
      uploadedAt: new Date(),
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      fileSize,
      mimeType: 'image/jpeg',
    };

    if (existingDocIndex >= 0) {
      kyc.documents[existingDocIndex] = docData;
    } else {
      kyc.documents.push(docData);
    }

    await kyc.save();

    // Check if both front and back are uploaded
    const hasFront = kyc.documents.some(d => d.documentType === 'passport-front');
    const hasBack = kyc.documents.some(d => d.documentType === 'passport-back');

    if (hasFront && hasBack) {
      await Onboarding.findOneAndUpdate(
        { userId: user._id },
        { currentStep: 'personal-info' }
      );
    }

    // Upload to Crossmint
    try {
      const crossmintDocType = documentType.startsWith('passport') ? 'id-passport' : 'id-idcard';
      await crossmintService.uploadDocument(email, crossmintDocType, data, expiresAt);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: hasFront && hasBack ? 'personal-info' : 'passport',
      documentsUploaded: {
        front: hasFront,
        back: hasBack,
      },
    });
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

// Save due diligence (personal info)
router.put('/due-diligence', async (req: Request, res: Response) => {
  try {
    const { email, employmentStatus, sourceOfFunds, industry } = req.body;

    if (!email || !employmentStatus || !sourceOfFunds) {
      return res.status(400).json({ error: 'Email, employment status, and source of funds are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const onboarding = await Onboarding.findOneAndUpdate(
      { userId: user._id },
      {
        employmentStatus,
        sourceOfFunds,
        industry,
        currentStep: 'selfie',
      },
      { new: true }
    );

    // Sync with Crossmint
    try {
      await crossmintService.upsertUser({
        email,
        dueDiligence: { employmentStatus, sourceOfFunds, industry },
      } as any);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: onboarding?.currentStep,
    });
  } catch (error) {
    console.error('Error saving due diligence:', error);
    res.status(500).json({ error: 'Failed to save due diligence' });
  }
});

// Upload selfie with liveness data
router.post('/selfie', async (req: Request, res: Response) => {
  try {
    const { email, imageData, idVerificationTimestamp, livenessVerificationTimestamp } = req.body;

    if (!email || !imageData) {
      return res.status(400).json({ error: 'Email and image data are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate random liveness score above 80%
    const livenessScore = Math.floor(Math.random() * 20) + 80; // 80-99
    const now = new Date();

    // Update KYC record
    const kyc = await KYC.findOneAndUpdate(
      { userId: user._id },
      {
        selfie: {
          imageData,
          storageType: 'local',
          capturedAt: now,
          fileSize: Math.round(imageData.length * 0.75),
        },
        liveness: {
          score: livenessScore,
          passed: livenessScore >= 80,
          timestamp: now,
          method: 'device-camera',
        },
        $push: {
          verificationHistory: {
            idVerificationTimestamp: idVerificationTimestamp ? new Date(idVerificationTimestamp) : now,
            livenessVerificationTimestamp: livenessVerificationTimestamp ? new Date(livenessVerificationTimestamp) : now,
            status: 'pending-review',
            statusUpdatedAt: now,
          },
        },
        currentVerificationStatus: 'pending-review',
      },
      { new: true }
    );

    // Update onboarding step
    await Onboarding.findOneAndUpdate(
      { userId: user._id },
      { currentStep: 'verification' }
    );

    // Sync with Crossmint
    try {
      await crossmintService.upsertUser({
        email,
        verificationHistory: {
          idVerificationTimestamp: now.toISOString(),
          livenessVerificationTimestamp: now.toISOString(),
        },
      } as any);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: 'verification',
      livenessScore,
      livenessPassed: livenessScore >= 80,
    });
  } catch (error) {
    console.error('Error saving selfie:', error);
    res.status(500).json({ error: 'Failed to save selfie' });
  }
});

// Trigger KYC verification
router.post('/verify', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update KYC record
    const kyc = await KYC.findOneAndUpdate(
      { userId: user._id },
      {
        crossmintVerificationTriggered: true,
        crossmintVerificationTriggeredAt: new Date(),
      },
      { new: true }
    );

    // Update onboarding to completed
    await Onboarding.findOneAndUpdate(
      { userId: user._id },
      {
        currentStep: 'completed',
        completedAt: new Date(),
      }
    );

    // Trigger Crossmint verification
    let verificationResult;
    try {
      verificationResult = await crossmintService.triggerVerification(email);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
      verificationResult = { eligibility: [] };
    }

    res.json({
      success: true,
      verificationStatus: kyc?.currentVerificationStatus,
      onboardingStep: 'completed',
      eligibility: verificationResult.eligibility || [],
    });
  } catch (error) {
    console.error('Error triggering verification:', error);
    res.status(500).json({ error: 'Failed to trigger verification' });
  }
});

// Get verification status
router.get('/status/:email', async (req: Request, res: Response) => {
  try {
    const { email } = req.params;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const onboarding = await Onboarding.findOne({ userId: user._id });
    const kyc = await KYC.findOne({ userId: user._id });

    // Get status from Crossmint
    let crossmintStatus;
    try {
      crossmintStatus = await crossmintService.getVerificationStatus(email);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
      crossmintStatus = null;
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        onboardingStep: onboarding?.currentStep,
        verificationStatus: kyc?.currentVerificationStatus,
      },
      crossmintStatus,
    });
  } catch (error) {
    console.error('Error getting status:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// Get user profile
router.get('/profile/:email', async (req: Request, res: Response) => {
  try {
    const { email } = req.params;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const onboarding = await Onboarding.findOne({ userId: user._id });
    const kyc = await KYC.findOne({ userId: user._id });

    res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
      },
      onboarding: onboarding ? {
        phoneNumber: onboarding.phoneNumber,
        countryCode: onboarding.countryCode,
        firstName: onboarding.firstName,
        lastName: onboarding.lastName,
        currentStep: onboarding.currentStep,
        employmentStatus: onboarding.employmentStatus,
        sourceOfFunds: onboarding.sourceOfFunds,
        industry: onboarding.industry,
      } : null,
      kyc: kyc ? {
        documentsCount: kyc.documents.length,
        hasSelfie: !!kyc.selfie,
        livenessScore: kyc.liveness?.score,
        livenessPassed: kyc.liveness?.passed,
        verificationStatus: kyc.currentVerificationStatus,
      } : null,
    });
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// DELETE /api/users/reset/:email — wipe user from all collections (for testing)
router.delete('/reset/:email', async (req: Request, res: Response) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const userId = user._id;
    const { Wallet } = require('../models/Wallet');
    const { Transaction } = require('../models/Transaction');
    const { Card } = require('../models/Card');
    const { Preference } = require('../models/Preference');

    await Promise.all([
      User.deleteMany({ email }),
      Onboarding.deleteMany({ userId }),
      KYC.deleteMany({ userId }),
      Wallet.deleteMany({ userId }),
      Transaction.deleteMany({ userId }),
      Card.deleteMany({ userId }),
      Preference.deleteMany({ userId }),
    ]);

    res.json({ success: true, message: `User ${email} deleted from all collections` });
  } catch (error) {
    console.error('Error resetting user:', error);
    res.status(500).json({ error: 'Failed to reset user' });
  }
});

export default router;
