import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  ShoppingBag,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import PizzaVisualPreview from '../components/PizzaVisualPreview';

const STEPS = [
  { num: 1, key: 'base', title: 'Pizza Base', subtitle: 'Choose 1 of 5 crusts' },
  { num: 2, key: 'sauce', title: 'Signature Sauce', subtitle: 'Choose 1 of 5 sauces' },
  { num: 3, key: 'cheese', title: 'Artisan Cheese', subtitle: 'Choose cheese type' },
  { num: 4, key: 'veggie', title: 'Fresh Vegetables', subtitle: 'Multi-select toppings' },
];

export default function CustomPizzaBuilder() {
  const location = useLocation();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { showToast } = useAuth();

  const [options, setOptions] = useState({ bases: [], sauces: [], cheeses: [], veggies: [] });
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);

  const [selectedBaseId, setSelectedBaseId] = useState('');
  const [selectedSauceId, setSelectedSauceId] = useState('');
  const [selectedCheeseId, setSelectedCheeseId] = useState('');
  const [selectedVeggieIds, setSelectedVeggieIds] = useState([]);
  const [customName, setCustomName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/menu')
      .then((res) => {
        const opts = res.data.options || { bases: [], sauces: [], cheeses: [], veggies: [] };
        setOptions(opts);

        const preset = location.state?.preset;
        if (preset) {
          const b = opts.bases.find((i) => i.name === preset.baseName && i.stock > 0);
          const s = opts.sauces.find((i) => i.name === preset.sauceName && i.stock > 0);
          const c = opts.cheeses.find((i) => i.name === preset.cheeseName && i.stock > 0);
          const vs = (preset.veggieNames || [])
            .map((vn) => opts.veggies.find((i) => i.name === vn && i.stock > 0))
            .filter(Boolean)
            .map((v) => v._id);

          if (b) setSelectedBaseId(b._id);
          if (s) setSelectedSauceId(s._id);
          if (c) setSelectedCheeseId(c._id);
          setSelectedVeggieIds(vs);
          setCustomName(`Custom ${preset.name}`);
        } else {
          const firstBase = opts.bases.find((i) => i.stock > 0);
          if (firstBase) setSelectedBaseId(firstBase._id);
        }
      })
      .catch(() => setError('Could not load live ingredient inventory.'))
      .finally(() => setLoading(false));
  }, [location.state]);

  const selectedBase = useMemo(
    () => options.bases.find((b) => b._id === selectedBaseId) || null,
    [options.bases, selectedBaseId]
  );
  const selectedSauce = useMemo(
    () => options.sauces.find((s) => s._id === selectedSauceId) || null,
    [options.sauces, selectedSauceId]
  );
  const selectedCheese = useMemo(
    () => options.cheeses.find((c) => c._id === selectedCheeseId) || null,
    [options.cheeses, selectedCheeseId]
  );
  const selectedVeggies = useMemo(
    () => options.veggies.filter((v) => selectedVeggieIds.includes(v._id)),
    [options.veggies, selectedVeggieIds]
  );

  const unitPrice =
    (selectedBase?.price || 0) +
    (selectedSauce?.price || 0) +
    (selectedCheese?.price || 0) +
    selectedVeggies.reduce((sum, v) => sum + v.price, 0);

  const toggleVeggie = (id) => {
    setSelectedVeggieIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canAdvance = () => {
    if (step === 1) return Boolean(selectedBase);
    if (step === 2) return Boolean(selectedSauce);
    if (step === 3) return Boolean(selectedCheese);
    return true;
  };

  const handleAddToOrder = (goToCheckout = false) => {
    setError('');
    if (!selectedBase || !selectedSauce || !selectedCheese) {
      setError('Please complete Steps 1, 2, and 3 (Base, Sauce, and Cheese) first.');
      return;
    }

    const sortedVeggies = [...selectedVeggieIds].sort().join(',');
    const cartKey = `custom:${selectedBase._id}:${selectedSauce._id}:${selectedCheese._id}:${sortedVeggies}`;

    addItem({
      cartKey,
      type: 'custom',
      name: customName.trim() || `Custom ${selectedBase.name} Pizza`,
      unitPrice,
      baseId: selectedBase._id,
      sauceId: selectedSauce._id,
      cheeseId: selectedCheese._id,
      veggieIds: selectedVeggieIds,
      base: selectedBase,
      sauce: selectedSauce,
      cheese: selectedCheese,
      veggies: selectedVeggies,
    });

    showToast(`Added "${customName.trim() || 'Custom Pizza'}" to your order summary!`);
    if (goToCheckout) {
      navigate('/checkout');
    }
  };

  const renderOptionsList = (list, isMulti, selectedVal, onSelect) => (
    <div className="option-grid">
      {list.map((item) => {
        const isSelected = isMulti ? selectedVal.includes(item._id) : selectedVal === item._id;
        const outOfStock = item.stock <= 0;
        const lowStock = item.stock > 0 && item.stock < item.threshold;
        return (
          <button
            key={item._id}
            type="button"
            disabled={outOfStock}
            className={`option-card ${isSelected ? 'selected' : ''}`}
            onClick={() => onSelect(item._id)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.96rem' }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    background: item.colorHex,
                    border: '1px solid rgba(0,0,0,0.18)',
                    flexShrink: 0,
                  }}
                />
                {item.name}
              </span>
              <span className="tabular" style={{ fontWeight: 800, color: 'var(--terracotta)' }}>
                +₹{item.price}
              </span>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', lineHeight: 1.45 }}>
              {item.description}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <span
                className={`badge ${
                  outOfStock ? 'badge-danger' : lowStock ? 'badge-gold' : 'badge-basil'
                }`}
              >
                {outOfStock ? 'Out of Stock' : `${item.stock} ${item.unit} left`}
              </span>
              {isSelected && (
                <span className="badge badge-terracotta">
                  <Check size={12} /> Selected
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="container" style={{ padding: '32px 24px 72px' }}>
      <div style={{ marginBottom: 24 }}>
        <span className="badge badge-terracotta">
          <Sparkles size={13} /> 4-Step Interactive Pizza Studio
        </span>
        <h1 style={{ margin: '8px 0 6px', fontSize: '2.1rem' }}>Build Your Custom Pizza</h1>
        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
          Select your base, sauce, cheese, and as many fresh vegetables as you like. Every choice updates your pizza preview & price live.
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card card-pad">Loading live kitchen ingredients...</div>
      ) : (
        <div className="builder-layout">
          {/* Left: 4-Step Selector */}
          <div>
            <div className="step-tabs">
              {STEPS.map((s) => {
                const completed =
                  (s.num === 1 && selectedBase) ||
                  (s.num === 2 && selectedSauce) ||
                  (s.num === 3 && selectedCheese) ||
                  (s.num === 4 && selectedVeggies.length > 0);
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setStep(s.num)}
                    className={`step-tab ${step === s.num ? 'active' : ''} ${completed ? 'completed' : ''}`}
                  >
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--terracotta)' }}>
                      STEP {s.num}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', marginTop: 2 }}>{s.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                      {s.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="card card-pad">
              {step === 1 && (
                <>
                  <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
                    Step 1 · Choose Your Pizza Base ({options.bases.length} options)
                  </h2>
                  <p style={{ margin: '0 0 18px', color: 'var(--ink-soft)', fontSize: '0.9rem' }}>
                    Every dough is hand-stretched and stone-baked at 450°C.
                  </p>
                  {renderOptionsList(options.bases, false, selectedBaseId, setSelectedBaseId)}
                </>
              )}

              {step === 2 && (
                <>
                  <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
                    Step 2 · Choose Your House Sauce ({options.sauces.length} options)
                  </h2>
                  <p style={{ margin: '0 0 18px', color: 'var(--ink-soft)', fontSize: '0.9rem' }}>
                    Small-batch sauces simmered fresh every morning.
                  </p>
                  {renderOptionsList(options.sauces, false, selectedSauceId, setSelectedSauceId)}
                </>
              )}

              {step === 3 && (
                <>
                  <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
                    Step 3 · Choose Your Cheese Type ({options.cheeses.length} options)
                  </h2>
                  <p style={{ margin: '0 0 18px', color: 'var(--ink-soft)', fontSize: '0.9rem' }}>
                    Artisanal dairy and plant-based melts for the ideal stretch.
                  </p>
                  {renderOptionsList(options.cheeses, false, selectedCheeseId, setSelectedCheeseId)}
                </>
              )}

              {step === 4 && (
                <>
                  <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
                    Step 4 · Choose Vegetables (Multiple Select · {selectedVeggies.length} chosen)
                  </h2>
                  <p style={{ margin: '0 0 18px', color: 'var(--ink-soft)', fontSize: '0.9rem' }}>
                    Tap as many fresh, wood-roasted toppings as you want — or keep it classic.
                  </p>
                  {renderOptionsList(options.veggies, true, selectedVeggieIds, toggleVeggie)}
                </>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 24,
                  paddingTop: 18,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={step === 1}
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                >
                  <ChevronLeft size={17} /> Previous Step
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!canAdvance()}
                    onClick={() => setStep((s) => Math.min(4, s + 1))}
                  >
                    Next Step <ChevronRight size={17} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-basil"
                    onClick={() => handleAddToOrder(true)}
                  >
                    <ShoppingBag size={17} /> Review Order Summary (₹{unitPrice})
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Live Visual Preview + Recipe Card */}
          <aside className="card card-pad" style={{ position: 'sticky', top: 90 }}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <PizzaVisualPreview
                size={250}
                base={selectedBase}
                sauce={selectedSauce}
                cheese={selectedCheese}
                veggies={selectedVeggies}
              />
            </div>

            <div className="field" style={{ marginBottom: 14 }}>
              <label htmlFor="custom-name">Name Your Creation (optional)</label>
              <input
                id="custom-name"
                className="input"
                type="text"
                placeholder="e.g., Spicy Sourdough Fiesta"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                borderBottom: '1px solid var(--border)',
                padding: '12px 0',
                fontSize: '0.86rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Base:</span>
                <strong>{selectedBase ? `${selectedBase.name} (₹${selectedBase.price})` : 'Select in Step 1'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Sauce:</span>
                <strong>{selectedSauce ? `${selectedSauce.name} (₹${selectedSauce.price})` : 'Select in Step 2'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Cheese:</span>
                <strong>{selectedCheese ? `${selectedCheese.name} (₹${selectedCheese.price})` : 'Select in Step 3'}</strong>
              </div>
              <div>
                <div style={{ color: 'var(--ink-muted)', marginBottom: 4 }}>
                  Vegetables ({selectedVeggies.length}):
                </div>
                {selectedVeggies.length === 0 ? (
                  <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>None selected yet</span>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedVeggies.map((v) => (
                      <span key={v._id} className="badge badge-basil">
                        {v.name} (+₹{v.price})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                margin: '16px 0',
              }}
            >
              <span style={{ fontWeight: 700 }}>Pizza Total</span>
              <span className="font-display tabular" style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--terracotta)' }}>
                ₹{unitPrice}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedBase || !selectedSauce || !selectedCheese}
                onClick={() => handleAddToOrder(true)}
              >
                <ShoppingBag size={17} /> Add & Go to Order Summary
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={!selectedBase || !selectedSauce || !selectedCheese}
                onClick={() => handleAddToOrder(false)}
              >
                Add Another Pizza
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
