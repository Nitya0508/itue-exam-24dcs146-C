import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (token) {
    const target = role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : '/my-parcels';
    return <Navigate to={target} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const regRes = await fetch(`${API_URL}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, phone }),
        });
        const regData = await regRes.json();

        if (!regRes.ok) {
          throw new Error(regData.message || 'Registration failed');
        }

        setNotice('Account registered. Signing you in...');
      }

      const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const loginData = await loginRes.json();

      if (!loginRes.ok) {
        throw new Error(loginData.message || 'Invalid credentials');
      }

      login(loginData.customer, loginData.token);
      const nextRole = loginData.customer.role;
      navigate(nextRole === 'admin' ? '/admin' : nextRole === 'agent' ? '/agent' : '/my-parcels');
    } catch (err) {
      setError(err.message || 'Unable to authenticate');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-grid">
      {/* Left Editorial Hero + Interactive Freight Corridor Schematic */}
      <section className="hero-panel">
        <div>
          <div
            className="eyebrow"
            style={{ color: 'var(--ochre)', marginBottom: '10px' }}
          >
            REGIONAL FREIGHT &amp; PARCEL NETWORK
          </div>
          <h1 className="hero-headline">
            DISPATCH <span className="hero-highlight">FASTER</span> THAN THE SPREADSHEET.
          </h1>
          <p style={{ color: '#D6C8B8', fontSize: '15px', lineHeight: 1.6, margin: 0 }}>
            Book regional shipments from live operational hubs, preview transparent
            rupee tariffs in real time, and track every parcel from counter booking
            to doorstep handoff.
          </p>
        </div>

        <div className="route-map-box">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: '#D6C8B8',
              marginBottom: '10px',
            }}
          >
            <span>LIVE CORRIDOR SCHEMATIC</span>
            <span style={{ color: 'var(--ochre)' }}>GUJARAT–WEST LANE</span>
          </div>

          <svg viewBox="0 0 460 140" width="100%" height="140" role="img" aria-label="Regional hub route schematic">
            {/* Corridor Grid Lines */}
            <line x1="20" y1="30" x2="440" y2="30" stroke="#352B24" strokeWidth="1" />
            <line x1="20" y1="70" x2="440" y2="70" stroke="#352B24" strokeWidth="1" />
            <line x1="20" y1="110" x2="440" y2="110" stroke="#352B24" strokeWidth="1" />

            {/* Animated Route Paths */}
            <path
              d="M 55 92 Q 140 24 225 68 T 405 48"
              fill="none"
              stroke="#D94418"
              strokeWidth="3.5"
              className="dash-animate"
            />
            <path
              d="M 55 92 Q 170 118 310 95"
              fill="none"
              stroke="#D48C14"
              strokeWidth="2.5"
              strokeDasharray="5 5"
            />

            {/* Hub Nodes */}
            <g>
              <circle cx="55" cy="92" r="9" fill="#D94418" stroke="#FFFDF8" strokeWidth="2.5" />
              <text x="55" y="118" textAnchor="middle" fill="#F4EDE0" fontSize="10" fontFamily="monospace">
                ANAND HUB
              </text>
            </g>
            <g>
              <circle cx="170" cy="48" r="7" fill="#D48C14" stroke="#FFFDF8" strokeWidth="2" />
              <text x="170" y="28" textAnchor="middle" fill="#D6C8B8" fontSize="10" fontFamily="monospace">
                AHMEDABAD
              </text>
            </g>
            <g>
              <circle cx="310" cy="95" r="7" fill="#19693B" stroke="#FFFDF8" strokeWidth="2" />
              <text x="310" y="120" textAnchor="middle" fill="#D6C8B8" fontSize="10" fontFamily="monospace">
                VADODARA
              </text>
            </g>
            <g>
              <circle cx="405" cy="48" r="8" fill="#FFFDF8" stroke="#D94418" strokeWidth="3" />
              <text x="405" y="28" textAnchor="middle" fill="#F4EDE0" fontSize="10" fontFamily="monospace">
                SURAT
              </text>
            </g>
          </svg>
        </div>

        <div className="tariff-strip">
          <div className="tariff-box">
            <div className="tariff-val">₹50</div>
            <div className="tariff-lbl">Base Dispatch Fee</div>
          </div>
          <div className="tariff-box">
            <div className="tariff-val">+₹20/kg</div>
            <div className="tariff-lbl">Weight Surcharge</div>
          </div>
          <div className="tariff-box">
            <div className="tariff-val">1.5×</div>
            <div className="tariff-lbl">Express Priority</div>
          </div>
        </div>
      </section>

      {/* Right Auth Gate Pass Card */}
      <section className="stamp-card" style={{ padding: '28px' }}>
        <div className="eyebrow">DISPATCH GATE PASS</div>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '26px',
            margin: '0 0 18px',
          }}
        >
          {mode === 'login' ? 'Access Your Manifest' : 'Open Customer Account'}
        </h2>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}
        {notice && (
          <div className="alert alert-success" style={{ marginBottom: '16px' }}>
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'register' && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  className="field-input"
                  placeholder="e.g. Aarav Patel"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-phone">
                  Phone Number
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  className="field-input"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="field-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="field-input"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '6px' }}>
            {submitting
              ? 'Verifying Pass...'
              : mode === 'login'
              ? 'Enter Dispatch Portal'
              : 'Create Account & Enter'}
          </button>
        </form>
      </section>
    </div>
  );
}
