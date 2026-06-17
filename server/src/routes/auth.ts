import { Router } from 'express';
import { auth } from '../firebase/admin';
import { getUser, upsertUser } from '../storage/firestore';
import { requireAuth } from '../middleware/auth';
import { config } from '../config';
import type { UserProfile } from '../types';

const router = Router();

// POST /api/auth/sync  — called after Firebase client-side login/register
// Creates or updates the Firestore user profile
router.post('/sync', requireAuth, async (req, res) => {
  try {
    const { uid, email } = req.user!;
    const { name } = req.body as { name?: string };

    let profile = await getUser(uid);

    if (!profile) {
      profile = {
        uid,
        email,
        name: name || email.split('@')[0],
        plan: 'free',
        generationCount: 0,
        courseCount: 0,
        createdAt: new Date().toISOString(),
      };
      await upsertUser(profile);
    } else if (name && name !== profile.name) {
      await upsertUser({ ...profile, name });
      profile.name = name;
    }

    res.json({ success: true, data: { profile, limits: config.plans[profile.plan] } });
  } catch (err) {
    console.error('Auth sync error:', err);
    res.status(500).json({ success: false, error: 'Failed to sync user profile' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    const profile = await getUser(req.user!.uid);
    if (!profile) {
      res.status(404).json({ success: false, error: 'Profile not found — call /api/auth/sync first' });
      return;
    }
    const limits = config.plans[profile.plan];

    res.json({ success: true, data: { profile, limits } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch profile' });
  }
});

export default router;
