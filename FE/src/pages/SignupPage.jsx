import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidEmail, isValidPhone, passwordStrength } from '../utils/validation';

const COLORS = [
  'var(--c-error)',
  'var(--c-error)',
  'var(--c-warning)',
  'var(--c-sage)',
  'var(--c-success)',
];

export default function SignupPage() {
  const { signup } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const score = passwordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!name.trim() || name.trim().length < 2) next.name = 'Minimum 2 characters required.';
    if (!isValidEmail(email)) next.email = 'Please enter a valid email address.';
    if (!isValidPhone(phone)) next.phone = 'Please enter a valid phone number.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (confirm !== password) next.confirm = 'Passwords do not match.';
    if (!terms) next.terms = 'Please accept the terms to continue.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const user = await signup({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      toast(`Welcome to DynamicRent, ${user.name.split(' ')[0]}.`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast(err.message || 'Sign up failed.', 'error');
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
            "linear-gradient(160deg, rgba(63,107,113,0.5), rgba(30,26,22,0.8)), url('https://images.unsplash.com/photo-1711722804881-43bab99b2f7e?auto=format&fit=crop&w=1200&q=75')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <span
          className="orb float-anim-slow"
          style={{
            width: 240,
            height: 240,
            background: 'radial-gradient(circle,rgba(108,134,153,0.5),transparent 70%)',
            top: -60,
            right: -40,
          }}
        />
        <span
          className="orb float-anim"
          style={{
            width: 180,
            height: 180,
            background: 'radial-gradient(circle,rgba(190,115,80,0.5),transparent 70%)',
            bottom: 20,
            left: -30,
          }}
        />
        <p className="quote">
          "The early-bird discount actually showed up at checkout, not just in the ad."
          <span>— Daniel Kwarteng, DynamicRent traveler</span>
        </p>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <Link to="/" className="brand">
            <span className="brand-mark">D</span>DynamicRent
          </Link>
          <h1>Create your account</h1>
          <p className="sub">Save favorites, track bookings, and check out faster.</p>

          <form id="signup-form" onSubmit={handleSubmit} noValidate>
            <div
              className={`field field-float full ${errors.name ? 'has-error' : ''}`}
              id="s-field-name"
              style={{ marginBottom: 'var(--sp-md)' }}
            >
              <input
                type="text"
                id="s-name"
                placeholder=" "
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <label htmlFor="s-name">Full name</label>
              <span className="error-msg">{errors.name}</span>
            </div>

            <div
              className={`field field-float full ${errors.email ? 'has-error' : ''}`}
              id="s-field-email"
              style={{ marginBottom: 'var(--sp-md)' }}
            >
              <input
                type="email"
                id="s-email"
                placeholder=" "
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <label htmlFor="s-email">Email address</label>
              <span className="error-msg">{errors.email}</span>
            </div>

            <div
              className={`field field-float full ${errors.phone ? 'has-error' : ''}`}
              id="s-field-phone"
              style={{ marginBottom: 'var(--sp-md)' }}
            >
              <input
                type="tel"
                id="s-phone"
                placeholder=" "
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <label htmlFor="s-phone">Phone number</label>
              <span className="error-msg">{errors.phone}</span>
            </div>

            <div
              className={`field field-float full ${errors.password ? 'has-error' : ''}`}
              id="s-field-password"
              style={{ marginBottom: 6 }}
            >
              <input
                type="password"
                id="s-password"
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <label htmlFor="s-password">Password</label>
              <span className="error-msg">{errors.password}</span>
            </div>

            <div className="pw-strength" style={{ marginBottom: 'var(--sp-md)' }}>
              <div
                className="pw-strength-bar"
                id="s-strength-bar"
                style={{ width: `${(score / 4) * 100}%`, background: COLORS[score] }}
              />
            </div>

            <div
              className={`field field-float full ${errors.confirm ? 'has-error' : ''}`}
              id="s-field-confirm"
              style={{ marginBottom: 'var(--sp-md)' }}
            >
              <input
                type="password"
                id="s-confirm"
                placeholder=" "
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
              <label htmlFor="s-confirm">Confirm password</label>
              <span className="error-msg">{errors.confirm}</span>
            </div>

            <div
              className={`field ${errors.terms ? 'has-error' : ''}`}
              id="s-field-terms"
              style={{ marginBottom: 'var(--sp-lg)' }}
            >
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  id="s-terms"
                  checked={terms}
                  onChange={(e) => setTerms(e.target.checked)}
                />{' '}
                I agree to the Terms of Service and Privacy Policy
              </label>
              <span className="error-msg">{errors.terms}</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg btn-block ripple-host"
            >
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
