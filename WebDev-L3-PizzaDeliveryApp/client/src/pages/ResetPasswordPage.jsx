import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LockKeyhole, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [doneMessage, setDoneMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post(`/auth/reset-password/${token}`, { password });
      setDoneMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="card auth-card">
        <span className="badge badge-gold">Secure Password Reset</span>
        <h1 style={{ margin: '10px 0 6px', fontSize: '1.75rem' }}>Set New Password</h1>
        <p style={{ margin: '0 0 22px', color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
          Choose a strong password (minimum 8 characters including at least 1 number).
        </p>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {doneMessage ? (
          <div>
            <div className="alert alert-success">
              <CheckCircle2 size={18} />
              <span>{doneMessage}</span>
            </div>
            <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
              Sign In with New Password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="rp-pass">New Password</label>
              <input
                id="rp-pass"
                className="input"
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters + 1 number"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="rp-confirm">Confirm New Password</label>
              <input
                id="rp-confirm"
                className="input"
                type="password"
                required
                minLength={8}
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              <LockKeyhole size={17} />
              {loading ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
