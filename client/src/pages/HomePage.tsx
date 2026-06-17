import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { firebaseUser } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">ET</span>
            </div>
            <span className="font-bold text-xl text-gray-900">ExamTutor</span>
          </div>
          <div className="flex gap-3">
            {firebaseUser ? (
              <Link to="/dashboard" className="btn-primary">Go to dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Sign in</Link>
                <Link to="/register" className="btn-primary">Get started free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900 leading-tight mb-6">
          Learn smarter.<br />
          <span className="text-brand-600">Ace your exam.</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10 max-w-2xl mx-auto">
          Upload your course materials and let an AI tutor walk you through every subject —
          adapting to your pace, drilling weak spots, and generating practice exams in the style of your real exam.
        </p>
        <Link to="/register" className="btn-primary text-base px-8 py-3">
          Start studying for free
        </Link>

        <div className="mt-24 grid grid-cols-3 gap-8 text-left">
          {[
            { icon: '📚', title: 'Learns from your materials', desc: 'Upload your syllabus, notes, past exams, and solutions. The AI only asks what\'s actually in your course.' },
            { icon: '🎯', title: 'Adapts to your level', desc: 'Starts easy, increases difficulty as you improve. Explains again if you\'re stuck.' },
            { icon: '📝', title: 'Exam-style practice', desc: 'Generates full mock exams that match the style of your real past exams, then analyses your results.' },
          ].map(f => (
            <div key={f.title} className="card p-6">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
