import { useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorText, button, field, message } from './RoundLayout';

export function AccountSettings() {
  const { user, updateUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [yearOfStudy, setYearOfStudy] = useState(user?.yearOfStudy ? String(user.yearOfStudy) : '');
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdNotice, setPwdNotice] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  async function saveProfile(e) {
    e.preventDefault();
    setProfileNotice('');
    setProfileError('');
    const trimmed = fullName.trim();
    if (!trimmed) {
      setProfileError('Enter your full name.');
      return;
    }
    setSavingProfile(true);
    try {
      const payload = { fullName: trimmed, yearOfStudy: yearOfStudy ? Number(yearOfStudy) : null };
      const { data } = await api.put('/me', payload);
      updateUser?.(data);
      setFullName(data.fullName);
      setProfileNotice('Profile details updated.');
    } catch (err) {
      setProfileError(message(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwdNotice('');
    setPwdError('');
    if (newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await api.put('/me/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdNotice('Password updated successfully.');
    } catch (err) {
      setPwdError(message(err));
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <>
      <Card>
        <h2>Account details</h2>
        <form onSubmit={saveProfile} className="space-y-3">
          <label className="block">Email
            <input className={field} value={user?.email ?? ''} disabled readOnly />
          </label>
          <label className="block">Full name
            <input className={field} required maxLength={150} value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label className="block">Year of study
            <select className={field} value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)}>
              <option value="">Prefer not to say</option>
              {[1, 2, 3, 4].map((y) => <option key={y} value={String(y)}>Year {y}</option>)}
            </select>
          </label>
          <ErrorText>{profileError}</ErrorText>
          {profileNotice && <p className="pf-notice" role="status">{profileNotice}</p>}
          <button type="submit" disabled={savingProfile} className={button}>Save profile</button>
        </form>
      </Card>

      <Card>
        <h2>Change password</h2>
        <form onSubmit={savePassword} className="space-y-3">
          <label className="block">Current password
            <input className={field} type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </label>
          <label className="block">New password
            <input className={field} type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </label>
          <label className="block">Confirm new password
            <input className={field} type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </label>
          <ErrorText>{pwdError}</ErrorText>
          {pwdNotice && <p className="pf-notice" role="status">{pwdNotice}</p>}
          <button type="submit" disabled={savingPwd} className={button}>Update password</button>
        </form>
      </Card>
    </>
  );
}
