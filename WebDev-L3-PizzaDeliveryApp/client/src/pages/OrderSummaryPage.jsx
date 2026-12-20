import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  AlertCircle,
  MapPin,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import RazorpayModal from '../components/RazorpayModal';

export default function OrderSummaryPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    taxAmount,
    deliveryFee,
    totalAmount,
  } = useCart();
  const { user, showToast } = useAuth();
  const navigate = useNavigate();

  const [deliveryAddress, setDeliveryAddress] = useState(user?.defaultAddress || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [razorpaySession, setRazorpaySession] = useState(null);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payloadItems = items.map((item) =>
        item.type === 'signature'
          ? { type: 'signature', pizzaId: item.pizzaId, quantity: item.quantity }
          : {
              type: 'custom',
              name: item.name,
              quantity: item.quantity,
              baseId: item.baseId,
              sauceId: item.sauceId,
              cheeseId: item.cheeseId,
              veggieIds: item.veggieIds || [],
            }
      );

      const res = await api.post('/orders/checkout', {
        items: payloadItems,
        deliveryAddress,
        phone,
        notes,
      });

      setRazorpaySession(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start Razorpay checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSuccess = (verifyData) => {
    setRazorpaySession(null);
    clearCart();
    showToast(`Order ${verifyData.order.orderNumber} confirmed! Kitchen notified in real time.`);
    navigate('/orders', { state: { newOrderNumber: verifyData.order.orderNumber } });
  };

  return (
    <div className="container" style={{ padding: '32px 24px 72px' }}>
      <div style={{ marginBottom: 24 }}>
        <span className="badge badge-terracotta">Pre-Payment Review</span>
        <h1 style={{ margin: '8px 0 6px', fontSize: '2.1rem' }}>Order Summary & Checkout</h1>
        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
          Review your custom and signature pizzas before completing payment via Razorpay Test Mode.
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: '56px 24px' }}>
          <ShoppingBag size={42} style={{ color: 'var(--ink-muted)', margin: '0 auto 12px' }} />
          <h2 style={{ margin: '0 0 8px' }}>Your pizza box is empty</h2>
          <p style={{ color: 'var(--ink-soft)', marginBottom: 22 }}>
            Choose a signature variety from the menu or craft your own custom pizza.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/builder" className="btn btn-primary">
              <Sparkles size={16} /> Build Custom Pizza
            </Link>
            <Link to="/dashboard" className="btn btn-outline">
              Browse Signature Menu
            </Link>
          </div>
        </div>
      ) : (
        <div className="builder-layout">
          {/* Left: Itemized Pizza Breakdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {items.map((item) => (
              <div key={item.cartKey} className="card card-pad">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{item.name}</h3>
                      <span className={`badge ${item.type === 'custom' ? 'badge-terracotta' : 'badge-gold'}`}>
                        {item.type === 'custom' ? 'Custom Built' : 'Signature'}
                      </span>
                    </div>
                    <div style={{ marginTop: 8, fontSize: '0.85rem', color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                      {item.base && (
                        <div>
                          <strong>Base:</strong> {item.base.name}
                        </div>
                      )}
                      {item.sauce && (
                        <div>
                          <strong>Sauce:</strong> {item.sauce.name}
                        </div>
                      )}
                      {item.cheese && (
                        <div>
                          <strong>Cheese:</strong> {item.cheese.name}
                        </div>
                      )}
                      <div>
                        <strong>Vegetables:</strong>{' '}
                        {item.veggies && item.veggies.length > 0
                          ? item.veggies.map((v) => v.name).join(', ')
                          : 'None'}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="tabular" style={{ fontWeight: 800, fontSize: '1.15rem' }}>
                      ₹{item.unitPrice * item.quantity}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      ₹{item.unitPrice} each
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateQuantity(item.cartKey, -1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="tabular" style={{ fontWeight: 800, minWidth: 24, textAlign: 'center' }}>
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateQuantity(item.cartKey, 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => removeItem(item.cartKey)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Delivery Details + Price Breakdown + Razorpay Trigger */}
          <form className="card card-pad" onSubmit={handleCheckout} style={{ position: 'sticky', top: 90 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={19} style={{ color: 'var(--terracotta)' }} />
              Delivery & Billing
            </h2>

            <div className="field">
              <label htmlFor="chk-address">Delivery Address</label>
              <textarea
                id="chk-address"
                className="textarea"
                rows={3}
                required
                placeholder="Flat / Street, Landmark, City & PIN"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="chk-phone">Contact Phone</label>
              <input
                id="chk-phone"
                className="input"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="chk-notes">Kitchen / Delivery Notes (optional)</label>
              <input
                id="chk-notes"
                className="input"
                type="text"
                placeholder="Extra chili flakes, ring bell once..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                borderBottom: '1px solid var(--border)',
                padding: '14px 0',
                margin: '16px 0',
                fontSize: '0.9rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-soft)' }}>Subtotal</span>
                <span className="tabular">₹{subtotal}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-soft)' }}>GST (5%)</span>
                <span className="tabular">₹{taxAmount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-soft)' }}>Delivery Fee {subtotal >= 599 && '(Free!)'}</span>
                <span className="tabular">{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: 8,
                  borderTop: '1px dashed var(--border-strong)',
                  fontWeight: 800,
                  fontSize: '1.15rem',
                }}
              >
                <span>Grand Total</span>
                <span className="tabular" style={{ color: 'var(--terracotta)' }}>
                  ₹{totalAmount}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              <CreditCard size={19} />
              {submitting ? 'Creating Razorpay Order...' : `Pay ₹${totalAmount} via Razorpay`}
            </button>
            <div style={{ textAlign: 'center', fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 10 }}>
              Razorpay Test Mode · Inventory is automatically decremented on confirmed payment.
            </div>
          </form>
        </div>
      )}

      {razorpaySession && (
        <RazorpayModal
          session={razorpaySession}
          user={user}
          onSuccess={handlePaymentSuccess}
          onClose={() => setRazorpaySession(null)}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
}
