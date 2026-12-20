import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, CreditCard, Lock } from 'lucide-react';
import api from '../services/api';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function RazorpayModal({ session, user, onSuccess, onClose, onError }) {
  const [processing, setProcessing] = useState(false);
  const [method, setMethod] = useState('upi');

  // If live Razorpay Test Mode keys are configured on backend, open official Razorpay Checkout widget
  useEffect(() => {
    if (!session || session.razorpay.mode !== 'razorpay_live_test') return;

    let cancelled = false;
    (async () => {
      const loaded = await loadRazorpayScript();
      if (!loaded || cancelled) {
        onError('Could not load Razorpay Checkout SDK. Check your internet connection.');
        onClose();
        return;
      }

      const options = {
        key: session.razorpay.keyId,
        amount: session.razorpay.amount,
        currency: session.razorpay.currency,
        name: 'Forno Vivo Pizzeria',
        description: `Order ${session.order.orderNumber}`,
        order_id: session.razorpay.razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: session.order.phone || '',
        },
        theme: { color: '#C84B31' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/orders/verify-payment', {
              orderId: session.order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            onSuccess(verifyRes.data);
          } catch (err) {
            onError(err.response?.data?.message || 'Payment verification failed.');
            onClose();
          }
        },
        modal: {
          ondismiss: () => onClose(),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    })();

    return () => {
      cancelled = true;
    };
  }, [session, user, onSuccess, onClose, onError]);

  if (!session || session.razorpay.mode === 'razorpay_live_test') {
    return null;
  }

  const handleSandboxOutcome = async (outcome) => {
    setProcessing(true);
    try {
      const payRes = await api.post('/orders/sandbox-pay', {
        orderId: session.order._id,
        outcome,
      });

      const verifyRes = await api.post('/orders/verify-payment', {
        orderId: session.order._id,
        ...payRes.data,
      });

      onSuccess(verifyRes.data);
    } catch (err) {
      onError(err.response?.data?.message || 'Payment was declined in Razorpay Test Mode.');
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Razorpay Test Mode Checkout">
      <div className="modal-card">
        {/* Razorpay Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0F2557, #1E40AF)',
            color: '#fff',
            padding: '22px 24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}>
                Razorpay Checkout · Test Mode
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 3 }}>Forno Vivo Pizzeria</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>Amount Payable</div>
              <div className="tabular" style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                ₹{session.order.totalAmount}
              </div>
            </div>
          </div>
          <div
            className="mono"
            style={{
              marginTop: 12,
              fontSize: '0.76rem',
              background: 'rgba(255,255,255,0.12)',
              padding: '6px 10px',
              borderRadius: 8,
              display: 'inline-block',
            }}
          >
            Order Ref: {session.razorpay.razorpayOrderId}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: 24 }}>
          <div
            style={{
              background: '#EFF6FF',
              border: '1px solid #BFDBFE',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: '0.82rem',
              color: '#1E3A8A',
              marginBottom: 18,
              display: 'flex',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <ShieldCheck size={18} style={{ flexShrink: 0 }} />
            <span>
              <strong>Test Mode Active:</strong> Click <strong>Success</strong> below to generate a signed Razorpay
              test payment and confirm your order with HMAC-SHA256 verification.
            </span>
          </div>

          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
              SELECT TEST PAYMENT METHOD
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                { id: 'upi', label: 'UPI / QR' },
                { id: 'card', label: 'Test Card' },
                { id: 'netbanking', label: 'Netbanking' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 10,
                    border: method === m.id ? '2px solid #1E40AF' : '1px solid var(--border-strong)',
                    background: method === m.id ? '#EFF6FF' : '#fff',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    color: method === m.id ? '#1E40AF' : 'var(--ink)',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 14,
              marginBottom: 20,
              background: 'var(--surface-muted)',
              fontSize: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 4 }}>
              <CreditCard size={16} />
              {method === 'upi' && 'success@razorpay (Test VPA)'}
              {method === 'card' && '4111 •••• •••• 1111 (Visa Test)'}
              {method === 'netbanking' && 'HDFC Bank — Razorpay Test Sandbox'}
            </div>
            <div style={{ color: 'var(--ink-muted)', fontSize: '0.8rem' }}>
              No real money will be charged. Stock is decremented only upon verified success.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-basil"
              style={{ flex: 1 }}
              disabled={processing}
              onClick={() => handleSandboxOutcome('success')}
            >
              <CheckCircle2 size={18} />
              {processing ? 'Verifying...' : 'Success (Confirm Order)'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={processing}
              onClick={() => handleSandboxOutcome('failure')}
            >
              <XCircle size={17} />
              Failure
            </button>
          </div>

          <div
            style={{
              marginTop: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.76rem',
              color: 'var(--ink-muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Lock size={13} /> Secured by Razorpay HMAC-SHA256
            </span>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--ink-muted)',
                cursor: 'pointer',
                textDecoration: 'underline',
                fontSize: '0.78rem',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
