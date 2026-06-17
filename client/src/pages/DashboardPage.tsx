import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import UpgradeButton from '../components/UpgradeButton';

interface Course {
  id: string; name: string; examDate: string;
  knowledgeLevel: string; studyIntensity: string; createdAt: string;
}

export default function DashboardPage() {
  const { profile, limits, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const justUpgraded = searchParams.get('upgraded') === 'true';

  useEffect(() => {
    apiClient.get<Course[]>('/courses').then(setCourses).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (justUpgraded) {
      refreshProfile();
      setSearchParams({}, { replace: true });
    }
  }, [justUpgraded, refreshProfile, setSearchParams]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this course and all its data?')) return;
    setDeleting(id);
    try {
      await apiClient.delete(`/courses/${id}`);
      setCourses(c => c.filter(x => x.id !== id));
    } finally { setDeleting(null); }
  };

  const daysUntil = (date: string) => {
    const d = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    return d > 0 ? `${d} days left` : d === 0 ? 'Today!' : 'Past';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">ET</span>
            </div>
            <span className="font-bold text-xl text-gray-900">ExamTutor</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{profile?.name}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${profile?.plan === 'paid' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
              {profile?.plan === 'paid' ? 'Pro' : 'Free'}
            </span>
            <button onClick={() => logout().then(() => navigate('/'))} className="text-sm text-gray-500 hover:text-gray-700">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {justUpgraded && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl px-5 py-4 mb-6 flex items-center gap-3">
            <span className="text-2xl">🎉</span>
            <div>
              <p className="font-semibold">Welcome to ExamTutor Pro!</p>
              <p className="text-sm text-green-700">You now have access to 10 courses and unlimited AI generations.</p>
            </div>
          </div>
        )}

        {profile?.plan === 'free' && (
          <div className="bg-brand-50 border border-brand-200 rounded-xl px-5 py-4 mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-brand-900">Free plan</p>
              <p className="text-sm text-brand-700">1 course · 10 AI generations. Upgrade for 10 courses and unlimited AI.</p>
            </div>
            <UpgradeButton className="btn-primary whitespace-nowrap" />
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
            {limits && (
              <p className="text-sm text-gray-500 mt-1">
                {courses.length} / {limits.maxCourses} courses · {profile?.generationCount ?? 0} AI generations used
              </p>
            )}
          </div>
          {courses.length < (limits?.maxCourses ?? 1) && (
            <Link to="/courses/new" className="btn-primary">+ New course</Link>
          )}
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading…</div>
        ) : courses.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="text-4xl mb-4">🎓</div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No courses yet</h2>
            <p className="text-gray-500 text-sm mb-6">Create your first course and start studying smarter.</p>
            <Link to="/courses/new" className="btn-primary">Create your first course</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map(course => (
              <div key={course.id} className="card p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-semibold text-gray-900 text-lg">{course.name}</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Exam: {new Date(course.examDate).toLocaleDateString()} ·{' '}
                    <span className={new Date(course.examDate) > new Date() ? 'text-brand-600 font-medium' : 'text-red-500'}>
                      {daysUntil(course.examDate)}
                    </span>
                  </p>
                  <div className="flex gap-2 mt-2">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{course.knowledgeLevel}</span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{course.studyIntensity}</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Link to={`/courses/${course.id}/study`} className="btn-primary text-xs px-3 py-1.5">Study</Link>
                  <Link to={`/courses/${course.id}/materials`} className="btn-secondary text-xs px-3 py-1.5">Materials</Link>
                  <button
                    onClick={() => handleDelete(course.id)}
                    disabled={deleting === course.id}
                    className="ml-auto text-xs text-red-400 hover:text-red-600 transition-colors"
                  >
                    {deleting === course.id ? '…' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
