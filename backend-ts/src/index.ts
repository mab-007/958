// src/index.ts
// 958 Neo Bank Backend Server

// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import userRoutes from './routes/users';
import walletRoutes from './routes/wallet';
import cardsRoutes from './routes/cards';

const app = express();
const PORT = process.env.PORT || 8001;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'neobank_958';

// Log to verify environment variables are loaded
console.log('Crossmint API Key loaded:', process.env.CROSSMINT_SERVER_API_KEY ? 'Yes' : 'No');
console.log('MongoDB URL:', MONGO_URL.includes('mongodb.net') ? 'Atlas' : 'Local');

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increased limit for base64 images
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/users', userRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/cards', cardsRoutes);

// Connect to MongoDB and start server
const mongoUri = MONGO_URL.includes('mongodb.net') ? MONGO_URL : `${MONGO_URL}/${DB_NAME}`;
mongoose
  .connect(mongoUri)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  });

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});
