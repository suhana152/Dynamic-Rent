import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validation';

export default function Footer() {
  const [email, setEmail] = useState('');
  const { setNewsletterSubscribed } = usePreferences();
  const { toast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      toast('Enter a valid email to subscribe.', 'error');
      return;
    }
    setNewsletterSubscribed(true);
    toast('Subscribed! Welcome to DynamicRent.', 'success');
    setEmail('');
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand" style={{ color: 'var(--c-cream)' }}>
              <span className="brand-mark">D</span>DynamicRent
            </Link>
            <p>
              Intelligent rental pricing, powered by dynamic algorithms and shown to you in full.
            </p>
            <form className="footer-newsletter-form" onSubmit={handleSubmit}>
              <label
                htmlFor="newsletter-email"
                style={{ position: 'absolute', left: '-9999px' }}
              >
                Email address
              </label>
              <input
                type="email"
                id="newsletter-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                required
              />
              <button type="submit" className="btn btn-accent btn-sm">
                Subscribe
              </button>
            </form>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/browse">Browse Rentals</Link></li>
              <li><Link to="/pricing">Pricing Engine</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Categories</h4>
            <ul>
              <li><Link to="/browse?category=cars">Cars</Link></li>
              <li><Link to="/browse?category=villas">Villas</Link></li>
              <li><Link to="/browse?category=cameras">Cameras</Link></li>
              <li><Link to="/browse?category=sports-equipment">Sports Equipment</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Get in touch</h4>
            <ul>
              <li>hello@dynamicrent.example</li>
              <li>+1 (555) 019-2044</li>
            </ul>
            <div className="footer-social">
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                className="btn-icon"
                aria-label="Instagram"
                style={{
                  background: 'transparent',
                  borderColor: 'rgba(246,241,230,0.2)',
                  color: 'var(--c-cream)',
                }}
              >
                IG
              </a>
              <a
                href="#x"
                onClick={(e) => e.preventDefault()}
                className="btn-icon"
                aria-label="X"
                style={{
                  background: 'transparent',
                  borderColor: 'rgba(246,241,230,0.2)',
                  color: 'var(--c-cream)',
                }}
              >
                X
              </a>
              <a
                href="#linkedin"
                onClick={(e) => e.preventDefault()}
                className="btn-icon"
                aria-label="LinkedIn"
                style={{
                  background: 'transparent',
                  borderColor: 'rgba(246,241,230,0.2)',
                  color: 'var(--c-cream)',
                }}
              >
                in
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} DynamicRent. Full-stack React, Express &amp; MongoDB.</span>
          <span>Built with React, Express &amp; MongoDB</span>
        </div>
      </div>
    </footer>
  );
}
