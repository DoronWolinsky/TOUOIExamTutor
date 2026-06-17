import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import {
  getCourse, getMaterials, getStudySession, saveStudySession,
  saveMockExam, getMockExam, getCourseExams,
  saveExamResult, getCourseExamResults, getUser, updateUser,
} from '../storage/firestore';
import { generateMockExam, gradeAnswer, analyzeExamResults } from '../services/aiService';
import { parseSubjects } from '../services/sessionService';
import { config } from '../config';
import type { ExamResult, MockExam } from '../types';

const router = Router();
router.use(requireAuth);

// GET /api/courses/:courseId/exams  — list past exams
router.get('/:courseId/exams', async (req, res) => {
  try {
    const course = await getCourse(req.params.courseId);
    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    const [exams, results] = await Promise.all([
      getCourseExams(req.params.courseId, req.user!.uid),
      getCourseExamResults(req.params.courseId, req.user!.uid),
    ]);
    res.json({ success: true, data: { exams, results } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch exams' });
  }
});

// POST /api/courses/:courseId/exams/generate  — generate a new mock exam
router.post('/:courseId/exams/generate', async (req, res) => {
  try {
    const user = await getUser(req.user!.uid);
    if (!user) { res.status(401).json({ success: false, error: 'Profile not found' }); return; }

    const limit = config.plans[user.plan].maxGenerations;
    if (user.generationCount >= limit) {
      res.status(403).json({ success: false, error: 'Generation limit reached. Upgrade your plan.' }); return;
    }

    const [course, materials] = await Promise.all([
      getCourse(req.params.courseId),
      getMaterials(req.params.courseId),
    ]);

    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    if (!materials) {
      res.status(400).json({ success: false, error: 'No materials found. Add materials first.' }); return;
    }

    const subjects = parseSubjects(materials.topicsText);
    if (subjects.length === 0) {
      res.status(400).json({ success: false, error: 'No topics found in materials.' }); return;
    }

    // Check if weak topics from last session should be focused on
    const session = await getStudySession(req.params.courseId, req.user!.uid);
    const focusTopics = session?.weakTopics?.length ? session.weakTopics : subjects;

    const questions = await generateMockExam(focusTopics, course, materials);
    await updateUser(user.uid, { generationCount: user.generationCount + 1 });

    const exam: MockExam = {
      id: uuidv4(),
      courseId: req.params.courseId,
      userId: req.user!.uid,
      title: `${course.name} — Practice Exam`,
      questions,
      source: materials.previousExamsText ? 'past-exam' : 'generated',
      createdAt: new Date().toISOString(),
    };
    await saveMockExam(exam);

    res.json({ success: true, data: exam });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to generate exam' });
  }
});

// GET /api/courses/:courseId/exams/:examId  — get exam questions
router.get('/:courseId/exams/:examId', async (req, res) => {
  try {
    const exam = await getMockExam(req.params.examId);
    if (!exam || exam.courseId !== req.params.courseId || exam.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Exam not found' }); return;
    }
    res.json({ success: true, data: exam });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch exam' });
  }
});

// POST /api/courses/:courseId/exams/:examId/submit  — submit answers, get graded results
router.post('/:courseId/exams/:examId/submit', async (req, res) => {
  try {
    const { answers } = req.body as { answers: Record<string, string> };
    if (!answers) { res.status(400).json({ success: false, error: 'answers object required' }); return; }

    const [course, exam, materials] = await Promise.all([
      getCourse(req.params.courseId),
      getMockExam(req.params.examId),
      getMaterials(req.params.courseId),
    ]);

    if (!course || course.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Course not found' }); return;
    }
    if (!exam || exam.courseId !== req.params.courseId) {
      res.status(404).json({ success: false, error: 'Exam not found' }); return;
    }
    if (!materials) { res.status(400).json({ success: false, error: 'Materials not found' }); return; }

    // Grade every answer
    const gradedAnswers = await Promise.all(
      exam.questions.map(async (q) => {
        const userAnswer = answers[q.id] ?? '';
        const grading = await gradeAnswer(q, userAnswer, course, materials);
        return { question: q, userAnswer, grading };
      })
    );

    // Compute per-subject scores
    const perSubjectScores: Record<string, number[]> = {};
    for (const g of gradedAnswers) {
      if (!perSubjectScores[g.question.subject]) perSubjectScores[g.question.subject] = [];
      perSubjectScores[g.question.subject].push(g.grading.score);
    }
    const subjectAverages: Record<string, number> = {};
    for (const [subject, scores] of Object.entries(perSubjectScores)) {
      subjectAverages[subject] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    }

    const totalScore = Math.round(
      gradedAnswers.reduce((sum, g) => sum + g.grading.score, 0) / gradedAnswers.length
    );
    const weakTopics = Object.entries(subjectAverages)
      .filter(([, score]) => score < 70)
      .map(([subject]) => subject);

    let analysis = 'Analysis unavailable.';
    try {
      const analysisData = await analyzeExamResults(gradedAnswers, course, materials);
      analysis = analysisData.analysis;
    } catch (err) {
      console.error('Exam analysis generation failed:', err);
    }

    const result: ExamResult = {
      id: uuidv4(),
      examId: req.params.examId,
      courseId: req.params.courseId,
      userId: req.user!.uid,
      totalScore,
      perSubjectScores: subjectAverages,
      gradedAnswers,
      weakTopics,
      analysis,
      submittedAt: new Date().toISOString(),
    };
    await saveExamResult(result);

    // Update session weak topics for targeted practice
    const session = await getStudySession(req.params.courseId, req.user!.uid);
    if (session) {
      await saveStudySession({ ...session, weakTopics, updatedAt: new Date().toISOString() });
    }

    res.json({ success: true, data: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to submit exam' });
  }
});

// GET /api/courses/:courseId/exams/:examId/results/:resultId
router.get('/:courseId/exams/:examId/results/:resultId', async (req, res) => {
  try {
    const { getExamResult } = await import('../storage/firestore');
    const result = await getExamResult(req.params.resultId);
    if (!result || result.courseId !== req.params.courseId || result.userId !== req.user!.uid) {
      res.status(404).json({ success: false, error: 'Result not found' }); return;
    }
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch result' });
  }
});

export default router;
