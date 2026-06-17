import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { getCourse, getMaterials, getStudySession, saveStudySession, saveAttempt, getUser, updateUser } from '../storage/firestore';
import {
  createSession, getCurrentSubject, getCurrentDifficulty,
  advanceAfterCorrect, advanceAfterWrong, markTheoryRead, parseSubjects,
} from '../services/sessionService';
import { generateTheory, generateQuestion, gradeAnswer, generateReExplanation } from '../services/aiService';
import { config } from '../config';
import type { QuestionAttempt } from '../types';

const router = Router();
router.use(requireAuth);

// GET /api/courses/:courseId/study  — get or create session, return current state + next action
router.get('/:courseId/study', async (req, res) => {
  try {
    const course = await getCourse(req.params.courseId);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }

    let session = await getStudySession(req.params.courseId, req.user!.uid);

    if (!session) {
      const materials = await getMaterials(req.params.courseId);
      const subjects = parseSubjects(materials?.topicsText || '');
      if (subjects.length === 0) {
        res.status(400).json({ success: false, error: 'No topics found. Please add course topics in Materials first.' });
        return;
      }
      session = createSession(req.params.courseId, req.user!.uid, subjects);
      await saveStudySession(session);
    }

    res.json({ success: true, data: session });
  } catch (err: any) {
    console.error('Study session error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to load study session' });
  }
});

// POST /api/courses/:courseId/study/theory  — get theory for current subject
router.post('/:courseId/study/theory', async (req, res) => {
  try {
    const user = await getUser(req.user!.uid);
    if (!user) { res.status(401).json({ success: false, error: 'Profile not found' }); return; }

    const limit = config.plans[user.plan].maxGenerations;
    if (user.generationCount >= limit) {
      res.status(403).json({ success: false, error: 'Generation limit reached. Upgrade your plan.' }); return;
    }

    const [course, materials, session] = await Promise.all([
      getCourse(req.params.courseId),
      getMaterials(req.params.courseId),
      getStudySession(req.params.courseId, req.user!.uid),
    ]);

    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    if (!session) { res.status(400).json({ success: false, error: 'Start a study session first' }); return; }
    if (!materials) { res.status(400).json({ success: false, error: 'No materials uploaded' }); return; }

    const subject = getCurrentSubject(session);
    if (!subject) { res.json({ success: true, data: { allDone: true } }); return; }

    const subjectState = session.subjectPhases[subject];

    // Return cached theory if already generated
    if (subjectState.theory) {
      res.json({ success: true, data: { subject, theory: subjectState.theory, example: subjectState.theoryExample } });
      return;
    }

    const { theory, example } = await generateTheory(subject, course, materials);
    await updateUser(user.uid, { generationCount: user.generationCount + 1 });

    // Cache theory in session
    const updatedSession = {
      ...session,
      subjectPhases: {
        ...session.subjectPhases,
        [subject]: { ...subjectState, theory, theoryExample: example },
      },
      updatedAt: new Date().toISOString(),
    };
    await saveStudySession(updatedSession);

    res.json({ success: true, data: { subject, theory, example } });
  } catch (err: any) {
    console.error('Theory generation error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to generate theory' });
  }
});

// POST /api/courses/:courseId/study/theory/done  — mark theory as read, move to questions
router.post('/:courseId/study/theory/done', async (req, res) => {
  try {
    let session = await getStudySession(req.params.courseId, req.user!.uid);
    if (!session) { res.status(400).json({ success: false, error: 'No active session' }); return; }

    const subject = getCurrentSubject(session);
    if (!subject) { res.json({ success: true, data: session }); return; }

    session = markTheoryRead(session, subject);
    await saveStudySession(session);
    res.json({ success: true, data: session });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to update session' });
  }
});

// POST /api/courses/:courseId/study/question  — generate next question
router.post('/:courseId/study/question', async (req, res) => {
  try {
    const user = await getUser(req.user!.uid);
    if (!user) { res.status(401).json({ success: false, error: 'Profile not found' }); return; }

    const limit = config.plans[user.plan].maxGenerations;
    if (user.generationCount >= limit) {
      res.status(403).json({ success: false, error: 'Generation limit reached. Upgrade your plan.' }); return;
    }

    const [course, materials, session] = await Promise.all([
      getCourse(req.params.courseId),
      getMaterials(req.params.courseId),
      getStudySession(req.params.courseId, req.user!.uid),
    ]);

    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    if (!session || !materials) {
      res.status(400).json({ success: false, error: 'Session or materials not found' }); return;
    }
    if (session.status === 'ready-for-exam') {
      res.json({ success: true, data: { readyForExam: true } }); return;
    }

    const subject = getCurrentSubject(session);
    if (!subject) { res.json({ success: true, data: { allDone: true } }); return; }

    const subjectState = session.subjectPhases[subject];
    if (subjectState.phase === 'theory') {
      res.status(400).json({ success: false, error: 'Mark theory as done first' }); return;
    }

    const difficulty = getCurrentDifficulty(subjectState.phase);
    const question = await generateQuestion(subject, difficulty, course, materials, subjectState, subjectState.recentQuestionIds);
    await updateUser(user.uid, { generationCount: user.generationCount + 1 });

    // Track question ID to avoid repetition
    const updatedState = {
      ...subjectState,
      recentQuestionIds: [...subjectState.recentQuestionIds.slice(-9), question.id],
    };
    await saveStudySession({
      ...session,
      subjectPhases: { ...session.subjectPhases, [subject]: updatedState },
      updatedAt: new Date().toISOString(),
    });

    res.json({ success: true, data: { question, subject, phase: subjectState.phase } });
  } catch (err: any) {
    console.error('Question generation error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to generate question' });
  }
});

// POST /api/courses/:courseId/study/answer  — submit answer, get grading + next action
router.post('/:courseId/study/answer', async (req, res) => {
  try {
    const { question, userAnswer } = req.body as { question: any; userAnswer: string };
    if (!question || userAnswer === undefined) {
      res.status(400).json({ success: false, error: 'question and userAnswer are required' }); return;
    }

    const [course, materials, session] = await Promise.all([
      getCourse(req.params.courseId),
      getMaterials(req.params.courseId),
      getStudySession(req.params.courseId, req.user!.uid),
    ]);

    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    if (!session || !materials) {
      res.status(400).json({ success: false, error: 'Session or materials not found' }); return;
    }

    const grading = await gradeAnswer(question, userAnswer, course, materials);

    // Save attempt
    const attempt: QuestionAttempt = {
      id: uuidv4(),
      courseId: req.params.courseId,
      userId: req.user!.uid,
      subject: question.subject,
      question,
      userAnswer,
      grading,
      timestamp: new Date().toISOString(),
    };
    await saveAttempt(attempt);

    // Advance state machine
    const { session: updatedSession, event } = grading.isCorrect
      ? advanceAfterCorrect(session, question.subject)
      : advanceAfterWrong(session, question.subject);

    // Generate re-explanation if student is struggling
    let reExplanation: string | undefined;
    if (event === 're-explain') {
      reExplanation = await generateReExplanation(
        question.subject,
        [{ question: question.text, userAnswer, feedback: grading.feedback }],
        course, materials
      );
    }

    await saveStudySession(updatedSession);

    res.json({
      success: true,
      data: {
        grading,
        event,
        reExplanation,
        session: updatedSession,
      },
    });
  } catch (err: any) {
    console.error('Answer grading error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to grade answer' });
  }
});

export default router;
