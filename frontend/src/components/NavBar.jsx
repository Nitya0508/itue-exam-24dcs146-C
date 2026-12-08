import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const isActive = (path) => (location.pathname === path ? 'nav-item active' : 'nav-item');

  return (
    <>
      <div className="ticker-strip">
        <div className="ticker-track">
          <span>
            <span className="ticker-dot" />
            SWIFTPARCEL DISPATCH MATRIX · REGIONAL COURIER WAYBILL SYSTEM
          </span>
          <span>BASE ₹50 + ₹20/KG · EXPRESS 1.5× PRIORITY</span>
        </div>
      </div>

      <header className="navbar">
        <div className="navbar-inner">
          <Link
            to={
              token
                ? role === 'admin'
                  ? '/admin'
                  : role === 'agent'
                  ? '/agent'
                  : '/my-parcels'
                : '/'
            }
            className="brand-link"
          >
            <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="34" height="34" rx="7" fill="#D94418" stroke="#17120E" strokeWidth="2.5" />
              <path d="M9 14L19 9L29 14V24L19 29L9 24V14Z" fill="#FFFDF8" stroke="#17120E" strokeWidth="2" />
              <path d="M9 14L19 19L29 14M19 19V29" stroke="#17120E" strokeWidth="2" />
            </svg>
            <div>
              <span className="brand-wordmark">SWIFTPARCEL</span>
              <span className="brand-sub">Waybill &amp; Dispatch</span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Primary Navigation">
            {!token && (
              <Link to="/" className={isActive('/')}>
                Sign In
              </Link>
            )}

            {token && role === 'customer' && (
              <>
                <Link to="/book" className={isActive('/book')}>
                  Book Parcel
                </Link>
                <Link to="/my-parcels" className={isActive('/my-parcels')}>
                  My Parcels
                </Link>
              </>
            )}

            {token && role === 'agent' && (
              <Link to="/agent" className={isActive('/agent')}>
                Agent Desk
              </Link>
            )}

            {token && role === 'admin' && (
              <Link to="/admin" className={isActive('/admin')}>
                Admin Console
              </Link>
            )}
          </nav>

          {token && (
            <div className="nav-user-zone">
              <span
                className={`role-chip ${
                  role === 'admin' ? 'admin' : role === 'agent' ? 'agent' : ''
                }`}
              >
                {role}
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  maxWidth: '160px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {customer?.name || customer?.email}
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                Sign Out
              </button>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
