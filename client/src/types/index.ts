// Mirror of server types (kept in sync manually)
// TODO: share via a shared package (e.g. packages/shared) in a future monorepo setup

export type Plan = 'free' | 'paid';
export type KnowledgeLevel = 'beginner' | 'medium' | 'advanced';
export type StudyIntensity = 'light' | 'normal' | 'intensive';
export type QuestionType = 'multiple-choice' | 'true-false' | 'short-answer';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Priority = 'high' | 'medium' | 'low';

export interface UserPublic {
  id: string;
  email: string;
  name: string;
  plan: Plan;
  courseCount: number;
  generationCount: number;
  createdAt: string;
}

export interface PlanLimits {
  maxCourses: number;
  maxGenerations: number;
}

export interface Course {
  id: string;
  userId: string;
  name: string;
  examDate: string;
  knowledgeLevel: KnowledgeLevel;
  studyIntensity: StudyIntensity;
  analysisStatus: 'none' | 'pending' | 'done' | 'error';
  createdAt: string;
  updatedAt: string;
}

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
  category: string;
  parsedText?: string;
  uploadedAt: string;
}

export interface StudyPriority {
  topic: string;
  priority: Priority;
  reason: string;
}

export interface StudyPlanDay {
  dayNumber: number;
  date: string;
  title: string;
  tasks: string[];
  relatedTopics: string[];
}

export interface GeneratedQuestion {
  id: string;
  topic: string;
  difficulty: Difficulty;
  type: QuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface CourseAnalysis {
  courseId: string;
  extractedTopics: string[];
  importantTopics: string[];
  likelyExamTopics: string[];
  studyPriorities: StudyPriority[];
  studyPlan: StudyPlanDay[];
  practiceQuestions: GeneratedQuestion[];
  missingMaterials: string[];
  generatedAt: string;
}

export interface PracticeExam {
  id: string;
  courseId: string;
  title: string;
  questions: GeneratedQuestion[];
  style: string;
  generatedAt: string;
}
