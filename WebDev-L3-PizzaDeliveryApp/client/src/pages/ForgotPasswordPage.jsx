import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="card auth-card">
        <span className="badge badge-gold">Password Recovery</span>
        <h1 style={{ margin: '10px 0 6px', fontSize: '1.75rem' }}>Forgot your password?</h1>
        <p style={{ margin: '0 0 22px', color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
          Enter your registered email and we will send a secure 15-minute password reset link.
        </p>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {result ? (
          <div>
            <div className="alert alert-success">
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>{result.message}</span>
            </div>

            {result.devPreviewUrl && (
              <div className="alert alert-info" style={{ flexDirection: 'column', gap: 10 }}>
                <span>
                  <strong>Dev Mailbox Link:</strong> Click below to complete the password reset flow immediately:
                </span>
                <a href={result.devPreviewUrl} className="btn btn-primary btn-sm">
                  <ExternalLink size={14} /> Open Reset Password Link
                </a>
              </div>
            )}

            <Link to="/login" className="btn btn-outline" style={{ width: '100%' }}>
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="fp-email">Registered Email</label>
              <input
                id="fp-email"
                className="input"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              <KeyRound size={17} />
              {loading ? 'Sending Reset Link...' : 'Send Password Reset Link'}
            </button>

            <div style={{ marginTop: 16, textAlign: 'center', fontSize: '0.88rem' }}>
              <Link to="/login" style={{ color: 'var(--ink-soft)' }}>
                ← Back to Customer Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
