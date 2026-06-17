// ─── User ─────────────────────────────────────────────────────────────────────

export type Plan = 'free' | 'paid';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  plan: Plan;
  generationCount: number;
  courseCount: number;
  createdAt: string;
}

// ─── Course ───────────────────────────────────────────────────────────────────

export type KnowledgeLevel = 'beginner' | 'medium' | 'advanced';
export type StudyIntensity = 'light' | 'normal' | 'intensive';

export interface Course {
  id: string;
  userId: string;
  name: string;
  examDate: string;
  knowledgeLevel: KnowledgeLevel;
  studyIntensity: StudyIntensity;
  createdAt: string;
  updatedAt: string;
}

// ─── Materials ────────────────────────────────────────────────────────────────

export interface CourseMaterials {
  courseId: string;
  topicsText: string;
  mainStudyMaterialText: string;
  previousExamsText: string;
  solutionsText: string;
  homeworkText: string;
  videoLinks: string[];
  uploadedFiles: UploadedFile[];
  updatedAt: string;
}

export interface UploadedFile {
  id: string;
  originalName: string;
  storagePath: string;
  category: 'previousExams' | 'solutions' | 'mainStudyMaterial' | 'homework';
  parsedText: string;
  uploadedAt: string;
}

// ─── Study Session (adaptive tutor state) ────────────────────────────────────

export type SessionStatus = 'studying' | 'ready-for-exam' | 'complete';
export type SubjectPhaseLevel = 'theory' | 'easy' | 'medium' | 'hard' | 'mastered';
export type QuestionType = 'multiple-choice' | 'true-false' | 'open' | 'coding';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface StudySession {
  courseId: string;
  userId: string;
  subjects: string[];
  currentSubjectIndex: number;
  subjectPhases: Record<string, SubjectState>;
  status: SessionStatus;
  mockExamScore?: number;
  weakTopics?: string[];
  updatedAt: string;
}

export interface SubjectState {
  name: string;
  phase: SubjectPhaseLevel;
  consecutiveCorrect: number;
  consecutiveWrong: number;
  theory?: string;
  theoryExample?: string;
  recentQuestionIds: string[];
}

// ─── Questions ────────────────────────────────────────────────────────────────

export interface Question {
  id: string;
  subject: string;
  difficulty: Difficulty;
  type: QuestionType;
  text: string;
  options?: string[];
  expectedAnswer: string;
  gradingNotes?: string;
}

export interface GradingResult {
  isCorrect: boolean;
  score: number;
  feedback: string;
  correctAnswer: string;
  explanation: string;
}

export interface QuestionAttempt {
  id: string;
  courseId: string;
  userId: string;
  subject: string;
  question: Question;
  userAnswer: string;
  grading: GradingResult;
  timestamp: string;
}

// ─── Mock Exam ────────────────────────────────────────────────────────────────

export interface MockExam {
  id: string;
  courseId: string;
  userId: string;
  title: string;
  questions: Question[];
  source: 'generated' | 'past-exam';
  createdAt: string;
}

export interface ExamSubmission {
  examId: string;
  answers: Record<string, string>;
  submittedAt: string;
}

export interface ExamResult {
  id: string;
  examId: string;
  courseId: string;
  userId: string;
  totalScore: number;
  perSubjectScores: Record<string, number>;
  gradedAnswers: Array<{
    question: Question;
    userAnswer: string;
    grading: GradingResult;
  }>;
  weakTopics: string[];
  analysis: string;
  submittedAt: string;
}

// ─── Express augmentation ─────────────────────────────────────────────────────

declare global {
  namespace Express {
    interface Request {
      user?: { uid: string; email: string };
    }
  }
}
