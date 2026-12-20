import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, MailCheck, AlertCircle, ExternalLink } from 'lucide-react';
import api from '../services/api';

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    defaultAddress: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      setSuccessData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="card auth-card">
        <div style={{ marginBottom: 22 }}>
          <span className="badge badge-terracotta">Customer Registration</span>
          <h1 style={{ margin: '10px 0 6px', fontSize: '1.85rem' }}>Join Forno Vivo</h1>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
            Create your account to customize artisan pizzas and track deliveries live.
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        {successData ? (
          <div>
            <div className="alert alert-success">
              <MailCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Check your email to verify!</strong>
                <div style={{ marginTop: 4 }}>{successData.message}</div>
              </div>
            </div>

            {successData.devPreviewUrl && (
              <div className="alert alert-info" style={{ flexDirection: 'column', gap: 10 }}>
                <div>
                  <strong>Dev Mailbox Ready:</strong> Since external SMTP is not configured, you can
                  click your verification link directly below (or open <em>Dev Mail Inbox</em> at bottom-right):
                </div>
                <a href={successData.devPreviewUrl} className="btn btn-primary btn-sm">
                  <ExternalLink size={15} />
                  Click to Verify Email Now
                </a>
              </div>
            )}

            <Link to="/login" className="btn btn-outline" style={{ width: '100%' }}>
              Go to Customer Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                className="input"
                type="text"
                required
                placeholder="e.g., Priya Nair"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
                className="input"
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="reg-password">Password (min 8 chars, include a number)</label>
              <input
                id="reg-password"
                className="input"
                type="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="reg-phone">Phone Number (optional)</label>
              <input
                id="reg-phone"
                className="input"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              <UserPlus size={18} />
              {loading ? 'Creating Account...' : 'Register & Send Verification Email'}
            </button>

            <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
              Already verified?{' '}
              <Link to="/login" style={{ color: 'var(--terracotta)', fontWeight: 700 }}>
                Sign in here
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
