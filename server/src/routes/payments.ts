import { Router } from 'express';
import { Paddle, EventName } from '@paddle/paddle-node-sdk';
import { config } from '../config';
import { updateUser } from '../storage/firestore';

const router = Router();
const paddle = new Paddle(config.paddle.apiKey);

// GET /api/payments/config  — returns client-safe Paddle config for the frontend
router.get('/config', (_req, res) => {
  res.json({
    success: true,
    data: {
      clientToken: config.paddle.clientToken,
      priceId: config.paddle.priceId,
      environment: config.paddle.environment,
    },
  });
});

// POST /api/payments/webhook  — receives Paddle subscription events
// NOTE: must use raw body — registered before express.json() in index.ts
router.post('/webhook', async (req, res) => {
  const signature = req.headers['paddle-signature'] as string;

  if (!signature) {
    res.status(400).json({ success: false, error: 'Missing paddle-signature header' });
    return;
  }

  try {
    const event = await paddle.webhooks.unmarshal(
      req.body.toString(),
      config.paddle.notificationSecret,
      signature
    );

    const sub = event.data as any;
    const userId: string | undefined = sub?.customData?.userId;

    switch (event.eventType) {
      case EventName.SubscriptionCreated:
      case EventName.SubscriptionUpdated: {
        if (userId) {
          const isPaid = sub.status === 'active' || sub.status === 'trialing';
          await updateUser(userId, { plan: isPaid ? 'paid' : 'free' });
          console.log(`Plan updated → ${isPaid ? 'paid' : 'free'} for user ${userId}`);
        }
        break;
      }
      case EventName.SubscriptionCanceled: {
        if (userId) {
          await updateUser(userId, { plan: 'free' });
          console.log(`Plan downgraded → free for user ${userId}`);
        }
        break;
      }
      default:
        break;
    }

    res.status(200).json({ received: true });
  } catch (err: any) {
    console.error('Paddle webhook error:', err?.message);
    res.status(400).json({ success: false, error: 'Webhook verification failed' });
  }
});

export default router;
