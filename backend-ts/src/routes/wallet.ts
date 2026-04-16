// src/routes/wallet.ts
// Wallet API Routes

import { Router, Request, Response } from 'express';
import { User } from '../models/User';
import { Wallet } from '../models/Wallet';

const router = Router();

// Save wallet info after Crossmint wallet creation
router.post('/save', async (req: Request, res: Response) => {
  try {
    const { email, walletAddress, chain } = req.body;

    if (!email || !walletAddress || !chain) {
      return res.status(400).json({ error: 'Email, wallet address, and chain are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Upsert wallet - update if exists, create if not
    const wallet = await Wallet.findOneAndUpdate(
      { userId: user._id },
      {
        email,
        walletAddress,
        chain,
        walletType: 'crossmint',
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      wallet: {
        id: wallet._id,
        walletAddress: wallet.walletAddress,
        chain: wallet.chain,
        walletType: wallet.walletType,
      },
    });
  } catch (error) {
    console.error('Error saving wallet:', error);
    res.status(500).json({ error: 'Failed to save wallet' });
  }
});

// Get wallet by user email
router.get('/:email', async (req: Request, res: Response) => {
  try {
    const { email } = req.params;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const wallet = await Wallet.findOne({ userId: user._id });
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    res.json({
      success: true,
      wallet: {
        id: wallet._id,
        walletAddress: wallet.walletAddress,
        chain: wallet.chain,
        walletType: wallet.walletType,
        createdAt: wallet.createdAt,
      },
    });
  } catch (error) {
    console.error('Error getting wallet:', error);
    res.status(500).json({ error: 'Failed to get wallet' });
  }
});

export default router;
