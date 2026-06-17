import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/apiClient';

interface GradedAnswer {
  question: { id: string; subject: string; type: string; difficulty: string; text: string };
  userAnswer: string;
  grading: { isCorrect: boolean; score: number; feedback: string; correctAnswer: string; explanation: string };
}
interface ExamResult {
  totalScore: number;
  perSubjectScores: Record<string, number>;
  gradedAnswers: GradedAnswer[];
  weakTopics: string[];
  analysis: string;
}

export default function ExamResultsPage() {
  const { courseId, examId, resultId } = useParams<{ courseId: string; examId: string; resultId: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<ExamResult | null>(null);
  const [error, setError] = useState('');
  const [generatingExam, setGeneratingExam] = useState(false);

  useEffect(() => {
    apiClient.get<ExamResult>(`/courses/${courseId}/exams/${examId}/results/${resultId}`)
      .then(setResult).catch(e => setError(e.message));
  }, [courseId, examId, resultId]);

  const handleNewExam = async () => {
    setGeneratingExam(true);
    try {
      const exam = await apiClient.post<{ id: string }>(`/courses/${courseId}/exams/generate`);
      navigate(`/courses/${courseId}/exam/${exam.id}`);
    } catch (err: any) {
      setError(err.message);
      setGeneratingExam(false);
    }
  };

  if (!result) return <div className="min-h-screen flex items-center justify-center text-gray-400">{error || 'Loading results…'}</div>;

  const scoreColor = result.totalScore >= 90 ? 'text-green-600' : result.totalScore >= 70 ? 'text-yellow-600' : 'text-red-600';
  const scoreBg = result.totalScore >= 90 ? 'bg-green-50 border-green-200' : result.totalScore >= 70 ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200';

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={`/courses/${courseId}/study`} className="text-sm text-gray-500 hover:text-gray-700">← Back to studying</Link>
          <Link to="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">Dashboard</Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        {/* Score overview */}
        <div className={`card p-8 text-center border ${scoreBg}`}>
          <div className={`text-6xl font-bold ${scoreColor} mb-2`}>{result.totalScore}%</div>
          <p className="text-gray-600">
            {result.totalScore >= 90 ? '🏆 Excellent! You\'re ready for the real exam.' :
             result.totalScore >= 70 ? '📈 Good progress. Keep practicing weak topics.' :
             '📚 Keep going — practice makes perfect.'}
          </p>
        </div>

        {/* AI Analysis */}
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-3">Analysis</h2>
          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{result.analysis}</p>
        </div>

        {/* Per-subject breakdown */}
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Score by subject</h2>
          <div className="space-y-3">
            {Object.entries(result.perSubjectScores).map(([subject, score]) => (
              <div key={subject}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700">{subject}</span>
                  <span className={`font-medium ${score >= 70 ? 'text-green-600' : 'text-red-500'}`}>{score}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className={`h-2 rounded-full transition-all ${score >= 70 ? 'bg-green-400' : 'bg-red-400'}`} style={{ width: `${score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weak topics */}
        {result.weakTopics.length > 0 && (
          <div className="card p-6 border-amber-200 bg-amber-50">
            <h2 className="font-semibold text-amber-800 mb-2">Topics to review</h2>
            <div className="flex flex-wrap gap-2">
              {result.weakTopics.map(t => (
                <span key={t} className="text-sm bg-amber-200 text-amber-800 px-3 py-1 rounded-full">{t}</span>
              ))}
            </div>
          </div>
        )}

        {/* Question-by-question review */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-4">Question review</h2>
          <div className="space-y-4">
            {result.gradedAnswers.map((g, i) => (
              <div key={g.question.id} className={`card p-5 border-l-4 ${g.grading.isCorrect ? 'border-green-400' : 'border-red-400'}`}>
                <div className="flex items-center gap-2 mb-2 text-xs">
                  <span className="font-bold text-gray-400">Q{i + 1}</span>
                  <span className="text-gray-500">{g.question.subject}</span>
                  <span className={`ml-auto font-medium ${g.grading.isCorrect ? 'text-green-600' : 'text-red-500'}`}>{g.grading.score}/100</span>
                </div>
                <p className="text-sm text-gray-800 font-medium mb-2">{g.question.text}</p>
                <div className="text-xs space-y-1">
                  <p><span className="text-gray-400">Your answer: </span><span className="text-gray-700 font-mono">{g.userAnswer || '(no answer)'}</span></p>
                  {!g.grading.isCorrect && <p><span className="text-gray-400">Correct: </span><span className="text-green-700 font-mono">{g.grading.correctAnswer}</span></p>}
                  <p className="text-gray-600 mt-1">{g.grading.feedback}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pb-8">
          {result.totalScore < 90 ? (
            <>
              <button onClick={handleNewExam} disabled={generatingExam} className="btn-primary flex-1 justify-center py-3">
                {generatingExam ? 'Generating…' : result.weakTopics.length > 0 ? 'Practice weak topics →' : 'Try another exam →'}
              </button>
              <Link to={`/courses/${courseId}/study`} className="btn-secondary flex-1 justify-center py-3 text-center">
                Continue studying
              </Link>
            </>
          ) : (
            <Link to="/dashboard" className="btn-primary flex-1 justify-center py-3 text-center">
              Back to dashboard 🎓
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
