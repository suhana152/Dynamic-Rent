import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidEmail } from '../utils/validation';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/';
  const redirectedFromProtected = !!location.state?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!isValidEmail(email)) next.email = 'Please enter a valid email address.';
    if (!password) next.password = 'This field is required.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password, remember });
      toast(`Welcome back, ${user.name.split(' ')[0]}.`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast(err.message || 'Login failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <section
        className="auth-visual"
        style={{
          backgroundImage:
            "linear-gradient(160deg, rgba(56,74,56,0.55), rgba(30,26,22,0.8)), url('https://images.unsplash.com/photo-1756887406085-a689fbc8af33?auto=format&fit=crop&w=1200&q=75')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <span
          className="orb float-anim-slow"
          style={{
            width: 240,
            height: 240,
            background: 'radial-gradient(circle,rgba(190,115,80,0.5),transparent 70%)',
            top: -60,
            right: -40,
          }}
        />
        <span
          className="orb float-anim"
          style={{
            width: 180,
            height: 180,
            background: 'radial-gradient(circle,rgba(124,140,106,0.5),transparent 70%)',
            bottom: 20,
            left: -30,
          }}
        />
        <p className="quote">
          "I could see exactly why the price was what it was. Booked the same night."
          <span>— Amara Osei, DynamicRent traveler</span>
        </p>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <Link to="/" className="brand">
            <span className="brand-mark">D</span>DynamicRent
          </Link>
          <h1>Welcome back</h1>
          <p className="sub">Log in to view your bookings and favorites.</p>

          {redirectedFromProtected && !isAuthenticated && (
            <p className="tag" style={{ marginBottom: 'var(--sp-md)', color: 'var(--c-terracotta)' }}>
              Please log in to continue to that page.
            </p>
          )}

          {isAuthenticated && (
            <p id="login-loggedin-notice" className="tag" style={{ marginBottom: 'var(--sp-md)' }}>
              You're already signed in — logging in again will switch accounts.
            </p>
          )}

          <form id="login-form" onSubmit={handleSubmit} noValidate>
            <div
              className={`field field-float full ${errors.email ? 'has-error' : ''}`}
              id="l-field-email"
              style={{ marginBottom: 'var(--sp-md)' }}
            >
              <input
                type="email"
                id="l-email"
                placeholder=" "
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <label htmlFor="l-email">Email address</label>
              <span className="error-msg">{errors.email}</span>
            </div>

            <div
              className={`field field-float full ${errors.password ? 'has-error' : ''}`}
              id="l-field-password"
              style={{ marginBottom: 'var(--sp-sm)' }}
            >
              <input
                type="password"
                id="l-password"
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <label htmlFor="l-password">Password</label>
              <span className="error-msg">{errors.password}</span>
            </div>

            <div className="flex-between" style={{ marginBottom: 'var(--sp-lg)' }}>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  id="l-remember"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />{' '}
                Remember me
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg btn-block ripple-host"
            >
              {submitting ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="auth-switch">
            New to DynamicRent?{' '}
            <Link to="/signup" state={location.state}>
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
