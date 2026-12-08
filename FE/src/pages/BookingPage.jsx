import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getListings } from '../services/listingService';
import { getQuote } from '../services/pricingService';
import { createBooking } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks/useAnimations';
import { addDaysISO, isValidISODate, toInputDate } from '../utils/dates';
import { isValidEmail, isValidPhone } from '../utils/validation';
import {
  cvcValid,
  detectBrand,
  expiryValid,
  formatCardNumber,
  formatExpiry,
  luhnValid,
  processPayment,
} from '../utils/payment';
import PriceBreakdown from '../components/common/PriceBreakdown';
import Modal from '../components/common/Modal';
import CustomSelect from '../components/common/CustomSelect';

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { formatMoney, getDraftBooking, setDraftBooking, clearDraftBooking } = usePreferences();
  const { toast } = useToast();

  const todayISO = toInputDate(new Date());
  const defaultReturnISO = addDaysISO(todayISO, 3);

  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);

  const initialDraft = useMemo(() => getDraftBooking(), [getDraftBooking]);
  const presetId = searchParams.get('id') || '';
  const presetPickup = searchParams.get('pickup') || '';
  const presetReturn = searchParams.get('return') || '';

  const [rentalId, setRentalId] = useState(() => presetId || initialDraft?.rentalId || '');
  const [pickup, setPickup] = useState(
    () => presetPickup || initialDraft?.pickup || todayISO
  );
  const [returnDate, setReturnDate] = useState(
    () => presetReturn || initialDraft?.ret || defaultReturnISO
  );
  const [quantity, setQuantity] = useState(() => initialDraft?.quantity || 1);
  const [coupon, setCoupon] = useState(() => initialDraft?.coupon || '');
  const [fullName, setFullName] = useState(() => initialDraft?.name || user?.name || '');
  const [email, setEmail] = useState(() => initialDraft?.email || user?.email || '');
  const [phone, setPhone] = useState(() => initialDraft?.phone || user?.phone || '');
  const [notes, setNotes] = useState(() => initialDraft?.notes || '');

  const [cardName, setCardName] = useState(() => user?.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  const [splitPeople, setSplitPeople] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useReveal(1);

  useEffect(() => {
    getListings({ limit: 100 })
      .then((res) => setListings(res.listings || []))
      .catch((err) => toast(err.message || 'We had trouble loading rentals.', 'error'))
      .finally(() => setLoadingListings(false));
  }, [toast]);

  useEffect(() => {
    if (user) {
      setFullName((v) => v || user.name || '');
      setEmail((v) => v || user.email || '');
      setPhone((v) => v || user.phone || '');
      setCardName((v) => v || user.name || '');
    }
  }, [user]);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === rentalId || l.mongoId === rentalId) || null,
    [listings, rentalId]
  );

  useEffect(() => {
    setDraftBooking({
      rentalId,
      pickup,
      ret: returnDate,
      quantity,
      demand: '',
      coupon,
      name: fullName,
      email,
      phone,
      notes,
    });
  }, [rentalId, pickup, returnDate, quantity, coupon, fullName, email, phone, notes, setDraftBooking]);

  useEffect(() => {
    if (
      !selectedListing ||
      !isValidISODate(pickup) ||
      !isValidISODate(returnDate) ||
      returnDate <= pickup
    ) {
      setQuote(null);
      setQuoteError('');
      return;
    }

    let cancelled = false;
    const t = setTimeout(() => {
      setQuoteLoading(true);
      setQuoteError('');
      getQuote({
        listingId: selectedListing.mongoId,
        startDate: pickup,
        endDate: returnDate,
        couponCode: coupon.trim(),
      })
        .then((res) => {
          if (!cancelled) setQuote(res);
        })
        .catch((err) => {
          if (!cancelled) {
            setQuote(null);
            setQuoteError(err.message || 'Could not calculate price.');
          }
        })
        .finally(() => {
          if (!cancelled) setQuoteLoading(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [selectedListing, pickup, returnDate, coupon]);

  const cardBrand = detectBrand(cardNumber);

  const validateAll = () => {
    const next = {};
    if (!fullName.trim() || fullName.trim().length < 2) next.fullName = 'Minimum 2 characters required.';
    if (!isValidEmail(email)) next.email = 'Please enter a valid email address.';
    if (!isValidPhone(phone)) next.phone = 'Please enter a valid phone number.';
    if (!selectedListing) next.rentalId = 'This field is required.';
    if (!isValidISODate(pickup)) next.pickup = 'Please choose a valid date.';
    if (!isValidISODate(returnDate) || returnDate <= pickup) {
      next.returnDate = 'Return date must be after pickup.';
    }
    const qtyNum = Number(quantity);
    if (!Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > 20) {
      next.quantity = 'Must be at least 1.';
    }
    if (!cardName.trim() || cardName.trim().length < 2) next.cardName = 'Minimum 2 characters required.';
    if (!luhnValid(cardNumber)) next.cardNumber = 'Enter a valid card number.';
    if (!expiryValid(cardExpiry)) next.cardExpiry = 'Enter a valid, unexpired MM/YY.';
    if (!cvcValid(cardCvc, cardBrand)) next.cardCvc = 'Enter a valid security code.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    if (!isAuthenticated) {
      toast('Please log in to complete your booking.', 'error');
      navigate('/login', { state: { from: location } });
      return;
    }

    const qty = Math.min(Math.max(parseInt(quantity, 10) || 1, 1), 20);
    setSubmitting(true);

    try {
      const paymentResult = await processPayment({
        cardNumber,
        expiry: cardExpiry,
        cvc: cardCvc,
        amount: quote ? quote.finalTotal * qty : 0,
      });

      if (!paymentResult.ok) {
        toast(paymentResult.message, 'error');
        setSubmitting(false);
        return;
      }

      const booking = await createBooking({
        listingId: selectedListing.mongoId,
        startDate: pickup,
        endDate: returnDate,
        couponCode: coupon.trim(),
        quantity: qty,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        notes: notes.trim(),
        payment: {
          brand: paymentResult.brand,
          last4: paymentResult.last4,
          transactionId: paymentResult.transactionId,
        },
      });

      clearDraftBooking();
      setConfirmedBooking({
        booking,
        listingTitle: selectedListing.title,
        payment: paymentResult,
      });
    } catch (err) {
      toast(err.message || 'Could not complete booking.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const qtyNum = Math.max(parseInt(quantity, 10) || 1, 1);
  const finalTotal = quote ? Math.round(quote.finalTotal * qtyNum * 100) / 100 : 0;

  const rentalOptions = [
    { value: '', label: loadingListings ? 'Loading rentals...' : 'Select a rental...' },
    ...listings.map((l) => ({ value: l.id, label: `${l.title} — ${l.location}` })),
  ];

  return (
    <>
      <section className="page-hero container">
        <span className="eyebrow reveal">Almost there</span>
        <h1 className="reveal">Complete your booking</h1>
        <p className="reveal">Your total updates live as you fill this in — no surprises at the end.</p>
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <div className="details-layout">
          <form className="form-card reveal-left" id="booking-form" onSubmit={handleSubmit} noValidate>
            <h3 style={{ marginBottom: 'var(--sp-md)' }}>Your details</h3>
            <div className="form-grid">
              <div className={`field ${errors.fullName ? 'has-error' : ''}`} id="field-name">
                <label htmlFor="f-name">Full name</label>
                <input
                  type="text"
                  id="f-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Aylward"
                  required
                />
                <span className="error-msg">{errors.fullName}</span>
              </div>

              <div className={`field ${errors.email ? 'has-error' : ''}`} id="field-email">
                <label htmlFor="f-email">Email</label>
                <input
                  type="email"
                  id="f-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
                <span className="error-msg">{errors.email}</span>
              </div>

              <div className={`field ${errors.phone ? 'has-error' : ''}`} id="field-phone">
                <label htmlFor="f-phone">Phone</label>
                <input
                  type="tel"
                  id="f-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 019 2044"
                  required
                />
                <span className="error-msg">{errors.phone}</span>
              </div>

              <div className={`field ${errors.rentalId ? 'has-error' : ''}`} id="field-rental">
                <label htmlFor="f-rental">Rental item</label>
                <CustomSelect
                  id="f-rental"
                  value={selectedListing ? selectedListing.id : rentalId}
                  onChange={setRentalId}
                  options={rentalOptions}
                  disabled={loadingListings}
                  ariaLabel="Rental item"
                />
                <span className="error-msg">{errors.rentalId}</span>
              </div>

              <div className={`field ${errors.pickup ? 'has-error' : ''}`} id="field-pickup">
                <label htmlFor="f-pickup">Pickup date</label>
                <input
                  type="date"
                  id="f-pickup"
                  min={todayISO}
                  value={pickup}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPickup(val);
                    if (isValidISODate(val) && (!isValidISODate(returnDate) || returnDate <= val)) {
                      setReturnDate(addDaysISO(val, 1));
                    }
                  }}
                  required
                />
                <span className="error-msg">{errors.pickup}</span>
              </div>

              <div className={`field ${errors.returnDate ? 'has-error' : ''}`} id="field-return">
                <label htmlFor="f-return">Return date</label>
                <input
                  type="date"
                  id="f-return"
                  min={addDaysISO(isValidISODate(pickup) ? pickup : todayISO, 1)}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  required
                />
                <span className="error-msg">{errors.returnDate}</span>
              </div>

              <div className={`field ${errors.quantity ? 'has-error' : ''}`} id="field-quantity">
                <label htmlFor="f-quantity">Quantity</label>
                <input
                  type="number"
                  id="f-quantity"
                  min="1"
                  max="20"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
                <span className="error-msg">{errors.quantity}</span>
              </div>

              <div className="field">
                <label htmlFor="f-coupon">Coupon code</label>
                <input
                  type="text"
                  id="f-coupon"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="e.g. WELCOME10"
                />
                {coupon.trim() && quote && quote.couponValid === false && (
                  <span className="error-msg is-shown" id="coupon-msg" style={{ color: 'var(--c-error)' }}>
                    That code isn't valid or has expired.
                  </span>
                )}
                {coupon.trim() && quote?.couponApplied && (
                  <span className="error-msg is-shown" id="coupon-msg" style={{ color: 'var(--c-success)' }}>
                    Applied: {quote.couponApplied.label}
                  </span>
                )}
              </div>

              <div className="field full">
                <label htmlFor="f-notes">Special notes</label>
                <textarea
                  id="f-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything we should know before pickup?"
                />
              </div>
            </div>

            <hr className="divider" />
            <h3 style={{ marginBottom: 4 }}>Payment</h3>
            <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginBottom: 'var(--sp-md)' }}>
              Simulated gateway. No real charge is made; any well-formed card number passes.
            </p>

            <div className="form-grid">
              <div className={`field full ${errors.cardName ? 'has-error' : ''}`} id="field-card-name">
                <label htmlFor="f-card-name">Name on card</label>
                <input
                  type="text"
                  id="f-card-name"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Jordan Aylward"
                  autoComplete="cc-name"
                  required
                />
                <span className="error-msg">{errors.cardName}</span>
              </div>

              <div className={`field full ${errors.cardNumber ? 'has-error' : ''}`} id="field-card-number">
                <label htmlFor="f-card-number">Card number {cardBrand ? `(${cardBrand})` : ''}</label>
                <input
                  type="text"
                  id="f-card-number"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="4242 4242 4242 4242"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  required
                />
                <span className="error-msg">{errors.cardNumber}</span>
              </div>

              <div className={`field ${errors.cardExpiry ? 'has-error' : ''}`} id="field-card-expiry">
                <label htmlFor="f-card-expiry">Expiry (MM/YY)</label>
                <input
                  type="text"
                  id="f-card-expiry"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                  placeholder="09/29"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  required
                />
                <span className="error-msg">{errors.cardExpiry}</span>
              </div>

              <div className={`field ${errors.cardCvc ? 'has-error' : ''}`} id="field-card-cvc">
                <label htmlFor="f-card-cvc">CVC</label>
                <input
                  type="text"
                  id="f-card-cvc"
                  value={cardCvc}
                  onChange={(e) => setCardCvc(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
                  placeholder="123"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  required
                />
                <span className="error-msg">{errors.cardCvc}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg btn-block ripple-host mt-lg"
              id="booking-submit"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="M2 10h20" />
              </svg>
              {submitting ? 'Processing payment...' : 'Confirm and pay'}
            </button>
          </form>

          <aside className="booking-widget reveal-right">
            <h3 style={{ marginBottom: 'var(--sp-sm)' }}>Booking summary</h3>
            <div id="booking-summary">
              {!selectedListing || !isValidISODate(pickup) || !isValidISODate(returnDate) || returnDate <= pickup ? (
                <p className="muted">Choose a rental and valid dates to see your live price.</p>
              ) : quoteLoading ? (
                <p className="muted">Calculating your price on the server...</p>
              ) : quoteError ? (
                <p className="muted">{quoteError}</p>
              ) : (
                quote && (
                  <>
                    <h4>{selectedListing.title}</h4>
                    <p className="muted" style={{ marginTop: 2 }}>
                      {selectedListing.location} · {quote.days} day{quote.days > 1 ? 's' : ''}
                      {qtyNum > 1 ? ` · x${qtyNum}` : ''}
                    </p>
                    <PriceBreakdown
                      steps={quote.steps}
                      finalTotal={quote.finalTotal}
                      quantity={qtyNum}
                      totalLabel="Total due"
                    />
                    <p className="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 8 }}>
                      Calculated live by the DynamicRent API.
                    </p>
                    <div className="split-toggle">
                      <label htmlFor="split-people">Split evenly between</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          type="number"
                          id="split-people"
                          min="1"
                          max="12"
                          value={splitPeople}
                          onChange={(e) =>
                            setSplitPeople(Math.min(Math.max(parseInt(e.target.value, 10) || 1, 1), 12))
                          }
                          style={{ width: 64 }}
                        />
                        <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                          people
                        </span>
                      </div>
                      {splitPeople > 1 && (
                        <p className="muted" id="split-result" style={{ fontSize: 'var(--fs-sm)', marginTop: 6 }}>
                          {formatMoney(finalTotal / splitPeople)} per person
                        </p>
                      )}
                    </div>
                  </>
                )
              )}
            </div>
          </aside>
        </div>
      </section>

      <Modal
        isOpen={!!confirmedBooking}
        onClose={() => setConfirmedBooking(null)}
        title="You're all set"
      >
        {confirmedBooking && (
          <div className="text-center">
            <div
              className="icon-wrap"
              style={{
                margin: '0 auto var(--sp-md)',
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'var(--c-sage)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <h3>Booking confirmed</h3>
            <p className="muted" style={{ marginTop: 8 }}>
              {confirmedBooking.listingTitle} is booked for {confirmedBooking.booking.days} day
              {confirmedBooking.booking.days > 1 ? 's' : ''}, total{' '}
              {formatMoney(confirmedBooking.booking.totalPrice)}. Charged to{' '}
              {confirmedBooking.payment.brand} ending {confirmedBooking.payment.last4}. Confirmation #
              {confirmedBooking.payment.transactionId}.
            </p>
            <div className="hero-actions" style={{ justifyContent: 'center', marginTop: 'var(--sp-lg)' }}>
              <Link to="/my-bookings" className="btn btn-primary">
                View my bookings
              </Link>
              <Link to="/" className="btn btn-outline">
                Back to home
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
