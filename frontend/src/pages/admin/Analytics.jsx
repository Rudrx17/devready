
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

import {
  LayoutDashboard,
  Users,
  BookOpen,
  Code2,
  MessageSquare,
  BarChart3,
  LogOut,
  GraduationCap,
  Activity,
  CheckCircle,
  Clock,
  FileQuestion,
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626'];

export function Analytics() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const { data } = await api.get('/admin/analytics');
        setAnalytics(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load analytics. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, []);

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  const navigation = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', path: '/admin/users', icon: Users },
    { label: 'Question Management', path: '/admin/questions', icon: BookOpen },
    { label: 'Coding Problems', path: '/admin/coding-problems', icon: Code2 },
    { label: 'Feedback', path: '/admin/feedback', icon: MessageSquare },
    { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  ];

  const statCards = analytics
    ? [
        {
          title: 'Total Students',
          value: analytics.totalStudents,
          icon: GraduationCap,
          color: 'blue',
        },
        {
          title: 'Active Students',
          value: analytics.activeStudents,
          icon: Users,
          color: 'green',
        },
        {
          title: 'Total Questions',
          value: analytics.totalQuestions,
          icon: FileQuestion,
          color: 'purple',
        },
        {
          title: 'Total Sessions',
          value: analytics.totalSessions,
          icon: Activity,
          color: 'orange',
        },
      ]
    : [];

  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
  };

  const studentData = analytics
    ? [
        { name: 'Active', value: analytics.activeStudents || 0 },
        { name: 'Inactive', value: analytics.inactiveStudents || 0 },
      ]
    : [];

  const sessionData = analytics
    ? [
        { name: 'Completed', value: analytics.completedSessions || 0 },
        { name: 'In Progress', value: analytics.inProgressSessions || 0 },
        { name: 'Expired', value: analytics.expiredSessions || 0 },
      ]
    : [];

  const questionData = analytics
    ? [
        { name: 'Aptitude', value: analytics.aptitudeQuestions || 0 },
        { name: 'Coding', value: analytics.codingProblems || 0 },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 md:flex">

      {/* Sidebar */}
      <aside className="w-full border-r border-slate-200 bg-white md:min-h-screen md:w-64 md:shrink-0">
        <div className="border-b border-slate-100 p-6">
          <h1 className="text-2xl font-bold text-blue-700">DevReady</h1>
          <p className="mt-1 text-xs font-medium tracking-wider text-slate-400">
            ADMINISTRATION
          </p>
        </div>

        <nav className="space-y-2 p-4">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          {navigation.map((item) => {
            const Icon = item.icon;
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
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 md:px-8">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Platform Analytics
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor student performance and platform activity.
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

        <div className="space-y-8 p-6 md:p-8">

          {/* Page Introduction */}
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              Analytics Overview
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              A complete overview of students, questions, sessions and feedback.
            </p>
          </div>

          {loading && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
              Loading analytics...
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-600">
              {error}
            </div>
          )}

          {!loading && !error && analytics && (
            <>
              {/* Summary Cards */}
              <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <div
                      key={card.title}
                      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">
                          {card.title}
                        </p>
                        <div className={`rounded-lg p-3 ${colorClasses[card.color]}`}>
                          <Icon size={21} />
                        </div>
                      </div>
                      <p className="mt-4 text-3xl font-bold text-slate-800">
                        {card.value ?? 0}
                      </p>
                    </div>
                  );
                })}
              </section>

              {/* Student and Question Details */}
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-slate-800">
                    Student Statistics
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Active and inactive student accounts.
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-green-50 p-4">
                      <p className="text-sm text-green-700">Active Students</p>
                      <p className="mt-2 text-2xl font-bold text-green-700">
                        {analytics.activeStudents ?? 0}
                      </p>
                    </div>
                    <div className="rounded-lg bg-red-50 p-4">
                      <p className="text-sm text-red-700">Inactive Students</p>
                      <p className="mt-2 text-2xl font-bold text-red-700">
                        {analytics.inactiveStudents ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={studentData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={75}
                          label
                        >
                          {studentData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-slate-800">
                    Question Statistics
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Distribution of aptitude and coding questions.
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-purple-50 p-4">
                      <p className="text-sm text-purple-700">Aptitude Questions</p>
                      <p className="mt-2 text-2xl font-bold text-purple-700">
                        {analytics.aptitudeQuestions ?? 0}
                      </p>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-4">
                      <p className="text-sm text-blue-700">Coding Problems</p>
                      <p className="mt-2 text-2xl font-bold text-blue-700">
                        {analytics.codingProblems ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={questionData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={75}
                          label
                        >
                          {questionData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              {/* Session Statistics */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-slate-800">
                  Session Statistics
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Overview of student assessment sessions.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-green-50 p-4">
                    <CheckCircle className="text-green-600" size={22} />
                    <p className="mt-3 text-sm text-green-700">Completed</p>
                    <p className="mt-1 text-2xl font-bold text-green-700">
                      {analytics.completedSessions ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg bg-blue-50 p-4">
                    <Clock className="text-blue-600" size={22} />
                    <p className="mt-3 text-sm text-blue-700">In Progress</p>
                    <p className="mt-1 text-2xl font-bold text-blue-700">
                      {analytics.inProgressSessions ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg bg-red-50 p-4">
                    <Activity className="text-red-600" size={22} />
                    <p className="mt-3 text-sm text-red-700">Expired</p>
                    <p className="mt-1 text-2xl font-bold text-red-700">
                      {analytics.expiredSessions ?? 0}
                    </p>
                  </div>
                </div>

                <div className="mt-6 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sessionData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Weekly Activity */}
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-slate-800">
                    Weekly Session Activity
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Sessions started during the last 7 days.
                  </p>

                  <div className="mt-6 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.weeklySessions || []}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="total" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-semibold text-slate-800">
                    Weekly Student Registrations
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    New student registrations during the last 7 days.
                  </p>

                  <div className="mt-6 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.weeklyRegistrations || []}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="total" fill="#16a34a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>

              {/* Feedback Statistics */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-slate-800">
                  Feedback Analytics
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  AI-generated and template-generated feedback reports.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-blue-50 p-5">
                    <MessageSquare className="text-blue-600" size={22} />
                    <p className="mt-3 text-sm text-blue-700">Total Feedback</p>
                    <p className="mt-1 text-2xl font-bold text-blue-700">
                      {analytics.totalFeedback ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg bg-purple-50 p-5">
                    <Activity className="text-purple-600" size={22} />
                    <p className="mt-3 text-sm text-purple-700">Gemini Feedback</p>
                    <p className="mt-1 text-2xl font-bold text-purple-700">
                      {analytics.geminiFeedback ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg bg-orange-50 p-5">
                    <FileQuestion className="text-orange-600" size={22} />
                    <p className="mt-3 text-sm text-orange-700">Template Feedback</p>
                    <p className="mt-1 text-2xl font-bold text-orange-700">
                      {analytics.templateFeedback ?? 0}
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
