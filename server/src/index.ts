import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import * as functionsV1 from 'firebase-functions/v1';
import { config } from './config';

// Initialize Firebase Admin (must be first)
import './firebase/admin';

import authRoutes from './routes/auth';
import courseRoutes from './routes/courses';
import materialsRoutes from './routes/materials';
import studyRoutes from './routes/study';
import examRoutes from './routes/exam';
import paymentRoutes from './routes/payments';

const app = express();

app.use(helmet());
app.use(cors({ origin: config.frontendUrl, credentials: true }));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
}));

// Stricter limiter on AI-heavy endpoints
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many requests. Please slow down.' },
});

// Paddle webhook needs raw body — must be registered BEFORE express.json()
app.use('/api/payments/webhook', express.raw({ type: '*/*' }));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/courses', materialsRoutes);
app.use('/api/courses', aiLimiter, studyRoutes);
app.use('/api/courses', aiLimiter, examRoutes);
app.use('/api/payments', paymentRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', env: config.nodeEnv, timestamp: new Date().toISOString() } });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Only listen when run directly (local dev). When loaded by Firebase CLI or Cloud Functions, skip.
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`\n🚀 Server: http://localhost:${config.port}`);
    console.log(`   AI model : ${config.anthropic.model}`);
    console.log(`   Firebase : ${config.storageBucket}\n`);
  });
}

// Firebase Cloud Function export (1st gen — no Cloud Run permissions needed)
export const api = functionsV1
  .runWith({ timeoutSeconds: 300, memory: '512MB' })
  .https.onRequest(app);
