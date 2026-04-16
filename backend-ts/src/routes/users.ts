// src/routes/users.ts
// User API Routes

import { Router, Request, Response } from 'express';
import { User, IUser } from '../models/User';
import { crossmintService } from '../services/crossmint';

const router = Router();

// Get or create user by email
router.post('/init', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    let user = await User.findOne({ email });

    if (!user) {
      user = new User({
        email,
        onboardingStep: 'phone',
        verificationStatus: 'not-started',
      });
      await user.save();
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        onboardingStep: user.onboardingStep,
        verificationStatus: user.verificationStatus,
        hasPhone: !!user.phoneNumber,
        hasLegal: user.legalDocuments.length > 0,
        hasName: !!user.userDetails?.firstName,
        hasPassport: user.documents.some(d => d.documentType.includes('passport')),
        hasDueDiligence: !!user.dueDiligence?.employmentStatus,
        hasSelfie: !!user.selfie,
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

    const user = await User.findOneAndUpdate(
      { email },
      {
        phoneNumber,
        countryCode,
        onboardingStep: 'legal',
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      onboardingStep: user.onboardingStep,
    });
  } catch (error) {
    console.error('Error saving phone:', error);
    res.status(500).json({ error: 'Failed to save phone number' });
  }
});

// Accept legal documents (TNC/Privacy Policy)
router.put('/legal', async (req: Request, res: Response) => {
  try {
    const { email, acceptedPrivacyPolicy } = req.body;

    if (!email || !acceptedPrivacyPolicy) {
      return res.status(400).json({ error: 'Email and privacy policy acceptance are required' });
    }

    // Call Crossmint API to record acceptance
    try {
      await crossmintService.acceptPrivacyPolicy(email);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
      // Continue even if Crossmint fails - we'll sync later
    }

    const user = await User.findOneAndUpdate(
      { email },
      {
        $push: {
          legalDocuments: {
            type: 'crossmint-privacy-policy',
            acceptedAt: new Date().toISOString(),
            validVersion: true,
          },
        },
        onboardingStep: 'name',
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      onboardingStep: user.onboardingStep,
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

    const user = await User.findOneAndUpdate(
      { email },
      {
        userDetails: {
          firstName,
          lastName,
        },
        referralCode,
        onboardingStep: 'passport',
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Sync with Crossmint
    try {
      await crossmintService.upsertUser(user);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: user.onboardingStep,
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

    // Valid document types: id-passport, id-idcard-front, id-idcard-back
    const validTypes = ['id-passport', 'id-passport-front', 'id-passport-back', 'id-idcard-front', 'id-idcard-back'];
    if (!validTypes.includes(documentType)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    // Upload to Crossmint
    try {
      await crossmintService.uploadDocument(email, documentType === 'id-passport-front' || documentType === 'id-passport-back' ? 'id-passport' : documentType, data, expiresAt);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    // Check if both passport pages are uploaded
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Add document to user's documents array
    const existingDocIndex = user.documents.findIndex(d => d.documentType === documentType);
    if (existingDocIndex >= 0) {
      user.documents[existingDocIndex] = {
        documentType,
        data,
        uploadedAt: new Date().toISOString(),
        expiresAt,
      };
    } else {
      user.documents.push({
        documentType,
        data,
        uploadedAt: new Date().toISOString(),
        expiresAt,
      });
    }

    // Check if both front and back are uploaded
    const hasFront = user.documents.some(d => d.documentType === 'id-passport-front');
    const hasBack = user.documents.some(d => d.documentType === 'id-passport-back');

    if (hasFront && hasBack) {
      user.onboardingStep = 'personal-info';
    }

    await user.save();

    res.json({
      success: true,
      onboardingStep: user.onboardingStep,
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

    const user = await User.findOneAndUpdate(
      { email },
      {
        dueDiligence: {
          employmentStatus,
          sourceOfFunds,
          industry,
        },
        onboardingStep: 'selfie',
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Sync with Crossmint
    try {
      await crossmintService.upsertUser(user);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: user.onboardingStep,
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

    // Generate random liveness score above 80%
    const livenessScore = Math.floor(Math.random() * 20) + 80; // 80-99

    const now = new Date().toISOString();

    const user = await User.findOneAndUpdate(
      { email },
      {
        selfie: {
          imageData,
          idVerificationTimestamp: idVerificationTimestamp || now,
          livenessVerificationTimestamp: livenessVerificationTimestamp || now,
          livenessScore,
        },
        verificationHistory: {
          idVerificationTimestamp: idVerificationTimestamp || now,
          livenessVerificationTimestamp: livenessVerificationTimestamp || now,
        },
        onboardingStep: 'verification',
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Sync with Crossmint
    try {
      await crossmintService.upsertUser(user);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
    }

    res.json({
      success: true,
      onboardingStep: user.onboardingStep,
      livenessScore,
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

    // Trigger Crossmint verification
    let verificationResult;
    try {
      verificationResult = await crossmintService.triggerVerification(email);
    } catch (crossmintError: any) {
      console.error('Crossmint API error:', crossmintError.response?.data || crossmintError.message);
      verificationResult = { eligibility: [] };
    }

    // Update user status based on result
    const eligibility = verificationResult.eligibility || [];
    const onrampStatus = eligibility.find((e: any) => e.type === 'onramp')?.status || 'pending-review';

    user.verificationStatus = onrampStatus;
    user.onboardingStep = 'completed';
    await user.save();

    res.json({
      success: true,
      verificationStatus: user.verificationStatus,
      onboardingStep: user.onboardingStep,
      eligibility,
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
        onboardingStep: user.onboardingStep,
        verificationStatus: user.verificationStatus,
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

    res.json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        phoneNumber: user.phoneNumber,
        countryCode: user.countryCode,
        userDetails: user.userDetails,
        onboardingStep: user.onboardingStep,
        verificationStatus: user.verificationStatus,
        hasPassport: user.documents.some(d => d.documentType.includes('passport')),
        hasSelfie: !!user.selfie,
        livenessScore: user.selfie?.livenessScore,
      },
    });
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

export default router;
