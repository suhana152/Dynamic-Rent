import { useEffect, useState } from 'react';
import { getFaq } from '../services/staticDataService';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks/useAnimations';
import { isValidEmail } from '../utils/validation';

export default function ContactPage() {
  const { toast } = useToast();
  const [faq, setFaq] = useState([]);
  const [openFaqId, setOpenFaqId] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    getFaq().then(setFaq).catch(() => {});
  }, []);

  useReveal(faq.length);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!name.trim() || name.trim().length < 2) next.name = 'Minimum 2 characters required.';
    if (!isValidEmail(email)) next.email = 'Please enter a valid email address.';
    if (!subject.trim()) next.subject = 'This field is required.';
    if (!message.trim() || message.trim().length < 10) next.message = 'Minimum 10 characters required.';
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSending(true);
    setTimeout(() => {
      toast("Message sent — we'll reply within a day.", 'success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setErrors({});
      setSending(false);
    }, 700);
  };

  return (
    <>
      <section className="page-hero container">
        <span className="eyebrow reveal">We'd like to hear from you</span>
        <h1 className="reveal">Get in touch</h1>
        <p className="reveal">
          Questions about a booking, a listing, or the pricing engine itself — send it over.
        </p>
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <div className="contact-layout">
          <form className="form-card reveal-left" id="contact-form" onSubmit={handleSubmit} noValidate>
            <h3 style={{ marginBottom: 'var(--sp-md)' }}>Send a message</h3>
            <div className="form-grid">
              <div
                className={`field field-float full ${errors.name ? 'has-error' : ''}`}
                id="c-field-name"
              >
                <input
                  type="text"
                  id="c-name"
                  placeholder=" "
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <label htmlFor="c-name">Full name</label>
                <span className="error-msg">{errors.name}</span>
              </div>

              <div
                className={`field field-float full ${errors.email ? 'has-error' : ''}`}
                id="c-field-email"
              >
                <input
                  type="email"
                  id="c-email"
                  placeholder=" "
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <label htmlFor="c-email">Email address</label>
                <span className="error-msg">{errors.email}</span>
              </div>

              <div
                className={`field field-float full ${errors.subject ? 'has-error' : ''}`}
                id="c-field-subject"
              >
                <input
                  type="text"
                  id="c-subject"
                  placeholder=" "
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
                <label htmlFor="c-subject">Subject</label>
                <span className="error-msg">{errors.subject}</span>
              </div>

              <div
                className={`field field-float full ${errors.message ? 'has-error' : ''}`}
                id="c-field-message"
              >
                <textarea
                  id="c-message"
                  placeholder=" "
                  rows="5"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
                <label htmlFor="c-message">Message</label>
                <span className="error-msg">{errors.message}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="btn btn-primary btn-lg btn-block ripple-host mt-lg"
              id="contact-submit"
            >
              {sending ? 'Sending...' : 'Send message'}
            </button>
          </form>

          <div className="reveal-right">
            <div className="contact-info-item">
              <div className="icon-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="m3 6 9 6 9-6M3 6h18v12H3V6Z" />
                </svg>
              </div>
              <div>
                <h4 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--fs-base)' }}>Email</h4>
                <p className="muted">hello@dynamicrent.example</p>
              </div>
            </div>

            <div className="contact-info-item">
              <div className="icon-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.4 2.1L8.1 9.7a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z" />
                </svg>
              </div>
              <div>
                <h4 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--fs-base)' }}>Phone</h4>
                <p className="muted">+1 (555) 019-2044</p>
              </div>
            </div>

            <div className="contact-info-item">
              <div className="icon-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
              </div>
              <div>
                <h4 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--fs-base)' }}>Office</h4>
                <p className="muted">14 Harbour Lane, Lisbon, Portugal</p>
              </div>
            </div>

            <div className="map-placeholder">
              <span className="pin float-anim" />
            </div>
          </div>
        </div>
      </section>

      <section className="section container-narrow">
        <div className="section-head center reveal" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="eyebrow">Before you write in</span>
          <h2>Frequently asked</h2>
        </div>
        <div className="faq-list" id="contact-faq">
          {faq.map((f) => {
            const isOpen = openFaqId === f.id;
            return (
              <details
                key={f.id}
                className="faq-item reveal"
                open={isOpen}
                onClick={(e) => {
                  e.preventDefault();
                  setOpenFaqId(isOpen ? null : f.id);
                }}
              >
                <summary>
                  <span>{f.question}</span>
                  <span className="plus" />
                </summary>
                <div className="faq-answer">{f.answer}</div>
              </details>
            );
          })}
        </div>
      </section>
    </>
  );
}
