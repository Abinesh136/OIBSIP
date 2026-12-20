import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, Mail, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function LoginPage() {
  const { loginUser, showToast } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState('');
  const [resendInfo, setResendInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerifyEmail('');
    setResendInfo(null);
    setLoading(true);
    try {
      const data = await loginUser(email, password);
      showToast(`Welcome back, ${data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      const resp = err.response?.data;
      setError(resp?.message || 'Login failed.');
      if (resp?.needsVerification) {
        setNeedsVerifyEmail(resp.email || email);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await api.post('/auth/resend-verification', { email: needsVerifyEmail });
      setResendInfo(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend verification email.');
    }
  };

  return (
    <div className="auth-shell">
      <div className="card auth-card">
        <div style={{ marginBottom: 22 }}>
          <span className="badge badge-terracotta">Customer Portal</span>
          <h1 style={{ margin: '10px 0 6px', fontSize: '1.85rem' }}>Welcome Back</h1>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
            Sign in with your verified email to order & track pizzas live.
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div>{error}</div>
              {needsVerifyEmail && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={handleResend}
                >
                  <Mail size={14} /> Resend Verification Email
                </button>
              )}
            </div>
          </div>
        )}

        {resendInfo && (
          <div className="alert alert-success" style={{ flexDirection: 'column', gap: 8 }}>
            <span>{resendInfo.message}</span>
            {resendInfo.devPreviewUrl && (
              <a href={resendInfo.devPreviewUrl} className="btn btn-primary btn-sm">
                <ExternalLink size={14} /> Open Verification Link
              </a>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              className="input"
              type="email"
              required
              placeholder="customer@fornovivo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="login-password">Password</label>
              <Link
                to="/forgot-password"
                style={{ fontSize: '0.82rem', color: 'var(--terracotta)', fontWeight: 600 }}
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              className="input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            <LogIn size={18} />
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            padding: 12,
            borderRadius: 12,
            background: 'var(--surface-muted)',
            border: '1px dashed var(--border-strong)',
            fontSize: '0.8rem',
            color: 'var(--ink-soft)',
          }}
        >
          <strong>Demo Customer:</strong>{' '}
          <button
            type="button"
            onClick={() => {
              setEmail('customer@fornovivo.com');
              setPassword('User@123');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--terracotta)',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0,
            }}
          >
            Fill customer@fornovivo.com / User@123
          </button>
        </div>

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
          New to Forno Vivo?{' '}
          <Link to="/register" style={{ color: 'var(--terracotta)', fontWeight: 700 }}>
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
