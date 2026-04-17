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
        cachedBalance: wallet.cachedBalance || '0',
      },
    });

    // Background: sync balance from Crossmint on first save
    syncBalanceFromCrossmint(walletAddress).catch(() => {});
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

// Get wallet balance — returns cached balance from DB (instant)
// Background: syncs with Crossmint if cache is stale (>60s)
router.get('/balance/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;
    const wallet = await Wallet.findOne({ walletAddress });

    if (!wallet) return res.json({ success: true, balance: '0.00' });

    // Return cached balance immediately
    const cachedBal = wallet.cachedBalance || '0';

    // Background sync if cache is older than 10s (more aggressive sync)
    const staleMs = Date.now() - (wallet.balanceUpdatedAt?.getTime() || 0);
    if (staleMs > 10000) {
      // Fire and forget — don't await
      syncBalanceFromCrossmint(walletAddress).catch(() => {});
    }

    res.json({ success: true, balance: cachedBal });
  } catch (error: any) {
    console.error('Balance fetch error:', error.message);
    res.json({ success: true, balance: '0.00' });
  }
});

// Force sync balance from Crossmint (called manually or after actions)
router.post('/balance/sync/:walletAddress', async (req: Request, res: Response) => {
  try {
    const bal = await syncBalanceFromCrossmint(req.params.walletAddress);
    res.json({ success: true, balance: bal });
  } catch {
    res.json({ success: true, balance: '0.00' });
  }
});

// Helper: sync balance from Crossmint API and update cache
async function syncBalanceFromCrossmint(walletAddress: string): Promise<string> {
  const apiUrl = process.env.CROSSMINT_API_URL || 'https://staging.crossmint.com/api/2025-06-09';
  const apiKey = process.env.CROSSMINT_SERVER_API_KEY || '';
  const axios = require('axios');

  const response = await axios.get(
    `${apiUrl}/wallets/${walletAddress}/balances?tokens=usdxm`,
    { headers: { 'X-API-KEY': apiKey }, timeout: 15000 }
  );
  const balances = response.data || [];
  let usdBalance = '0';
  if (Array.isArray(balances) && balances.length > 0) {
    const usdxm = balances[0];
    const baseBalance = usdxm?.chains?.['base-sepolia']?.amount;
    usdBalance = baseBalance || usdxm?.amount || '0';
  }

  await Wallet.findOneAndUpdate(
    { walletAddress },
    { cachedBalance: usdBalance, balanceUpdatedAt: new Date() }
  );
  return usdBalance;
}

// Record a transaction + sync real balance from Crossmint
router.post('/tx', async (req: Request, res: Response) => {
  try {
    const { email, type, amount, description, recipientAddress, txHash, status } = req.body;
    if (!email || !type || amount === undefined) {
      return res.status(400).json({ error: 'email, type, and amount are required' });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const tx = new Transaction({
      userId: user._id, email, type, amount,
      currency: 'USD',
      description: description || (type === 'add_money' ? 'Added funds' : 'Transfer'),
      recipientAddress, txHash,
      status: status || 'completed',
    });
    await tx.save();

    // Sync real balance from Crossmint after a short delay (blockchain confirmation)
    const wallet = await Wallet.findOne({ userId: user._id });
    if (wallet?.walletAddress) {
      // Immediate optimistic update for instant UI feedback
      const currentBal = parseFloat(wallet.cachedBalance || '0');
      let optimistic = currentBal;
      if (type === 'add_money') optimistic = currentBal + parseFloat(amount);
      else if (type === 'transfer_out') optimistic = Math.max(0, currentBal - parseFloat(amount));
      await Wallet.findOneAndUpdate(
        { userId: user._id },
        { cachedBalance: optimistic.toString(), balanceUpdatedAt: new Date() }
      );

      // Then sync real balance from Crossmint after 3s delay
      setTimeout(async () => {
        try { await syncBalanceFromCrossmint(wallet.walletAddress); }
        catch (e) { console.error('Background sync error:', e); }
      }, 3000);
    }

    res.json({ success: true, transaction: tx });

    // If transfer_out: also record incoming tx for recipient + sync their balance
    if (type === 'transfer_out' && recipientAddress) {
      setTimeout(async () => {
        try {
          const recipientWallet = await Wallet.findOne({ walletAddress: recipientAddress });
          if (recipientWallet) {
            // Record incoming transaction for recipient
            const incomingTx = new Transaction({
              userId: recipientWallet.userId,
              email: recipientWallet.email,
              type: 'transfer_in',
              amount: parseFloat(amount),
              currency: 'USD',
              description: `Received $${parseFloat(amount).toFixed(2)} from ${wallet?.walletAddress?.slice(0,6)}...${wallet?.walletAddress?.slice(-4) || ''}`,
              recipientAddress: wallet?.walletAddress || '',
              txHash,
              status: 'completed',
            });
            await incomingTx.save();

            // Sync recipient balance from Crossmint
            await syncBalanceFromCrossmint(recipientAddress);
          }
        } catch (e) { console.error('Recipient sync error:', e); }
      }, 3000);
    }
  } catch (error) {
    console.error('Error recording tx:', error);
    res.status(500).json({ error: 'Failed to record transaction' });
  }
});

// Get recent recipient addresses from transactions (MUST be before /tx/:email)
router.get('/tx/recipients/:email', async (req: Request, res: Response) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const txs = await Transaction.find({
      userId: user._id,
      type: 'transfer_out',
      recipientAddress: { $exists: true, $ne: '' },
    }).sort({ createdAt: -1 }).limit(20);

    const seen = new Set<string>();
    const recipients = txs
      .filter(tx => {
        if (!tx.recipientAddress || seen.has(tx.recipientAddress)) return false;
        seen.add(tx.recipientAddress);
        return true;
      })
      .map(tx => ({
        address: tx.recipientAddress,
        lastSent: tx.createdAt,
        lastAmount: tx.amount,
      }));

    res.json({ success: true, recipients });
  } catch (error) {
    console.error('Error getting recipients:', error);
    res.json({ success: true, recipients: [] });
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
