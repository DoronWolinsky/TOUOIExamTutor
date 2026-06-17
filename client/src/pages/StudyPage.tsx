import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient';

interface SubjectState { name: string; phase: string; consecutiveCorrect: number; theory?: string; theoryExample?: string; }
interface Session { subjects: string[]; currentSubjectIndex: number; subjectPhases: Record<string, SubjectState>; status: string; }
interface Question { id: string; subject: string; difficulty: string; type: string; text: string; options?: string[]; expectedAnswer: string; }
interface GradingResult { isCorrect: boolean; score: number; feedback: string; correctAnswer: string; explanation: string; }

type ViewState = 'loading' | 'theory' | 'question' | 'feedback' | 'subject-done' | 'all-done' | 'error';

export default function StudyPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<ViewState>('loading');
  const [theory, setTheory] = useState<{ subject: string; theory: string; example: string } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState('');
  const [grading, setGrading] = useState<GradingResult | null>(null);
  const [event, setEvent] = useState<string>('');
  const [reExplanation, setReExplanation] = useState<string>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const currentSubject = session ? session.subjects[session.currentSubjectIndex] : null;
  const currentState = currentSubject ? session?.subjectPhases[currentSubject] : null;

  const loadSession = useCallback(async () => {
    try {
      const s = await apiClient.get<Session>(`/courses/${courseId}/study`);
      setSession(s);
      if (s.status === 'ready-for-exam') { setView('all-done'); return; }
      const subj = s.subjects[s.currentSubjectIndex];
      if (!subj) { setView('all-done'); return; }
      const state = s.subjectPhases[subj];
      if (state.phase === 'theory') {
        await loadTheory(subj, state);
      } else {
        setView('question');
        await loadQuestion();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load session');
      setView('error');
    }
  }, [courseId]);

  const loadTheory = async (subject: string, state: SubjectState) => {
    if (state.theory) {
      setTheory({ subject, theory: state.theory, example: state.theoryExample || '' });
      setView('theory');
      return;
    }
    setView('loading');
    try {
      const data = await apiClient.post<{ subject: string; theory: string; example: string }>(`/courses/${courseId}/study/theory`);
      setTheory(data);
      setView('theory');
    } catch (err: any) {
      setError(err.message || 'Failed to load theory');
      setView('error');
    }
  };

  const handleTheoryDone = async () => {
    setLoading(true);
    try {
      const s = await apiClient.post<Session>(`/courses/${courseId}/study/theory/done`);
      setSession(s);
      await loadQuestion();
    } finally { setLoading(false); }
  };

  const loadQuestion = async () => {
    setView('loading');
    setAnswer('');
    setGrading(null);
    setEvent('');
    setReExplanation('');
    try {
      const data = await apiClient.post<{ question: Question; phase: string } & { readyForExam?: boolean; allDone?: boolean }>(`/courses/${courseId}/study/question`);
      if (data.readyForExam || data.allDone) { setView('all-done'); return; }
      setQuestion(data.question);
      setView('question');
    } catch (err: any) {
      setError(err.message || 'Failed to load question');
      setView('error');
    }
  };

  const handleSubmit = async () => {
    if (!question || !answer.trim()) return;
    setLoading(true);
    try {
      const data = await apiClient.post<{ grading: GradingResult; event: string; reExplanation?: string; session: Session }>(
        `/courses/${courseId}/study/answer`, { question, userAnswer: answer }
      );
      setGrading(data.grading);
      setEvent(data.event);
      setReExplanation(data.reExplanation || '');
      setSession(data.session);
      if (data.event === 'all-mastered') setView('all-done');
      else if (data.event === 'subject-mastered') setView('subject-done');
      else setView('feedback');
    } catch (err: any) {
      setError(err.message || 'Failed to submit answer');
    } finally { setLoading(false); }
  };

  useEffect(() => { loadSession(); }, [loadSession]);

  const progressPct = session
    ? Math.round((session.currentSubjectIndex / session.subjects.length) * 100)
    : 0;

  const phaseBadge = (phase: string) => {
    const map: Record<string, string> = { easy: 'bg-green-100 text-green-700', medium: 'bg-yellow-100 text-yellow-700', hard: 'bg-red-100 text-red-700', theory: 'bg-blue-100 text-blue-700' };
    return map[phase] || 'bg-gray-100 text-gray-600';
  };

  if (view === 'error') return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
      <p className="text-red-500 font-medium">{error}</p>
      {error.includes('topics') && <Link to={`/courses/${courseId}/materials`} className="btn-primary">Add topics in Materials</Link>}
      <Link to="/dashboard" className="btn-secondary">Back to dashboard</Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between">
          <Link to="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">← Dashboard</Link>
          {session && (
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span>Subject {session.currentSubjectIndex + 1} of {session.subjects.length}</span>
              {currentState && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${phaseBadge(currentState.phase)}`}>
                  {currentState.phase}
                </span>
              )}
            </div>
          )}
        </div>
        {session && (
          <div className="h-1 bg-gray-100">
            <div className="h-1 bg-brand-500 transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">

        {/* Loading */}
        {view === 'loading' && (
          <div className="text-center py-20">
            <div className="inline-block w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-4" />
            <p className="text-gray-500">Preparing your study session…</p>
          </div>
        )}

        {/* Theory */}
        {view === 'theory' && theory && (
          <div className="space-y-4">
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Theory</span>
                <h2 className="font-bold text-xl text-gray-900">{theory.subject}</h2>
              </div>
              <div className="prose prose-gray prose-sm max-w-none">
                {theory.theory.split('\n').map((p, i) => p ? <p key={i} className="text-gray-700 leading-relaxed mb-3">{p}</p> : null)}
              </div>
            </div>
            {theory.example && (
              <div className="card p-6 border-l-4 border-brand-400">
                <h3 className="font-semibold text-gray-900 mb-2">Example</h3>
                <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono bg-gray-50 p-3 rounded-lg">{theory.example}</pre>
              </div>
            )}
            <button onClick={handleTheoryDone} disabled={loading} className="btn-primary w-full justify-center py-3">
              {loading ? 'Loading…' : 'Got it — start practising →'}
            </button>
          </div>
        )}

        {/* Question */}
        {view === 'question' && question && (
          <div className="space-y-4">
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${phaseBadge(question.difficulty)}`}>{question.difficulty}</span>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{question.type}</span>
                <span className="text-xs text-gray-400 ml-auto">{question.subject}</span>
              </div>
              <p className="text-gray-900 text-base font-medium leading-relaxed whitespace-pre-wrap">{question.text}</p>
            </div>

            {/* Answer input by type */}
            <div className="card p-5">
              {question.type === 'multiple-choice' && question.options ? (
                <div className="space-y-2">
                  {question.options.map((opt) => (
                    <label key={opt} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${answer === opt.charAt(0) ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                      <input type="radio" name="mcq" value={opt.charAt(0)} checked={answer === opt.charAt(0)} onChange={e => setAnswer(e.target.value)} className="mt-0.5 accent-brand-600" />
                      <span className="text-sm text-gray-800">{opt}</span>
                    </label>
                  ))}
                </div>
              ) : question.type === 'true-false' ? (
                <div className="flex gap-3">
                  {['True', 'False'].map(v => (
                    <button key={v} onClick={() => setAnswer(v)}
                      className={`flex-1 py-3 rounded-lg border font-medium text-sm transition-colors ${answer === v ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                      {v}
                    </button>
                  ))}
                </div>
              ) : question.type === 'coding' ? (
                <div>
                  <p className="text-xs text-gray-400 mb-2">Write your code below:</p>
                  <textarea
                    className="input font-mono text-sm resize-y bg-gray-900 text-green-400 border-gray-700"
                    rows={10}
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    placeholder="# Write your code here..."
                    spellCheck={false}
                  />
                </div>
              ) : (
                <div>
                  <p className="text-xs text-gray-400 mb-2">Write your answer:</p>
                  <textarea className="input resize-y" rows={5} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Type your answer here..." />
                </div>
              )}

              <button onClick={handleSubmit} disabled={loading || !answer.trim()} className="btn-primary w-full justify-center py-2.5 mt-4">
                {loading ? 'Checking…' : 'Submit answer'}
              </button>
            </div>
          </div>
        )}

        {/* Feedback */}
        {view === 'feedback' && grading && question && (
          <div className="space-y-4">
            <div className={`card p-6 border-l-4 ${grading.isCorrect ? 'border-green-400' : 'border-red-400'}`}>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">{grading.isCorrect ? '✓' : '✗'}</span>
                <span className={`font-semibold ${grading.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                  {grading.isCorrect ? 'Correct!' : 'Not quite'} · {grading.score}/100
                </span>
              </div>
              <p className="text-gray-700 text-sm leading-relaxed">{grading.feedback}</p>
            </div>

            {!grading.isCorrect && (
              <div className="card p-5 bg-blue-50 border-blue-200">
                <h4 className="font-medium text-gray-900 mb-1 text-sm">Correct answer</h4>
                <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">{grading.correctAnswer}</pre>
                {grading.explanation && <p className="text-sm text-gray-600 mt-2">{grading.explanation}</p>}
              </div>
            )}

            {reExplanation && (
              <div className="card p-5 border-amber-200 bg-amber-50">
                <h4 className="font-medium text-amber-800 mb-2 text-sm">Let's go over this again</h4>
                <p className="text-sm text-amber-900 leading-relaxed whitespace-pre-wrap">{reExplanation}</p>
              </div>
            )}

            <div className="flex gap-2">
              {currentState && (
                <div className="text-xs text-gray-400 flex items-center gap-1">
                  {currentState.consecutiveCorrect > 0 && <span className="text-green-600">{currentState.consecutiveCorrect} correct in a row</span>}
                </div>
              )}
              <button onClick={loadQuestion} className="btn-primary ml-auto">Next question →</button>
            </div>
          </div>
        )}

        {/* Subject mastered */}
        {view === 'subject-done' && grading && (
          <div className="card p-8 text-center">
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Subject mastered!</h2>
            <p className="text-gray-500 mb-6">{currentSubject} is complete. Moving to the next topic.</p>
            <button onClick={loadSession} className="btn-primary px-8">Continue →</button>
          </div>
        )}

        {/* All done — ready for exam */}
        {view === 'all-done' && (
          <div className="card p-8 text-center">
            <div className="text-5xl mb-4">🏆</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">All subjects covered!</h2>
            <p className="text-gray-500 mb-6">You've worked through every topic. Time to test yourself with a full practice exam.</p>
            <button
              onClick={async () => {
                setLoading(true);
                try {
                  const exam = await apiClient.post<{ id: string }>(`/courses/${courseId}/exams/generate`);
                  navigate(`/courses/${courseId}/exam/${exam.id}`);
                } catch (err: any) {
                  setError(err.message);
                } finally { setLoading(false); }
              }}
              disabled={loading}
              className="btn-primary px-8 py-3"
            >
              {loading ? 'Generating exam…' : 'Generate practice exam →'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
