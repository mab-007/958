// src/routes/cards.ts
// Card & Preference API Routes

import { Router, Request, Response } from 'express';
import { User } from '../models/User';
import { Card } from '../models/Card';
import { Preference } from '../models/Preference';
import axios from 'axios';

const router = Router();

// === CARDS ===

// Get all cards for user
router.get('/:email', async (req: Request, res: Response) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const cards = await Card.find({ userId: user._id, isActive: true }).sort({ createdAt: -1 });
    res.json({ success: true, cards });
  } catch (error) {
    console.error('Error getting cards:', error);
    res.status(500).json({ error: 'Failed to get cards' });
  }
});

// Add a card (mocked - stores card info locally)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { email, last4, brand, nickname } = req.body;
    if (!email || !last4) {
      return res.status(400).json({ error: 'Email and last4 are required' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const card = new Card({
      userId: user._id,
      email,
      last4,
      brand: brand || 'Visa',
      nickname: nickname || `Card ending ${last4}`,
      isActive: true,
    });
    await card.save();

    res.json({ success: true, card });
  } catch (error) {
    console.error('Error adding card:', error);
    res.status(500).json({ error: 'Failed to add card' });
  }
});

// Delete (deactivate) a card
router.delete('/:cardId', async (req: Request, res: Response) => {
  try {
    const card = await Card.findByIdAndUpdate(
      req.params.cardId,
      { isActive: false },
      { new: true }
    );
    if (!card) return res.status(404).json({ error: 'Card not found' });
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting card:', error);
    res.status(500).json({ error: 'Failed to delete card' });
  }
});

// === PREFERENCES ===

// Get all preferences for user
router.get('/preferences/:email', async (req: Request, res: Response) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const preferences = await Preference.find({ userId: user._id }).sort({ createdAt: -1 });
    res.json({ success: true, preferences });
  } catch (error) {
    console.error('Error getting preferences:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

// Create a preference
router.post('/preferences', async (req: Request, res: Response) => {
  try {
    const { email, merchantName, maxAmount, period, isEnabled } = req.body;
    if (!email || !merchantName || maxAmount === undefined) {
      return res.status(400).json({ error: 'Email, merchantName, and maxAmount are required' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const preference = new Preference({
      userId: user._id,
      email,
      merchantName,
      maxAmount,
      period: period || 'monthly',
      isEnabled: isEnabled !== undefined ? isEnabled : true,
    });
    await preference.save();

    res.json({ success: true, preference });
  } catch (error) {
    console.error('Error creating preference:', error);
    res.status(500).json({ error: 'Failed to create preference' });
  }
});

// Update a preference
router.put('/preferences/:prefId', async (req: Request, res: Response) => {
  try {
    const { maxAmount, period, isEnabled, merchantName } = req.body;
    const updates: any = {};
    if (maxAmount !== undefined) updates.maxAmount = maxAmount;
    if (period) updates.period = period;
    if (isEnabled !== undefined) updates.isEnabled = isEnabled;
    if (merchantName) updates.merchantName = merchantName;

    const preference = await Preference.findByIdAndUpdate(
      req.params.prefId,
      updates,
      { new: true }
    );
    if (!preference) return res.status(404).json({ error: 'Preference not found' });
    res.json({ success: true, preference });
  } catch (error) {
    console.error('Error updating preference:', error);
    res.status(500).json({ error: 'Failed to update preference' });
  }
});

// Delete a preference
router.delete('/preferences/:prefId', async (req: Request, res: Response) => {
  try {
    const preference = await Preference.findByIdAndDelete(req.params.prefId);
    if (!preference) return res.status(404).json({ error: 'Preference not found' });
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting preference:', error);
    res.status(500).json({ error: 'Failed to delete preference' });
  }
});

// === CHAT PROXY ===

// Proxy chat requests to Python AI service
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const response = await axios.post('http://localhost:8002/chat', req.body, {
      timeout: 60000,
    });
    res.json(response.data);
  } catch (error: any) {
    console.error('Chat proxy error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Chat service unavailable' });
  }
});

export default router;
