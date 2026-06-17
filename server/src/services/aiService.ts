import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import type { CourseMaterials, Course, Question, GradingResult, SubjectState, Difficulty, QuestionType } from '../types';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

async function ask(systemPrompt: string, userPrompt: string): Promise<string> {
  const res = await client.messages.create({
    model: config.anthropic.model,
    max_tokens: 2048,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });
  const block = res.content[0];
  if (block.type !== 'text') throw new Error('Unexpected AI response type');
  return block.text.trim();
}

// Parses the first valid JSON object or array out of a raw AI response.
// Handles: pure JSON, JSON inside ```json fences, JSON preceded by explanation text.
function extractJson(raw: string): unknown {
  // 1. Response is already pure JSON
  try { return JSON.parse(raw); } catch {}

  // 2. JSON inside a markdown code fence
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) { try { return JSON.parse(fence[1].trim()); } catch {} }

  // 3. Scan forward from first { or [ until JSON.parse succeeds
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '{' || raw[i] === '[') {
      try { return JSON.parse(raw.slice(i)); } catch {}
    }
  }

  throw new Error(`No valid JSON in AI response. Preview: ${raw.slice(0, 300)}`);
}

function systemBase(course: Course, materials: CourseMaterials): string {
  return `You are an expert tutor for the course "${course.name}".
Student level: ${course.knowledgeLevel}. Exam date: ${course.examDate}.

STRICT RULES:
- Only use knowledge that appears in the provided course materials.
- Never invent topics, facts, or questions that are not in the materials.
- Difficulty must match the level seen in: previous exams and homework from the materials.
- If a section is missing, adjust gracefully without making up content.

COURSE MATERIALS:
--- TOPICS ---
${materials.topicsText || '(not provided)'}

--- MAIN STUDY MATERIAL ---
${materials.mainStudyMaterialText?.slice(0, 6000) || '(not provided)'}

--- PREVIOUS EXAMS ---
${materials.previousExamsText?.slice(0, 3000) || '(not provided)'}

--- SOLUTIONS / RUBRICS ---
${materials.solutionsText?.slice(0, 2000) || '(not provided)'}

--- HOMEWORK ---
${materials.homeworkText?.slice(0, 2000) || '(not provided)'}`;
}

// ─── Theory Generation ────────────────────────────────────────────────────────

export async function generateTheory(
  subject: string,
  course: Course,
  materials: CourseMaterials
): Promise<{ theory: string; example: string }> {
  const system = systemBase(course, materials);
  const prompt = `Generate a clear, concise theory explanation for the subject: "${subject}".

Return ONLY valid JSON (no markdown fences):
{
  "theory": "2-4 paragraph explanation using only content from the study materials",
  "example": "one concrete worked example drawn from the materials"
}`;

  const raw = await ask(system, prompt);
  return extractJson(raw) as any;
}

// ─── Question Generation ──────────────────────────────────────────────────────

export async function generateQuestion(
  subject: string,
  difficulty: Difficulty,
  course: Course,
  materials: CourseMaterials,
  subjectState: SubjectState,
  avoidIds: string[]
): Promise<Question> {
  const system = systemBase(course, materials);

  // Infer the most appropriate question type from the materials
  const hasCoding = materials.previousExamsText?.toLowerCase().includes('code') ||
    materials.previousExamsText?.toLowerCase().includes('implement') ||
    materials.homeworkText?.toLowerCase().includes('write a function');

  const prompt = `Generate ONE ${difficulty} question about "${subject}".

Context about recent attempts: the student has answered ${subjectState.consecutiveCorrect} correct and ${subjectState.consecutiveWrong} wrong recently.
Avoid question IDs: ${avoidIds.join(', ') || 'none'}.

Choose the question type that best matches the course materials style:
- "coding" if the course involves programming and this topic requires writing code
- "multiple-choice" for conceptual/factual questions (provide exactly 4 options A/B/C/D)
- "open" for explanation or analysis questions
- "true-false" only for simple factual checks

${hasCoding ? 'This course has coding content — prefer coding questions for implementation topics.' : ''}

Return ONLY valid JSON (no markdown fences):
{
  "id": "q_${Date.now()}_${Math.random().toString(36).slice(2,7)}",
  "subject": "${subject}",
  "difficulty": "${difficulty}",
  "type": "multiple-choice|true-false|open|coding",
  "text": "the question text",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."] or null,
  "expectedAnswer": "the correct answer",
  "gradingNotes": "what a good answer must include (for open/coding questions)"
}

IMPORTANT: Base difficulty on the level seen in the uploaded previous exams and homework.
Do NOT ask about topics not in the course materials.`;

  const raw = await ask(system, prompt);
  return extractJson(raw) as any;
}

// ─── Answer Grading ───────────────────────────────────────────────────────────

export async function gradeAnswer(
  question: Question,
  userAnswer: string,
  course: Course,
  materials: CourseMaterials
): Promise<GradingResult> {
  // Fast path for MCQ and True/False — no AI needed
  if (question.type === 'multiple-choice' || question.type === 'true-false') {
    // Normalise both sides to just the leading letter/word so "B" matches "B. Some text"
    const normalise = (s: string) => s.trim().split(/[\.\s]/)[0].toUpperCase();
    const correct = normalise(userAnswer) === normalise(question.expectedAnswer);
    return {
      isCorrect: correct,
      score: correct ? 100 : 0,
      feedback: correct
        ? 'Correct!'
        : `Incorrect. The correct answer is: ${question.expectedAnswer}`,
      correctAnswer: question.expectedAnswer,
      explanation: question.gradingNotes || '',
    };
  }

  // AI grading for open/coding questions
  const system = systemBase(course, materials);
  const prompt = `Grade the following student answer.

QUESTION: ${question.text}
EXPECTED ANSWER: ${question.expectedAnswer}
GRADING CRITERIA: ${question.gradingNotes || 'Check for correctness and completeness'}
STUDENT ANSWER: ${userAnswer}

Return ONLY valid JSON (no markdown fences):
{
  "isCorrect": true or false (true if score >= 70),
  "score": 0-100,
  "feedback": "specific feedback on what the student got right and wrong",
  "correctAnswer": "the ideal complete answer",
  "explanation": "why this is the correct answer, referencing the course material"
}

Be fair but strict. Use the solutions/rubrics from the materials to calibrate your grading.`;

  const raw = await ask(system, prompt);
  return extractJson(raw) as any;
}

// ─── Re-explanation (when student is struggling) ──────────────────────────────

export async function generateReExplanation(
  subject: string,
  wrongAnswers: Array<{ question: string; userAnswer: string; feedback: string }>,
  course: Course,
  materials: CourseMaterials
): Promise<string> {
  const system = systemBase(course, materials);
  const prompt = `The student is struggling with "${subject}". They made these mistakes:

${wrongAnswers.map((w, i) => `${i + 1}. Question: ${w.question}\n   Their answer: ${w.userAnswer}\n   Feedback: ${w.feedback}`).join('\n\n')}

Write a short, focused re-explanation (2-3 paragraphs) that:
1. Addresses the specific misconceptions shown above
2. Uses only content from the course materials
3. Ends with a simple concrete example to reinforce understanding

Return plain text only (no JSON, no markdown headers).`;

  return ask(system, prompt);
}

// ─── Mock Exam Generation ─────────────────────────────────────────────────────

export async function generateMockExam(
  subjects: string[],
  course: Course,
  materials: CourseMaterials
): Promise<Question[]> {
  const system = systemBase(course, materials);
  const prompt = `Generate a full mock exam for the course "${course.name}".

Subjects to cover: ${subjects.join(', ')}

Rules:
- Match the exact style, format, and difficulty of the uploaded previous exams
- If previous exams are not provided, use the homework style as a guide
- Include a mix of types that reflects what the real exam uses
- Cover all subjects proportionally
- Total: ${Math.min(subjects.length * 3, 20)} questions

Return ONLY a valid JSON array (no markdown fences):
[
  {
    "id": "eq_1",
    "subject": "...",
    "difficulty": "easy|medium|hard",
    "type": "multiple-choice|true-false|open|coding",
    "text": "...",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."] or null,
    "expectedAnswer": "...",
    "gradingNotes": "..."
  }
]`;

  const raw = await ask(system, prompt);
  return extractJson(raw) as any;
}

// ─── Exam Analysis ────────────────────────────────────────────────────────────

export async function analyzeExamResults(
  gradedAnswers: Array<{ question: Question; userAnswer: string; grading: GradingResult }>,
  course: Course,
  materials: CourseMaterials
): Promise<{ analysis: string; weakTopics: string[] }> {
  const system = systemBase(course, materials);

  const summary = gradedAnswers.map(g =>
    `Subject: ${g.question.subject} | Score: ${g.grading.score}/100 | Correct: ${g.grading.isCorrect}`
  ).join('\n');

  const prompt = `Analyze this student's exam results for "${course.name}":

${summary}

Return ONLY valid JSON (no markdown fences):
{
  "analysis": "2-3 paragraph personalized analysis: what they did well, what needs work, specific advice",
  "weakTopics": ["topic1", "topic2"]
}

weakTopics = subjects where average score < 70. List only topic names from the exam above.`;

  const raw = await ask(system, prompt);
  return extractJson(raw) as any;
}
