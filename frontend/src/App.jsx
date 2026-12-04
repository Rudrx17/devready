import { useEffect } from 'react';
import './shell.css';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, matchPath, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { NewSession } from './pages/NewSession';
import { SessionTest } from './pages/SessionTest';
import { SessionReport } from './pages/SessionReport';
import { PracticeNotebook } from './pages/PracticeNotebook';
import { Profile } from './pages/Profile';

const pageTitles = [
  ['/dashboard', 'Practice dashboard'], ['/session/new', 'Choose a round'],
  ['/session/:id/report', 'Session analysis'], ['/session/:id', 'Assessment round'],
  ['/notebook/:id?', 'Practice notebook'], ['/profile', 'Profile'],
  ['/login', 'Sign in'], ['/register', 'Create an account'], ['/', 'Dashboard'],
];

function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pageTitles.find(([pattern]) => matchPath(pattern, pathname));
    document.title = (page?.[1] ?? 'Page not found') + ' · DevReady';
  }, [pathname]);
  return null;
}

function MissingPage() {
  return <section className="shell-missing"><span>404</span><h1>Page not found</h1>
    <p>This link does not lead to a DevReady page.</p>
    <Link className="dr-button" to="/dashboard">Go to dashboard</Link></section>;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="product-shell">
          <PageTitle/>
          <a className="shell-skip" href="#workspace-main">Skip to content</a>
          <Navbar />
          <main id="workspace-main" tabIndex={-1}>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Protected Assessment & Dashboard Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/session/new"
                element={
                  <ProtectedRoute>
                    <NewSession />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/session/:id"
                element={
                  <ProtectedRoute>
                    <SessionTest />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/session/:id/report"
                element={
                  <ProtectedRoute>
                    <SessionReport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route path="/notebook/:id?" element={<ProtectedRoute><PracticeNotebook/></ProtectedRoute>}/>

              {/* Default Redirect */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<MissingPage />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}
