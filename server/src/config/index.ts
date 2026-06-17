import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
  },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
  },

  uploads: {
    maxFileSizeBytes: 10 * 1024 * 1024,
    allowedMimeTypes: ['application/pdf', 'text/plain'],
  },

  plans: {
    free: { maxCourses: 1, maxGenerations: 10 },
    paid: { maxCourses: 10, maxGenerations: 9999 },
  },

  paddle: {
    apiKey: process.env.PADDLE_API_KEY || '',
    notificationSecret: process.env.PADDLE_NOTIFICATION_SECRET || '',
    priceId: process.env.PADDLE_PRICE_ID || '',
    environment: (process.env.PADDLE_ENVIRONMENT || 'sandbox') as 'sandbox' | 'production',
    clientToken: 'live_7d458ac85ead8e54c9d36d4b275',
  },
};
