import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import RefundPage from './pages/RefundPage';
import DashboardPage from './pages/DashboardPage';
import CreateCoursePage from './pages/CreateCoursePage';
import MaterialsPage from './pages/MaterialsPage';
import StudyPage from './pages/StudyPage';
import MockExamPage from './pages/MockExamPage';
import ExamResultsPage from './pages/ExamResultsPage';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading…</div>;
  return firebaseUser ? <>{children}</> : <Navigate to="/login" replace />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading…</div>;
  return !firebaseUser ? <>{children}</> : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
          <Route path="/courses/new" element={<PrivateRoute><CreateCoursePage /></PrivateRoute>} />
          <Route path="/courses/:courseId/materials" element={<PrivateRoute><MaterialsPage /></PrivateRoute>} />
          <Route path="/courses/:courseId/study" element={<PrivateRoute><StudyPage /></PrivateRoute>} />
          <Route path="/courses/:courseId/exam/:examId" element={<PrivateRoute><MockExamPage /></PrivateRoute>} />
          <Route path="/courses/:courseId/exam/:examId/results/:resultId" element={<PrivateRoute><ExamResultsPage /></PrivateRoute>} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/refund" element={<RefundPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
