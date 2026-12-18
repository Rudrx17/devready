import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalQuestions: 0,
    codingProblems: 0,
    totalSessions: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchStats() {
      try {
        const { data } = await api.get('/admin/dashboard/stats');
        setStats(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load dashboard statistics.'
        );
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  const navigation = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: '▦' },
    { label: 'User Management', path: '/admin/users', icon: '♙' },
    { label: 'Question Management', path: '/admin/questions', icon: '▤' },
    { label: 'Coding Problems', path: '/admin/coding-problems', icon: '</>' },
    { label: 'Feedback', path: '/admin/feedback', icon: '✉' },
    { label: 'Analytics', path: '/admin/analytics', icon: '▥' },
  ];

  const cards = [
    { title: 'Total Users', value: stats.totalUsers, icon: '♙' },
    { title: 'Total Questions', value: stats.totalQuestions, icon: '▤' },
    { title: 'Coding Problems', value: stats.codingProblems, icon: '</>' },
    { title: 'Total Sessions', value: stats.totalSessions, icon: '◷' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 md:flex">

      {/* Sidebar */}
      <aside className="w-full border-r border-slate-200 bg-white md:min-h-screen md:w-64 md:shrink-0">
        <div className="border-b border-slate-100 p-6">
          <h1 className="text-2xl font-bold text-blue-700">
            DevReady
          </h1>
          <p className="mt-1 text-xs font-medium tracking-wider text-slate-400">
            ADMINISTRATION
          </p>
        </div>

        <nav className="space-y-2 p-4">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          {navigation.map((item) => {
            const active = location.pathname === item.path;

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="w-6 text-center">{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <button
            onClick={handleLogout}
            className="w-full rounded-lg px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 md:px-8">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Dashboard Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor and manage your DevReady platform.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
              {(user?.fullName || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">
                {user?.fullName || 'Administrator'}
              </p>
              <p className="text-xs text-slate-500">Administrator</p>
            </div>
          </div>
        </header>

        <div className="p-6 md:p-8">
          <h3 className="mb-2 text-lg font-semibold text-slate-800">
            Platform Statistics
          </h3>
          <p className="mb-7 text-sm text-slate-500">
            Here's an overview of your platform activity.
          </p>

          {loading && (
            <p className="text-slate-500">Loading statistics...</p>
          )}

          {error && (
            <p className="mb-5 rounded-lg bg-red-50 p-4 text-red-600">
              {error}
            </p>
          )}

          {!loading && !error && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {card.title}
                    </p>
                    <span className="text-xl text-blue-600">
                      {card.icon}
                    </span>
                  </div>

                  <p className="mt-4 text-3xl font-bold text-slate-800">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-semibold text-slate-800">
              Welcome to DevReady Administration
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Use the sidebar to manage registered users, questions,
              coding problems, feedback and platform analytics.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
