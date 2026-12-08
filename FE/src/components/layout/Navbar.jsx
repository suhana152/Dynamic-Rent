import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/ToastContext';
import { CURRENCY_RATES } from '../../utils/format';
import CustomSelect from '../common/CustomSelect';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/browse', label: 'Browse' },
  { to: '/pricing', label: 'Pricing Engine' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { theme, toggleTheme, currency, setCurrency } = usePreferences();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docHeight > 0 ? Math.min((y / docHeight) * 100, 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('click', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleCurrencyChange = (next) => {
    setCurrency(next);
    toast(`Prices switched to ${next}.`, 'info', 1800);
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  const firstName = user?.name ? user.name.trim().split(' ')[0] : '';
  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';

  const currencyOptions = Object.keys(CURRENCY_RATES).map((code) => ({
    value: code,
    label: code,
  }));

  return (
    <>
      <div className="scroll-progress" style={{ width: `${scrollPct}%` }} />
      <header>
        <nav className={`site-nav ${scrolled ? 'is-scrolled' : ''}`} aria-label="Primary">
          <div className="container nav-inner">
            <Link to="/" className="brand" onClick={() => setMobileOpen(false)}>
              <span className="brand-mark">D</span>DynamicRent
            </Link>

            <ul className="nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              {isAdmin && (
                <li>
                  <NavLink
                    to="/admin"
                    className={({ isActive }) => `badge-admin ${isActive ? 'active' : ''}`}
                  >
                    Admin
                  </NavLink>
                </li>
              )}
            </ul>

            <div className="nav-actions">
              <button
                type="button"
                className="btn-icon"
                data-theme-toggle
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                aria-pressed={theme === 'dark'}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                  <circle cx="12" cy="12" r="4.2" />
                </svg>
              </button>

              <CustomSelect
                value={currency}
                onChange={handleCurrencyChange}
                options={currencyOptions}
                className="currency-select"
                wrapClassName="auto currency-wrap"
                ariaLabel="Currency"
              />

              <div
                ref={dropdownRef}
                className="nav-auth-desktop"
                style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
              >
                {isAuthenticated ? (
                  <div className="account-menu">
                    <button
                      type="button"
                      className="account-trigger ripple-host"
                      aria-haspopup="true"
                      aria-expanded={dropdownOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDropdownOpen((o) => !o);
                      }}
                    >
                      <span className="account-trigger-avatar">{initial}</span>
                      <span className="account-trigger-name">{firstName}</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>

                    <div
                      className={`account-dropdown ${dropdownOpen ? 'is-open' : ''}`}
                      role="menu"
                    >
                      <Link to="/profile" role="menuitem" onClick={() => setDropdownOpen(false)}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="8" r="4" />
                          <path d="M4 21c1.5-4.5 5-6.5 8-6.5s6.5 2 8 6.5" />
                        </svg>
                        Profile
                      </Link>
                      <Link to="/my-bookings" role="menuitem" onClick={() => setDropdownOpen(false)}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="5" width="18" height="16" rx="2" />
                          <path d="M8 3v4M16 3v4M3 10h18" />
                        </svg>
                        My bookings
                      </Link>
                      <Link
                        to="/profile?tab=favorites"
                        role="menuitem"
                        onClick={() => setDropdownOpen(false)}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 21s-7.5-4.6-10-9.2C.4 8.2 2.3 4.5 6 4.5c2 0 3.6 1 6 3 2.4-2 4-3 6-3 3.7 0 5.6 3.7 4 7.3-2.5 4.6-10 9.2-10 9.2Z" />
                        </svg>
                        Favorites
                      </Link>
                      {isAdmin && (
                        <Link to="/admin" role="menuitem" onClick={() => setDropdownOpen(false)}>
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 2 4 5v6c0 5 3.5 9.7 8 11 4.5-1.3 8-6 8-11V5l-8-3Z" />
                          </svg>
                          Admin Dashboard
                        </Link>
                      )}
                      <hr className="divider" style={{ margin: '6px 0' }} />
                      <button
                        type="button"
                        data-logout
                        role="menuitem"
                        title={`Signed in as ${user?.email || ''}`}
                        onClick={handleLogout}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                        </svg>
                        Log out
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <Link to="/login" className="btn-ghost">
                      Log in
                    </Link>
                    <Link to="/signup" className="btn btn-primary btn-sm">
                      Sign up
                    </Link>
                  </>
                )}
              </div>

              <button
                type="button"
                className={`hamburger ${mobileOpen ? 'is-open' : ''}`}
                aria-label="Menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((o) => !o)}
              >
                <span />
                <span />
                <span />
              </button>
            </div>
            <div className="nav-scroll-indicator" style={{ width: `${scrollPct}%` }} />
          </div>
        </nav>

        <div className={`mobile-menu ${mobileOpen ? 'is-open' : ''}`} id="mobile-menu">
          <ul>
            <li><Link to="/" onClick={() => setMobileOpen(false)}>Home</Link></li>
            <li><Link to="/browse" onClick={() => setMobileOpen(false)}>Browse</Link></li>
            <li><Link to="/my-bookings" onClick={() => setMobileOpen(false)}>My Bookings</Link></li>
            <li><Link to="/profile" onClick={() => setMobileOpen(false)}>Profile</Link></li>
            <li><Link to="/pricing" onClick={() => setMobileOpen(false)}>Pricing Engine</Link></li>
            <li><Link to="/about" onClick={() => setMobileOpen(false)}>About</Link></li>
            <li><Link to="/contact" onClick={() => setMobileOpen(false)}>Contact</Link></li>
            {isAdmin && (
              <li><Link to="/admin" onClick={() => setMobileOpen(false)}>Admin Dashboard</Link></li>
            )}
            {!isAuthenticated ? (
              <>
                <li><Link to="/login" onClick={() => setMobileOpen(false)}>Log in</Link></li>
                <li><Link to="/signup" onClick={() => setMobileOpen(false)}>Sign up</Link></li>
              </>
            ) : (
              <li>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--c-error)',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.7rem',
                    padding: 0,
                  }}
                >
                  Log out
                </button>
              </li>
            )}
          </ul>
        </div>
      </header>
    </>
  );
}
