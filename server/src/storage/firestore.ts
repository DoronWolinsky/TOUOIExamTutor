import { db } from '../firebase/admin';
import type {
  UserProfile, Course, CourseMaterials,
  StudySession, QuestionAttempt, MockExam, ExamResult,
} from '../types';

// ─── Users ────────────────────────────────────────────────────────────────────

export async function getUser(uid: string): Promise<UserProfile | null> {
  const doc = await db.collection('users').doc(uid).get();
  return doc.exists ? (doc.data() as UserProfile) : null;
}

export async function upsertUser(profile: UserProfile): Promise<void> {
  await db.collection('users').doc(profile.uid).set(profile, { merge: true });
}

export async function updateUser(uid: string, data: Partial<UserProfile>): Promise<void> {
  await db.collection('users').doc(uid).update(data);
}

// ─── Courses ──────────────────────────────────────────────────────────────────

export async function getCourse(id: string): Promise<Course | null> {
  const doc = await db.collection('courses').doc(id).get();
  return doc.exists ? (doc.data() as Course) : null;
}

export async function getUserCourses(userId: string): Promise<Course[]> {
  const snap = await db.collection('courses')
    .where('userId', '==', userId)
    .get();
  return snap.docs
    .map(d => d.data() as Course)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveCourse(course: Course): Promise<void> {
  await db.collection('courses').doc(course.id).set(course);
}

export async function updateCourse(id: string, data: Partial<Course>): Promise<void> {
  await db.collection('courses').doc(id).update({ ...data, updatedAt: new Date().toISOString() });
}

export async function deleteCourse(id: string): Promise<void> {
  await db.collection('courses').doc(id).delete();
}

// ─── Materials ────────────────────────────────────────────────────────────────

export async function getMaterials(courseId: string): Promise<CourseMaterials | null> {
  const doc = await db.collection('materials').doc(courseId).get();
  return doc.exists ? (doc.data() as CourseMaterials) : null;
}

export async function saveMaterials(materials: CourseMaterials): Promise<void> {
  await db.collection('materials').doc(materials.courseId).set(materials, { merge: true });
}

// ─── Study Sessions ───────────────────────────────────────────────────────────

export async function getStudySession(courseId: string, userId: string): Promise<StudySession | null> {
  const doc = await db.collection('studySessions').doc(`${courseId}_${userId}`).get();
  return doc.exists ? (doc.data() as StudySession) : null;
}

export async function saveStudySession(session: StudySession): Promise<void> {
  await db.collection('studySessions')
    .doc(`${session.courseId}_${session.userId}`)
    .set(session);
}

// ─── Question Attempts ────────────────────────────────────────────────────────

export async function saveAttempt(attempt: QuestionAttempt): Promise<void> {
  await db.collection('attempts').doc(attempt.id).set(attempt);
}

export async function getRecentAttempts(courseId: string, userId: string, limit = 20): Promise<QuestionAttempt[]> {
  const snap = await db.collection('attempts')
    .where('courseId', '==', courseId)
    .where('userId', '==', userId)
    .get();
  return snap.docs
    .map(d => d.data() as QuestionAttempt)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit);
}

// ─── Mock Exams ───────────────────────────────────────────────────────────────

export async function saveMockExam(exam: MockExam): Promise<void> {
  await db.collection('mockExams').doc(exam.id).set(exam);
}

export async function getMockExam(examId: string): Promise<MockExam | null> {
  const doc = await db.collection('mockExams').doc(examId).get();
  return doc.exists ? (doc.data() as MockExam) : null;
}

export async function getCourseExams(courseId: string, userId: string): Promise<MockExam[]> {
  const snap = await db.collection('mockExams')
    .where('courseId', '==', courseId)
    .where('userId', '==', userId)
    .get();
  return snap.docs
    .map(d => d.data() as MockExam)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ─── Exam Results ─────────────────────────────────────────────────────────────

export async function saveExamResult(result: ExamResult): Promise<void> {
  await db.collection('examResults').doc(result.id).set(result);
}

export async function getExamResult(resultId: string): Promise<ExamResult | null> {
  const doc = await db.collection('examResults').doc(resultId).get();
  return doc.exists ? (doc.data() as ExamResult) : null;
}

export async function getCourseExamResults(courseId: string, userId: string): Promise<ExamResult[]> {
  const snap = await db.collection('examResults')
    .where('courseId', '==', courseId)
    .where('userId', '==', userId)
    .get();
  return snap.docs
    .map(d => d.data() as ExamResult)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}
