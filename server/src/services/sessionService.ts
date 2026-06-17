import type { StudySession, SubjectState, SubjectPhaseLevel, Difficulty } from '../types';

const CORRECT_TO_ADVANCE = 2;
const WRONG_TO_REEXPLAIN = 2;

export function createSession(courseId: string, userId: string, subjects: string[]): StudySession {
  const subjectPhases: Record<string, SubjectState> = {};
  for (const s of subjects) {
    subjectPhases[s] = {
      name: s,
      phase: 'theory',
      consecutiveCorrect: 0,
      consecutiveWrong: 0,
      recentQuestionIds: [],
    };
  }
  return {
    courseId, userId, subjects,
    currentSubjectIndex: 0,
    subjectPhases,
    status: 'studying',
    updatedAt: new Date().toISOString(),
  };
}

export function getCurrentSubject(session: StudySession): string | null {
  if (session.currentSubjectIndex >= session.subjects.length) return null;
  return session.subjects[session.currentSubjectIndex];
}

export function getCurrentDifficulty(phase: SubjectPhaseLevel): Difficulty {
  if (phase === 'easy') return 'easy';
  if (phase === 'medium') return 'medium';
  return 'hard';
}

export function advanceAfterCorrect(session: StudySession, subject: string): {
  session: StudySession;
  event: 'continue' | 'level-up' | 'subject-mastered' | 'all-mastered';
  reExplain?: boolean;
} {
  const state = { ...session.subjectPhases[subject] };
  state.consecutiveCorrect += 1;
  state.consecutiveWrong = 0;

  let event: 'continue' | 'level-up' | 'subject-mastered' | 'all-mastered' = 'continue';

  if (state.consecutiveCorrect >= CORRECT_TO_ADVANCE) {
    state.consecutiveCorrect = 0;
    const next = nextPhase(state.phase);
    if (next === 'mastered') {
      state.phase = 'mastered';
      event = 'subject-mastered';
      // Advance to next subject
      const nextIndex = session.currentSubjectIndex + 1;
      const newSession: StudySession = {
        ...session,
        subjectPhases: { ...session.subjectPhases, [subject]: state },
        currentSubjectIndex: nextIndex,
        updatedAt: new Date().toISOString(),
      };
      if (nextIndex >= session.subjects.length) {
        newSession.status = 'ready-for-exam';
        return { session: newSession, event: 'all-mastered' };
      }
      return { session: newSession, event: 'subject-mastered' };
    } else {
      state.phase = next;
      event = 'level-up';
    }
  }

  return {
    session: {
      ...session,
      subjectPhases: { ...session.subjectPhases, [subject]: state },
      updatedAt: new Date().toISOString(),
    },
    event,
  };
}

export function advanceAfterWrong(session: StudySession, subject: string): {
  session: StudySession;
  event: 'continue' | 're-explain';
} {
  const state = { ...session.subjectPhases[subject] };
  state.consecutiveWrong += 1;
  state.consecutiveCorrect = 0;

  let event: 'continue' | 're-explain' = 'continue';

  if (state.consecutiveWrong >= WRONG_TO_REEXPLAIN) {
    state.consecutiveWrong = 0;
    // Step back one difficulty level
    state.phase = prevPhase(state.phase);
    event = 're-explain';
  }

  return {
    session: {
      ...session,
      subjectPhases: { ...session.subjectPhases, [subject]: state },
      updatedAt: new Date().toISOString(),
    },
    event,
  };
}

export function markTheoryRead(session: StudySession, subject: string): StudySession {
  const state = { ...session.subjectPhases[subject] };
  if (state.phase === 'theory') state.phase = 'easy';
  return {
    ...session,
    subjectPhases: { ...session.subjectPhases, [subject]: state },
    updatedAt: new Date().toISOString(),
  };
}

function nextPhase(phase: SubjectPhaseLevel): SubjectPhaseLevel {
  const map: Record<SubjectPhaseLevel, SubjectPhaseLevel> = {
    theory: 'easy',
    easy: 'medium',
    medium: 'hard',
    hard: 'mastered',
    mastered: 'mastered',
  };
  return map[phase];
}

function prevPhase(phase: SubjectPhaseLevel): SubjectPhaseLevel {
  const map: Record<SubjectPhaseLevel, SubjectPhaseLevel> = {
    theory: 'theory',
    easy: 'easy',
    medium: 'easy',
    hard: 'medium',
    mastered: 'hard',
  };
  return map[phase];
}

export function parseSubjects(topicsText: string): string[] {
  if (!topicsText?.trim()) return [];
  return topicsText
    .split(/\n/)
    .map(line => line.replace(/^[\d\.\-\*\s]+/, '').trim())
    .filter(line => line.length > 2)
    .slice(0, 30);
}
