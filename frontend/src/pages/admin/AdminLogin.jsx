
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Brand } from '../../components/Navbar';
import { SignalArt } from '../../components/SignalArt';
import {
  ErrorText,
  button,
  field,
  message
} from '../../components/RoundLayout';

export function AdminLogin() {
  const auth = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();

    const values = Object.fromEntries(new FormData(e.currentTarget));

    setBusy(true);
    setError('');

    try {
      const user = await auth.login(values.email, values.password);

      if (user.role !== 'ADMIN') {
        auth.logout();
        setError('Access denied. Admin account required.');
        return;
      }

      navigate('/admin/dashboard', { replace: true });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="dr-auth">
      <aside>
        <Brand />
        <SignalArt />
        <h2>DevReady Administration.</h2>
      </aside>

      <div className="dr-auth-form">
        <h1>Admin Login</h1>
        <p>Sign in to manage the DevReady platform.</p>

        <form onSubmit={submit} className="max-w-md space-y-4">
          <label className="block">
            Admin Email
            <input
              type="email"
              name="email"
              required
              autoComplete="username"
              className={field}
            />
          </label>

          <label className="block">
            Password
            <input
              type="password"
              name="password"
              required
              maxLength={72}
              autoComplete="current-password"
              className={field}
            />
          </label>

          <ErrorText>{error}</ErrorText>

          <button className={button} disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in as Admin'}
          </button>
        </form>

        <Link className="dr-link" to="/login">
          Back to Student Login
        </Link>
      </div>
    </section>
  );
}
