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

// Get wallet transactions from Crossmint
router.get('/transactions/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;
    const apiUrl = process.env.CROSSMINT_API_URL || 'https://staging.crossmint.com/api/2025-06-09';
    const apiKey = process.env.CROSSMINT_SERVER_API_KEY || '';

    const axios = require('axios');
    const response = await axios.get(
      `${apiUrl}/wallets/${walletAddress}/transactions`,
      {
        headers: { 'X-API-KEY': apiKey },
        timeout: 15000,
      }
    );
    res.json({ success: true, transactions: response.data || [] });
  } catch (error: any) {
    console.error('Transactions fetch error:', error.response?.data || error.message);
    res.json({ success: true, transactions: [] });
  }
});

// Get wallet balance from Crossmint
router.get('/balance/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;
    const apiUrl = process.env.CROSSMINT_API_URL || 'https://staging.crossmint.com/api/2025-06-09';
    const apiKey = process.env.CROSSMINT_SERVER_API_KEY || '';

    const axios = require('axios');
    const response = await axios.get(
      `${apiUrl}/wallets/${walletAddress}/balances`,
      {
        headers: { 'X-API-KEY': apiKey },
        timeout: 15000,
      }
    );
    const balances = response.data || [];
    // Find USDXM or any stablecoin balance
    let usdBalance = '0.00';
    if (Array.isArray(balances)) {
      const usdxm = balances.find((b: any) =>
        b.token?.toLowerCase() === 'usdxm' ||
        b.currency?.toLowerCase() === 'usdxm' ||
        b.symbol?.toLowerCase() === 'usdxm'
      );
      if (usdxm) {
        usdBalance = usdxm.balance || usdxm.amount || '0.00';
      } else if (balances.length > 0) {
        // Take first balance if no USDXM found
        usdBalance = balances[0].balance || balances[0].amount || '0.00';
      }
    }
    res.json({ success: true, balance: usdBalance, raw: balances });
  } catch (error: any) {
    console.error('Balance fetch error:', error.response?.data || error.message);
    res.json({ success: true, balance: '0.00', raw: [] });
  }
});

export default router;
