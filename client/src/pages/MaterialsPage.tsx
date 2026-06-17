import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiClient, uploadFile } from '../services/apiClient';

interface Materials {
  topicsText: string; mainStudyMaterialText: string;
  previousExamsText: string; solutionsText: string;
  homeworkText: string; videoLinks: string[];
}

const SECTIONS = [
  { key: 'topicsText', icon: '📋', title: 'Course Topics / Syllabus', desc: 'Paste your syllabus or list of topics — one per line. This is the backbone of your study plan.', placeholder: '1. Introduction\n2. Arrays and Linked Lists\n3. Sorting Algorithms\n...' },
  { key: 'mainStudyMaterialText', icon: '📖', title: 'Main Study Material', desc: 'Paste from your textbook, lecture notes, or study guide. The AI uses this to explain theory.', placeholder: 'Paste your notes, summaries, or textbook sections here...', hasUpload: true, category: 'mainStudyMaterial' },
  { key: 'previousExamsText', icon: '📝', title: 'Previous Exams', desc: 'Paste past exam questions. This calibrates question style and difficulty.', placeholder: 'Paste previous exam questions here...', hasUpload: true, category: 'previousExams' },
  { key: 'solutionsText', icon: '✅', title: 'Solutions / Answer Key', desc: 'Paste official solutions or rubrics. Used to grade your answers accurately.', placeholder: 'Paste solutions or grading rubrics here...', hasUpload: true, category: 'solutions' },
  { key: 'homeworkText', icon: '📐', title: 'Homework / Exercises', desc: 'Paste homework problems or exercises. Helps identify recurring practice themes.', placeholder: 'Paste homework assignments here...', hasUpload: true, category: 'homework' },
] as const;

export default function MaterialsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [materials, setMaterials] = useState<Materials>({
    topicsText: '', mainStudyMaterialText: '', previousExamsText: '',
    solutionsText: '', homeworkText: '', videoLinks: [],
  });
  const [videoInput, setVideoInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get<Partial<Materials>>(`/courses/${courseId}/materials`).then(data => {
      if (data) setMaterials(prev => ({ ...prev, ...data, videoLinks: data.videoLinks ?? prev.videoLinks }));
    }).catch(() => {});
  }, [courseId]);

  const handleSave = async (): Promise<boolean> => {
    setSaving(true);
    setError('');
    try {
      await apiClient.put(`/courses/${courseId}/materials`, {
        ...materials,
        videoLinks: materials.videoLinks ?? [],
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return true;
    } catch (err: any) {
      setError(err.message || 'Save failed');
      return false;
    } finally { setSaving(false); }
  };

  const addVideo = () => {
    const url = videoInput.trim();
    if (!url) return;
    setMaterials(m => ({ ...m, videoLinks: [...m.videoLinks, url] }));
    setVideoInput('');
  };

  const handleUpload = async (file: File, category: string) => {
    setUploading(category);
    try {
      await uploadFile(`/courses/${courseId}/materials/upload`, file, category);
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally { setUploading(null); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">← Dashboard</Link>
          <div className="flex items-center gap-3">
            {error && <span className="text-sm text-red-500">{error}</span>}
            {saved && <span className="text-sm text-green-600">Saved!</span>}
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save materials'}
            </button>
            <button onClick={async () => { const ok = await handleSave(); if (ok) navigate(`/courses/${courseId}/study`); }} className="btn-secondary">
              Save & Start studying →
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Course Materials</h1>
          <p className="text-gray-500 text-sm mt-1">The more you add, the better the AI can teach and test you. Topics and study material are most important.</p>
        </div>

        {SECTIONS.map(section => (
          <div key={section.key} className="card p-5">
            <div className="flex items-start gap-3 mb-3">
              <span className="text-2xl">{section.icon}</span>
              <div>
                <h3 className="font-semibold text-gray-900">{section.title}</h3>
                <p className="text-sm text-gray-500">{section.desc}</p>
              </div>
            </div>
            <textarea
              className="input font-mono text-xs resize-y"
              rows={5}
              placeholder={section.placeholder}
              value={materials[section.key]}
              onChange={e => setMaterials(m => ({ ...m, [section.key]: e.target.value }))}
            />
            {'hasUpload' in section && section.hasUpload && (
              <div className="mt-2 flex items-center gap-2">
                <label className="btn-secondary text-xs cursor-pointer">
                  {uploading === (section as any).category ? 'Uploading…' : 'Upload PDF'}
                  <input type="file" accept=".pdf,.txt" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f, (section as any).category); e.target.value = ''; }}
                    disabled={!!uploading} />
                </label>
                <span className="text-xs text-gray-400">PDF upload stores the file. Paste text for AI analysis.</span>
              </div>
            )}
          </div>
        ))}

        {/* Video links */}
        <div className="card p-5">
          <div className="flex items-start gap-3 mb-3">
            <span className="text-2xl">🎥</span>
            <div>
              <h3 className="font-semibold text-gray-900">Video Links</h3>
              <p className="text-sm text-gray-500">Add YouTube or lecture video URLs. Stored for reference.</p>
            </div>
          </div>
          <div className="flex gap-2 mb-3">
            <input className="input" placeholder="https://youtube.com/..." value={videoInput} onChange={e => setVideoInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addVideo())} />
            <button onClick={addVideo} className="btn-secondary whitespace-nowrap">Add</button>
          </div>
          {(materials.videoLinks ?? []).length > 0 && (
            <ul className="space-y-1">
              {(materials.videoLinks ?? []).map((url, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline truncate">{url}</a>
                  <button onClick={() => setMaterials(m => ({ ...m, videoLinks: (m.videoLinks ?? []).filter((_, j) => j !== i) }))}
                    className="text-gray-400 hover:text-red-500 flex-shrink-0">✕</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
