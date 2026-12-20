import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';

// Deduplicate one-time token verification across React 18 StrictMode double-mounts
const verifyRequestCache = new Map();

function verifyEmailToken(token) {
  if (!verifyRequestCache.has(token)) {
    verifyRequestCache.set(
      token,
      api.get(`/auth/verify-email/${token}`).then((res) => res.data)
    );
  }
  return verifyRequestCache.get(token);
}

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    verifyEmailToken(token)
      .then((data) => {
        if (!cancelled) {
          setStatus('success');
          setMessage(data.message);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('error');
          setMessage(err.response?.data?.message || 'Verification failed or link expired.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="auth-shell">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        {status === 'verifying' && (
          <>
            <Loader2 size={40} style={{ color: 'var(--terracotta)', margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 8px' }}>Verifying your email...</h2>
            <p style={{ color: 'var(--ink-soft)', margin: 0 }}>Confirming your verification token securely.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 size={48} style={{ color: 'var(--basil)', margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 10px' }}>Email Verified!</h2>
            <p style={{ color: 'var(--ink-soft)', marginBottom: 24 }}>{message}</p>
            <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
              Proceed to Customer Login
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle size={48} style={{ color: 'var(--danger)', margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 10px' }}>Verification Link Invalid</h2>
            <p style={{ color: 'var(--ink-soft)', marginBottom: 24 }}>{message}</p>
            <Link to="/login" className="btn btn-outline" style={{ width: '100%' }}>
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
