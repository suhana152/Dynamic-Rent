import { Link } from 'react-router-dom';
import { useReveal } from '../hooks/useAnimations';

export default function NotFoundPage() {
  useReveal(1);

  return (
    <div className="error-page">
      <div className="error-floaters" aria-hidden="true">
        <span className="float-anim-slow grad-sage-sand" style={{ width: 34, height: 34, left: '10%', top: 0 }} />
        <span className="float-anim grad-terracotta-sand" style={{ width: 22, height: 22, left: '50%', top: 30 }} />
        <span className="float-anim-slow grad-dustyblue-sand" style={{ width: 28, height: 28, left: '80%', top: 10 }} />
      </div>
      <div className="error-number reveal-scale">404</div>
      <h2 className="reveal">This rental has already been picked up</h2>
      <p className="muted reveal" style={{ maxWidth: '44ch', marginTop: 'var(--sp-sm)' }}>
        The page you're looking for doesn't exist, or the listing may have been removed. Let's get you back to browsing.
      </p>
      <div className="hero-actions reveal" style={{ justifyContent: 'center', marginTop: 'var(--sp-lg)' }}>
        <Link to="/" className="btn btn-primary ripple-host">
          Return home
        </Link>
        <Link to="/browse" className="btn btn-outline">
          Browse rentals
        </Link>
      </div>
    </div>
  );
}
