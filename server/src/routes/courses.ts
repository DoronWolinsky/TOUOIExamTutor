import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { getUser, updateUser, getCourse, getUserCourses, saveCourse, updateCourse, deleteCourse } from '../storage/firestore';
import type { Course } from '../types';
import { config } from '../config';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const courses = await getUserCourses(req.user!.uid);
    res.json({ success: true, data: courses });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch courses' });
  }
});

router.post('/', async (req, res) => {
  try {
    const user = await getUser(req.user!.uid);
    if (!user) { res.status(401).json({ success: false, error: 'Profile not found. Call /api/auth/sync first.' }); return; }

    const limit = config.plans[user.plan].maxCourses;
    if (user.courseCount >= limit) {
      res.status(403).json({ success: false, error: `Free plan allows ${limit} course. Upgrade to add more.` });
      return;
    }

    const { name, examDate, knowledgeLevel, studyIntensity } = req.body;
    if (!name || !examDate || !knowledgeLevel || !studyIntensity) {
      res.status(400).json({ success: false, error: 'name, examDate, knowledgeLevel, studyIntensity are required' });
      return;
    }

    const now = new Date().toISOString();
    const course: Course = {
      id: uuidv4(), userId: req.user!.uid,
      name, examDate, knowledgeLevel, studyIntensity,
      createdAt: now, updatedAt: now,
    };
    await saveCourse(course);
    await updateUser(req.user!.uid, { courseCount: user.courseCount + 1 });
    res.status(201).json({ success: true, data: course });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to create course' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const course = await getCourse(req.params.id);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    res.json({ success: true, data: course });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch course' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const course = await getCourse(req.params.id);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    await updateCourse(req.params.id, req.body);
    res.json({ success: true, data: { ...course, ...req.body } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to update course' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const course = await getCourse(req.params.id);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    await deleteCourse(req.params.id);
    const user = await getUser(req.user!.uid);
    if (user) await updateUser(req.user!.uid, { courseCount: Math.max(0, user.courseCount - 1) });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete course' });
  }
});

export default router;
