import { useState } from 'react';
import { changeAdminPassword } from '../api.js';

export default function AdminPassword({ password, onChanged }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setBusy(true);
    try {
      await changeAdminPassword(password, { currentPassword, newPassword });
      onChanged(newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatus('Admin password updated! Use your new password next time you sign in.');
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setBusy(false);
    }
  };

  const inputType = show ? 'text' : 'password';

  return (
    <div className="admin-media-section">
      <form className="admin-upload-card admin-pw-card" onSubmit={handleSubmit}>
        <h2>Change Admin Password</h2>
        <p className="admin-sub">
          Update the password required to access the 3M Admin Portal.
        </p>

        <label>
          Current Password
          <input
            type={inputType}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="off"
            disabled={busy}
          />
        </label>

        <label>
          New Password (at least 6 characters)
          <input
            type={inputType}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
            maxLength={128}
            autoComplete="new-password"
            disabled={busy}
          />
        </label>

        <label>
          Confirm New Password
          <input
            type={inputType}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            maxLength={128}
            autoComplete="new-password"
            disabled={busy}
          />
        </label>

        <label className="admin-check">
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
            disabled={busy}
          />
          Show passwords
        </label>

        <div className="admin-upload-actions">
          <button className="btn primary" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </button>
          {status && <span className="note sent">{status}</span>}
        </div>
        {error && <p className="note error" role="alert">{error}</p>}
      </form>
    </div>
  );
}
