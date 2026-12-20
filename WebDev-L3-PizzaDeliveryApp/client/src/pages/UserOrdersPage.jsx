import React, { useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Radio, PackageCheck, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import OrderTrackerStepper from '../components/OrderTrackerStepper';

export default function UserOrdersPage() {
  const { socket, showToast } = useAuth();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders/my');
      setOrders(res.data.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const poll = setInterval(loadOrders, 15000);
    return () => clearInterval(poll);
  }, [loadOrders]);

  useEffect(() => {
    if (!socket) return undefined;
    const onStatusUpdate = (updated) => {
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === updated._id);
        return exists ? prev.map((o) => (o._id === updated._id ? updated : o)) : [updated, ...prev];
      });
      showToast(`Real-time update: ${updated.orderNumber} → ${updated.status}`);
    };
    socket.on('order:statusUpdated', onStatusUpdate);
    return () => socket.off('order:statusUpdated', onStatusUpdate);
  }, [socket, showToast]);

  return (
    <div className="container" style={{ padding: '32px 24px 72px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 24,
        }}
      >
        <div>
          <span className="badge badge-basil">
            <Radio size={13} /> Live WebSocket Connected
          </span>
          <h1 style={{ margin: '8px 0 4px', fontSize: '2.1rem' }}>Your Orders & Real-Time Status</h1>
          <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
            Status changes made by the kitchen admin appear here instantaneously without refreshing.
          </p>
        </div>

        <button type="button" className="btn btn-outline btn-sm" onClick={loadOrders}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {location.state?.newOrderNumber && (
        <div className="alert alert-success">
          <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
          <span>
            <strong>Payment Confirmed!</strong> Your order{' '}
            <span className="mono">{location.state.newOrderNumber}</span> has been transmitted to
            our wood-fired kitchen and inventory has been updated.
          </span>
        </div>
      )}

      {loading ? (
        <div className="card card-pad">Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: '52px 24px' }}>
          <PackageCheck size={42} style={{ color: 'var(--ink-muted)', margin: '0 auto 12px' }} />
          <h2 style={{ margin: '0 0 8px' }}>No orders yet</h2>
          <p style={{ color: 'var(--ink-soft)', marginBottom: 20 }}>
            Build your first custom pizza and watch the live kitchen tracker in action!
          </p>
          <Link to="/builder" className="btn btn-primary">
            <Sparkles size={16} /> Craft Your First Pizza
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {orders.map((order) => (
            <article key={order._id} className="card card-pad">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontWeight: 800, fontSize: '1.15rem' }}>
                      {order.orderNumber}
                    </span>
                    <span className="badge badge-terracotta">{order.status}</span>
                    <span className="badge badge-basil">Paid · Razorpay</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                    Placed {new Date(order.createdAt).toLocaleString()} · Payment ID:{' '}
                    <span className="mono">{order.razorpayPaymentId}</span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div className="font-display tabular" style={{ fontSize: '1.4rem', fontWeight: 800 }}>
                    ₹{order.totalAmount}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {order.deliveryAddress}
                  </div>
                </div>
              </div>

              <OrderTrackerStepper status={order.status} />

              <div
                style={{
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--ink-muted)', marginBottom: 6 }}>
                    ITEMS ORDERED
                  </div>
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'var(--surface-muted)',
                        padding: '10px 12px',
                        borderRadius: 10,
                        marginBottom: 8,
                        fontSize: '0.84rem',
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>
                        {item.quantity}× {item.name} — ₹{item.unitPrice * item.quantity}
                      </div>
                      <div style={{ color: 'var(--ink-soft)', marginTop: 4, fontSize: '0.8rem' }}>
                        {item.base?.name} · {item.sauce?.name} · {item.cheese?.name}
                        {item.veggies?.length > 0 && ` · Veggies: ${item.veggies.map((v) => v.name).join(', ')}`}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--ink-muted)', marginBottom: 6 }}>
                    STATUS TIMELINE
                  </div>
                  {(order.statusHistory || []).map((entry, idx) => (
                    <div
                      key={idx}
                      style={{
                        fontSize: '0.82rem',
                        padding: '6px 0',
                        borderBottom: '1px dashed var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <span>
                        <strong>{entry.status}</strong> — {entry.note}
                      </span>
                      <span style={{ color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                        {new Date(entry.updatedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
