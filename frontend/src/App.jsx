
import { useEffect } from 'react';
import './shell.css';

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Link,
  matchPath,
  useLocation,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminRoute } from './components/AdminRoute';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { NewSession } from './pages/NewSession';
import { SessionTest } from './pages/SessionTest';
import { SessionReport } from './pages/SessionReport';
import { PracticeNotebook } from './pages/PracticeNotebook';
import { Profile } from './pages/Profile';

// Admin pages
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { Users } from './pages/admin/Users';
import { Questions } from './pages/admin/Questions';
import { CodingProblems } from './pages/admin/CodingProblems';
import { Feedback } from './pages/admin/Feedback';
import { Analytics } from './pages/admin/Analytics';

const pageTitles = [
  ['/admin/login', 'Admin Login'],
  ['/admin/dashboard', 'Admin Dashboard'],
  ['/admin/users', 'User Management'],
  ['/admin/questions', 'Question Management'],
  ['/dashboard', 'Practice dashboard'],
  ['/session/new', 'Choose a round'],
  ['/session/:id/report', 'Session analysis'],
  ['/session/:id', 'Assessment round'],
  ['/notebook/:id?', 'Practice notebook'],
  ['/profile', 'Profile'],
  ['/login', 'Sign in'],
  ['/register', 'Create an account'],
  ['/', 'Dashboard'],
];

function PageTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = pageTitles.find(([pattern]) =>
      matchPath(pattern, pathname)
    );

    document.title = (page?.[1] ?? 'Page not found') + ' · DevReady';
  }, [pathname]);

  return null;
}

function MissingPage() {
  return (
    <section className="shell-missing">
      <span>404</span>
      <h1>Page not found</h1>
      <p>This link does not lead to a DevReady page.</p>
      <Link className="dr-button" to="/dashboard">
        Go to dashboard
      </Link>
    </section>
  );
}

function AppLayout() {
  const { pathname } = useLocation();
  const isAdminPage = pathname.startsWith('/admin');

  return (
    <div className="product-shell">
      <PageTitle />

      <a className="shell-skip" href="#workspace-main">
        Skip to content
      </a>

      {!isAdminPage && <Navbar />}

      <main id="workspace-main" tabIndex={-1}>
        <Routes>
          {/* Student public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Admin routes */}
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route
            path="/admin/dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <Users />
              </AdminRoute>
            }
          />

          <Route
            path="/admin/questions"
            element={
              <AdminRoute>
                <Questions />
              </AdminRoute>
            }
          />
          <Route
  path="/admin/coding-problems"
  element={
    <AdminRoute>
      <CodingProblems />
    </AdminRoute>
  }
/>
<Route
  path="/admin/feedback"
  element={
    <AdminRoute>
      <Feedback />
    </AdminRoute>
  }
/>
<Route
  path="/admin/analytics"
  element={
    <AdminRoute>
      <Analytics />
    </AdminRoute>
  }
/>

          {/* Student protected routes */}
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

          <Route
            path="/notebook/:id?"
            element={
              <ProtectedRoute>
                <PracticeNotebook />
              </ProtectedRoute>
            }
          />

          {/* Default routes */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<MissingPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayout />
      </Router>
    </AuthProvider>
  );
}
