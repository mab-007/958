// src/routes/wallet.ts
// Wallet API Routes

import { Router, Request, Response } from 'express';
import { User } from '../models/User';
import { Wallet } from '../models/Wallet';
import { Transaction } from '../models/Transaction';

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
      `${apiUrl}/wallets/${walletAddress}/balances?tokens=usdxm`,
      {
        headers: { 'X-API-KEY': apiKey },
        timeout: 15000,
      }
    );
    const balances = response.data || [];
    let usdBalance = '0.00';
    if (Array.isArray(balances) && balances.length > 0) {
      // Find the base-sepolia chain balance specifically
      const usdxm = balances[0];
      const baseBalance = usdxm?.chains?.['base-sepolia']?.amount;
      if (baseBalance) {
        usdBalance = baseBalance;
      } else if (usdxm?.amount) {
        usdBalance = usdxm.amount;
      }
    }
    res.json({ success: true, balance: usdBalance, raw: balances });
  } catch (error: any) {
    console.error('Balance fetch error:', error.response?.data || error.message);
    res.json({ success: true, balance: '0.00', raw: [] });
  }
});

// Record a transaction (add money / transfer)
router.post('/tx', async (req: Request, res: Response) => {
  try {
    const { email, type, amount, description, recipientAddress, txHash, status } = req.body;
    if (!email || !type || amount === undefined) {
      return res.status(400).json({ error: 'email, type, and amount are required' });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const tx = new Transaction({
      userId: user._id,
      email,
      type,
      amount,
      currency: 'USD',
      description: description || (type === 'add_money' ? 'Added funds' : 'Transfer'),
      recipientAddress,
      txHash,
      status: status || 'completed',
    });
    await tx.save();
    res.json({ success: true, transaction: tx });
  } catch (error) {
    console.error('Error recording tx:', error);
    res.status(500).json({ error: 'Failed to record transaction' });
  }
});

// Get user transactions
router.get('/tx/:email', async (req: Request, res: Response) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const transactions = await Transaction.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, transactions });
  } catch (error) {
    console.error('Error getting tx:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

export default router;
