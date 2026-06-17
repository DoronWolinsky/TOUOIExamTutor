import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../services/apiClient';

export default function CreateCoursePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', examDate: '', knowledgeLevel: 'beginner', studyIntensity: 'normal',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const course = await apiClient.post<{ id: string }>('/courses', form);
      navigate(`/courses/${course.id}/materials`);
    } catch (err: any) {
      setError(err.message || 'Failed to create course');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-lg">
        <div className="mb-6">
          <Link to="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">← Dashboard</Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-3">Create a new course</h1>
          <p className="text-gray-500 text-sm mt-1">You'll add materials on the next screen.</p>
        </div>

        <div className="card p-6">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Course name</label>
              <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. Data Structures and Algorithms" />
            </div>
            <div>
              <label className="label">Exam date</label>
              <input className="input" type="date" value={form.examDate} onChange={e => set('examDate', e.target.value)} required min={new Date().toISOString().split('T')[0]} />
            </div>
            <div>
              <label className="label">Your current knowledge level</label>
              <select className="input" value={form.knowledgeLevel} onChange={e => set('knowledgeLevel', e.target.value)}>
                <option value="beginner">Beginner — starting from scratch</option>
                <option value="medium">Medium — know the basics</option>
                <option value="advanced">Advanced — need to fill gaps</option>
              </select>
            </div>
            <div>
              <label className="label">Study intensity</label>
              <select className="input" value={form.studyIntensity} onChange={e => set('studyIntensity', e.target.value)}>
                <option value="light">Light — 30–60 min/day</option>
                <option value="normal">Normal — 1–2 hours/day</option>
                <option value="intensive">Intensive — 3+ hours/day</option>
              </select>
            </div>
            <button className="btn-primary w-full justify-center py-2.5" type="submit" disabled={loading}>
              {loading ? 'Creating…' : 'Create course & add materials →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
