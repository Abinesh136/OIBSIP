import React, { useEffect, useState, useCallback } from 'react';
import { Mail, X, RefreshCw, ExternalLink, Trash2 } from 'lucide-react';
import api from '../services/api';

export default function DevMailboxDrawer() {
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadEmails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/dev-emails');
      setEmails(res.data.emails || []);
      setSmtpConfigured(Boolean(res.data.smtpConfigured));
    } catch {
      // ignore quietly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmails();
    const interval = setInterval(loadEmails, 8000);
    return () => clearInterval(interval);
  }, [loadEmails]);

  const handleClear = async () => {
    await api.delete('/auth/dev-emails');
    setEmails([]);
  };

  return (
    <>
      <button
        type="button"
        className="dev-mail-fab"
        onClick={() => {
          setOpen((v) => !v);
          loadEmails();
        }}
        title="Inspect Verification, Password Reset & Admin Low-Stock Emails"
      >
        <Mail size={17} />
        Dev Mail Inbox
        {emails.length > 0 && (
          <span
            style={{
              background: 'var(--terracotta)',
              color: '#fff',
              borderRadius: 999,
              padding: '2px 7px',
              fontSize: '0.74rem',
            }}
          >
            {emails.length}
          </span>
        )}
      </button>

      {open && (
        <aside className="dev-mail-drawer" aria-label="Developer Mail Inbox">
          <div
            style={{
              padding: '14px 16px',
              background: 'var(--ink)',
              color: '#fff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Email Outbox Inspector</div>
              <div style={{ fontSize: '0.74rem', opacity: 0.78 }}>
                {smtpConfigured ? 'SMTP Live + Local Mirror' : 'Zero-SMTP Dev Mailbox (Click links directly)'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={loadEmails}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }}
                title="Refresh"
              >
                <RefreshCw size={15} />
              </button>
              <button
                type="button"
                onClick={handleClear}
                style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', padding: 4 }}
                title="Clear inbox"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }}
                title="Close"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div style={{ padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {loading && emails.length === 0 && (
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', textAlign: 'center', padding: 20 }}>
                Loading emails...
              </div>
            )}
            {!loading && emails.length === 0 && (
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', textAlign: 'center', padding: 24 }}>
                No emails dispatched yet. Register a user, request a password reset, or trigger a low-stock alert to see emails here.
              </div>
            )}
            {emails.map((mail) => (
              <div
                key={mail._id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 12,
                  background: 'var(--surface-muted)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span
                    className={`badge ${
                      mail.category === 'stock_alert'
                        ? 'badge-danger'
                        : mail.category === 'verification'
                          ? 'badge-basil'
                          : 'badge-gold'
                    }`}
                  >
                    {mail.category.replace('_', ' ')}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                    {new Date(mail.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 6 }}>{mail.subject}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 2 }}>To: {mail.to}</div>
                <div
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--ink-soft)',
                    marginTop: 8,
                    whiteSpace: 'pre-line',
                    maxHeight: 90,
                    overflow: 'hidden',
                  }}
                >
                  {mail.text}
                </div>
                {mail.actionUrl && (
                  <a
                    href={mail.actionUrl}
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 10, width: '100%' }}
                    onClick={() => setOpen(false)}
                  >
                    <ExternalLink size={14} />
                    {mail.actionLabel || 'Open Action Link'}
                  </a>
                )}
              </div>
            ))}
          </div>
        </aside>
      )}
    </>
  );
}
