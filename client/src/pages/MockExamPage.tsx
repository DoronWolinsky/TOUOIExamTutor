import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/apiClient';

interface Question { id: string; subject: string; difficulty: string; type: string; text: string; options?: string[]; }
interface Exam { id: string; title: string; questions: Question[]; style: string; }

export default function MockExamPage() {
  const { courseId, examId } = useParams<{ courseId: string; examId: string }>();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get<Exam>(`/courses/${courseId}/exams/${examId}`).then(setExam).catch(e => setError(e.message));
  }, [courseId, examId]);

  const setAnswer = (qid: string, val: string) => setAnswers(a => ({ ...a, [qid]: val }));

  const handleSubmit = async () => {
    if (!exam) return;
    const unanswered = exam.questions.filter(q => !answers[q.id]);
    if (unanswered.length > 0 && !confirm(`${unanswered.length} question(s) unanswered. Submit anyway?`)) return;
    setSubmitting(true);
    try {
      const result = await apiClient.post<{ id: string }>(`/courses/${courseId}/exams/${examId}/submit`, { answers });
      navigate(`/courses/${courseId}/exam/${examId}/results/${result.id}`);
    } catch (err: any) {
      setError(err.message || 'Submit failed');
      setSubmitting(false);
    }
  };

  if (!exam) return <div className="min-h-screen flex items-center justify-center text-gray-400">{error || 'Loading exam…'}</div>;

  const answered = Object.keys(answers).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-gray-900">{exam.title}</h1>
            <p className="text-xs text-gray-500">{exam.questions.length} questions · {exam.style}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{answered}/{exam.questions.length} answered</span>
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary">
              {submitting ? 'Grading…' : 'Submit exam'}
            </button>
          </div>
        </div>
        <div className="h-1 bg-gray-100">
          <div className="h-1 bg-brand-500 transition-all" style={{ width: `${(answered / exam.questions.length) * 100}%` }} />
        </div>
      </header>

      {error && <div className="max-w-3xl mx-auto px-6 pt-4 text-red-500 text-sm">{error}</div>}

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        {exam.questions.map((q, i) => (
          <div key={q.id} className="card p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-bold text-gray-400">Q{i + 1}</span>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{q.subject}</span>
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{q.difficulty}</span>
              {answers[q.id] && <span className="ml-auto text-xs text-green-500">✓ answered</span>}
            </div>
            <p className="text-gray-900 font-medium mb-4 whitespace-pre-wrap">{q.text}</p>

            {q.type === 'multiple-choice' && q.options ? (
              <div className="space-y-2">
                {q.options.map(opt => (
                  <label key={opt} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${answers[q.id] === opt.charAt(0) ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <input type="radio" name={q.id} value={opt.charAt(0)} checked={answers[q.id] === opt.charAt(0)} onChange={e => setAnswer(q.id, e.target.value)} className="accent-brand-600" />
                    <span className="text-sm">{opt}</span>
                  </label>
                ))}
              </div>
            ) : q.type === 'true-false' ? (
              <div className="flex gap-3">
                {['True', 'False'].map(v => (
                  <button key={v} onClick={() => setAnswer(q.id, v)}
                    className={`flex-1 py-2.5 rounded-lg border font-medium text-sm transition-colors ${answers[q.id] === v ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                    {v}
                  </button>
                ))}
              </div>
            ) : q.type === 'coding' ? (
              <textarea
                className="input font-mono text-sm resize-y bg-gray-900 text-green-400 border-gray-700"
                rows={8}
                value={answers[q.id] || ''}
                onChange={e => setAnswer(q.id, e.target.value)}
                placeholder="# Write your code here..."
                spellCheck={false}
              />
            ) : (
              <textarea
                className="input resize-y"
                rows={4}
                value={answers[q.id] || ''}
                onChange={e => setAnswer(q.id, e.target.value)}
                placeholder="Write your answer here..."
              />
            )}
          </div>
        ))}

        <button onClick={handleSubmit} disabled={submitting} className="btn-primary w-full justify-center py-3 text-base">
          {submitting ? 'Grading all answers…' : 'Submit exam'}
        </button>
      </main>
    </div>
  );
}
