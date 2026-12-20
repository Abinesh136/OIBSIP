import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertCircle, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const { loginAdmin, showToast } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginAdmin(email, password);
      showToast(`Signed in to Admin Command Center as ${data.user.name}`);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell" style={{ background: 'linear-gradient(180deg, #f3eadc, #fbf7f0)' }}>
      <div className="card auth-card" style={{ borderColor: 'var(--ink)' }}>
        <div style={{ marginBottom: 22 }}>
          <span className="badge badge-dark">
            <ShieldCheck size={14} /> Restricted Kitchen Operations
          </span>
          <h1 style={{ margin: '12px 0 6px', fontSize: '1.85rem' }}>Admin Command Login</h1>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '0.9rem' }}>
            Dedicated portal for inventory management, automated stock alerts, and live order
            dispatch. Admin accounts cannot be created via customer registration.
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="admin-email">Admin Email</label>
            <input
              id="admin-email"
              className="input"
              type="email"
              required
              placeholder="admin@fornovivo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Admin Password</label>
            <input
              id="admin-password"
              className="input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-dark" style={{ width: '100%' }} disabled={loading}>
            <Lock size={17} />
            {loading ? 'Authenticating...' : 'Enter Admin Command Center'}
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
          <strong>Seeded Admin:</strong>{' '}
          <button
            type="button"
            onClick={() => {
              setEmail('admin@fornovivo.com');
              setPassword('Admin@123');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ink)',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0,
            }}
          >
            Fill admin@fornovivo.com / Admin@123
          </button>
        </div>
      </div>
    </div>
  );
}
