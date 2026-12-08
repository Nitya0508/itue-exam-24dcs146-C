import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const QUICK_CITIES = ['Ahmedabad', 'Vadodara', 'Surat', 'Rajkot', 'Mumbai'];
const QUICK_WEIGHTS = [0.5, 2, 5, 10, 20];

export default function BookParcelPage() {
  const { token, customer, logout } = useAuth();
  const navigate = useNavigate();

  // Controlled inputs
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  // Hub list & API feedback state
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [cacheHeader, setCacheHeader] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);
  const [copied, setCopied] = useState(false);

  // Derived during render (not stored in separate state)
  const parsedWeight = Number(weightKg);
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const baseBreakdown = validWeight > 0 ? 50 + 20 * validWeight : 0;
  const estimatedCharge =
    validWeight > 0
      ? Math.round(baseBreakdown * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  useEffect(() => {
    let cancelled = false;

    async function loadHubs() {
      setHubsLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const xCache = res.headers.get('X-Cache');
        if (xCache && !cancelled) setCacheHeader(xCache);

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load hubs');

        if (!cancelled) {
          const list = data.hubs || [];
          setHubs(list);
          const firstOperational = list.find((h) => h.isOperational) || list[0];
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to fetch hubs');
        }
      } finally {
        if (!cancelled) setHubsLoading(false);
      }
    }

    loadHubs();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedHub = hubs.find((h) => h._id === originHubId);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setCopied(false);

    if (!originHubId) {
      setError('Please select an operational origin hub.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not book parcel');
      }

      setBookedParcel(data.parcel);
    } catch (err) {
      setError(err.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyTracking(id) {
    navigator.clipboard?.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">COUNTER BOOKING TERMINAL</div>
          <h1 className="page-title">Book a New Parcel</h1>
        </div>

        {cacheHeader && (
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              padding: '6px 12px',
              border: '2px solid var(--border)',
              borderRadius: '999px',
              background: cacheHeader === 'HIT' ? 'var(--pine-soft)' : 'var(--ochre-soft)',
              color: cacheHeader === 'HIT' ? '#14532D' : '#92400E',
            }}
          >
            HUB DIRECTORY · X-CACHE: {cacheHeader}
          </div>
        )}
      </div>

      <div className="book-grid">
        {/* Left: Interactive Booking Form */}
        <section className="stamp-card" style={{ padding: '26px' }}>
          {error && (
            <div className="alert alert-error" style={{ marginBottom: '18px' }}>
              {error}
            </div>
          )}

          {bookedParcel && (
            <div
              className="alert alert-success"
              style={{
                marginBottom: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '15px' }}>
                Waybill Confirmed &amp; Dispatched to SMS Queue!
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  background: '#FFFFFF',
                  padding: '10px 14px',
                  border: '2px solid var(--pine)',
                  borderRadius: '8px',
                }}
              >
                <div>
                  <div className="field-label">Assigned Tracking ID</div>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 800,
                      fontSize: '18px',
                      color: 'var(--ink)',
                    }}
                  >
                    {bookedParcel.trackingId}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCopyTracking(bookedParcel.trackingId)}
                  >
                    {copied ? 'Copied!' : 'Copy ID'}
                  </button>
                  <Link to="/my-parcels" className="btn btn-primary btn-sm">
                    Track Parcel
                  </Link>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Origin Hub */}
            <div className="field-group">
              <label className="field-label" htmlFor="origin-hub">
                Origin Dispatch Hub
              </label>
              <select
                id="origin-hub"
                className="field-select"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                {hubsLoading && <option value="">Loading hubs...</option>}
                {!hubsLoading && hubs.length === 0 && (
                  <option value="">No hubs found — run seed script</option>
                )}
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {hub.isOperational ? '' : '[OFFLINE]'}
                  </option>
                ))}
              </select>
            </div>

            {/* Destination City */}
            <div className="field-group">
              <label className="field-label" htmlFor="destination-city">
                Destination City
              </label>
              <input
                id="destination-city"
                type="text"
                className="field-input"
                placeholder="Enter destination city..."
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                required
              />
              <div className="chip-row">
                {QUICK_CITIES.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className={`quick-chip ${destinationCity === city ? 'active' : ''}`}
                    onClick={() => setDestinationCity(city)}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {/* Weight Kg + Slider */}
            <div className="field-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="field-label" htmlFor="weight-kg">
                  Parcel Weight (0.1 – 30 kg)
                </label>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700 }}>
                  {validWeight || 0} kg
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '14px', alignItems: 'center' }}>
                <input
                  id="weight-kg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  className="field-input"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
                <input
                  type="range"
                  min="0.5"
                  max="30"
                  step="0.5"
                  aria-label="Parcel weight slider"
                  className="weight-slider"
                  value={Math.min(30, Math.max(0.5, parsedWeight || 0.5))}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>

              <div className="chip-row">
                {QUICK_WEIGHTS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`quick-chip ${Number(weightKg) === w ? 'active' : ''}`}
                    onClick={() => setWeightKg(String(w))}
                  >
                    {w} kg
                  </button>
                ))}
              </div>
            </div>

            {/* Service Type Selector Cards */}
            <div className="field-group">
              <span className="field-label">Dispatch Tier</span>
              <div className="service-toggle-grid">
                <button
                  type="button"
                  className={`service-option ${serviceType === 'standard' ? 'active' : ''}`}
                  onClick={() => setServiceType('standard')}
                >
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '16px' }}>
                    Standard Ground
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    1.0× Rate · 2–4 Business Days
                  </div>
                </button>

                <button
                  type="button"
                  className={`service-option ${serviceType === 'express' ? 'active' : ''}`}
                  onClick={() => setServiceType('express')}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '16px' }}>
                      Express Air-Lane
                    </span>
                    <span className="express-stamp">1.5×</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Priority Handling · Next-Day
                  </div>
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                paddingTop: '8px',
                borderTop: '2px dashed var(--border-soft)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '15px' }}>
                Estimated charge: ₹{estimatedCharge}
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting || hubsLoading}>
                {submitting ? 'Issuing Waybill...' : 'Confirm & Book Parcel'}
              </button>
            </div>
          </form>
        </section>

        {/* Right: Live Perforated Waybill Ticket Preview */}
        <aside className="waybill-ticket" aria-label="Live waybill preview">
          <div className="waybill-header">
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.14em', color: '#D6C8B8' }}>
                LIVE WAYBILL PREVIEW
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px' }}>
                SWIFTPARCEL AIRBILL
              </div>
            </div>
            {serviceType === 'express' && (
              <span className="express-stamp" style={{ background: '#FFFDF8' }}>
                EXPRESS
              </span>
            )}
          </div>

          <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div className="field-label">Sender</div>
                <div style={{ fontWeight: 700 }}>{customer?.name || 'Customer'}</div>
                <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                  {selectedHub ? `${selectedHub.city} (${selectedHub.pincode})` : 'Select Origin Hub'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="field-label">Destination</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px' }}>
                  {destinationCity.trim() || '—'}
                </div>
              </div>
            </div>

            <div className="waybill-perforation" />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', fontFamily: 'var(--font-mono)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Base Dispatch</span>
                <span>₹50</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>
                  Weight ({validWeight || 0} kg × ₹20)
                </span>
                <span>₹{Math.round(validWeight * 20)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Service Multiplier</span>
                <span>{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</span>
              </div>
            </div>

            <div className="waybill-perforation" />

            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                background: 'var(--ochre-soft)',
                border: '2px solid var(--border)',
                borderRadius: '8px',
                padding: '12px 14px',
              }}
            >
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700 }}>
                Estimated charge:
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '28px',
                  fontWeight: 800,
                  color: 'var(--vermilion)',
                }}
              >
                ₹{estimatedCharge}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
