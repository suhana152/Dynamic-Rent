import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getListing, getListings } from '../services/listingService';
import { getListingAvailability } from '../services/bookingService';
import { getQuote } from '../services/pricingService';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks/useAnimations';
import { calculatePrice, getDemandInfo } from '../utils/pricing';
import { addDaysISO, formatShortDate, isValidISODate, toInputDate } from '../utils/dates';
import { categoryLabel } from '../utils/format';
import PriceBreakdown from '../components/common/PriceBreakdown';
import RentalCard from '../components/rentals/RentalCard';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

export default function DetailsPage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const id = paramId || searchParams.get('id');
  const navigate = useNavigate();

  const {
    formatMoney,
    isFavorite,
    toggleFavorite,
    addRecentlyViewed,
    addPriceWatch,
    getPriceWatch,
  } = usePreferences();
  const { toast } = useToast();

  const [listing, setListing] = useState(null);
  const [related, setRelated] = useState([]);
  const [bookedRanges, setBookedRanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const todayISO = toInputDate(new Date());
  const [pickup, setPickup] = useState(todayISO);
  const [returnDate, setReturnDate] = useState(() => addDaysISO(todayISO, 3));
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  const [watchTarget, setWatchTarget] = useState('');
  const [calendarHint, setCalendarHint] = useState(
    'Click any day to set it as your pickup date above.'
  );
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!id) {
      setError('Rental not found.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    getListing(id)
      .then(async (item) => {
        if (cancelled) return;
        setListing(item);
        addRecentlyViewed(item.id);
        const existingWatch = getPriceWatch(item.id);
        if (existingWatch) setWatchTarget(String(existingWatch.targetPrice));

        const [relRes, availRes] = await Promise.allSettled([
          getListings({ category: item.category, limit: 4 }),
          getListingAvailability(item.mongoId),
        ]);
        if (cancelled) return;

        if (relRes.status === 'fulfilled') {
          setRelated(
            (relRes.value.listings || []).filter((l) => l.mongoId !== item.mongoId).slice(0, 3)
          );
        }
        if (availRes.status === 'fulfilled') {
          setBookedRanges(availRes.value.bookedRanges || []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'We had trouble loading this rental.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, addRecentlyViewed, getPriceWatch]);

  useReveal(listing?.id);

  useEffect(() => {
    if (!listing || !isValidISODate(pickup) || !isValidISODate(returnDate) || returnDate <= pickup) {
      setQuote(null);
      return;
    }

    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError('');

    getQuote({
      listingId: listing.mongoId,
      startDate: pickup,
      endDate: returnDate,
    })
      .then((res) => {
        if (!cancelled) setQuote(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(err.message || 'Price unavailable');
        }
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listing, pickup, returnDate]);

  const dateConflict = useMemo(() => {
    if (!bookedRanges.length || !isValidISODate(pickup) || !isValidISODate(returnDate)) return false;
    const s = new Date(pickup).getTime();
    const e = new Date(returnDate).getTime();
    return bookedRanges.some((r) => {
      const rs = new Date(r.startDate).getTime();
      const re = new Date(r.endDate).getTime();
      return rs < e && re > s;
    });
  }, [bookedRanges, pickup, returnDate]);

  const forecastDays = useMemo(() => {
    if (!listing) return [];
    const list = [];
    for (let i = 0; i < 30; i += 1) {
      const iso = addDaysISO(todayISO, i);
      const nextIso = addDaysISO(iso, 1);
      const res = calculatePrice({
        basePrice: listing.basePrice,
        demandTier: listing.demandTier,
        startDate: iso,
        endDate: nextIso,
      });
      const ratio = res.finalTotal / listing.basePrice;
      const tier = ratio < 0.98 ? 'low' : ratio <= 1.15 ? 'medium' : 'high';
      const label = new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      list.push({ iso, label, price: res.finalTotal, tier });
    }
    return list;
  }, [listing, todayISO]);

  const savedWatch = listing ? getPriceWatch(listing.id) : null;
  const currentNightlyPrice = useMemo(() => {
    if (!listing || !isValidISODate(pickup)) return 0;
    return calculatePrice({
      basePrice: listing.basePrice,
      demandTier: listing.demandTier,
      startDate: pickup,
      endDate: addDaysISO(pickup, 1),
    }).finalTotal;
  }, [listing, pickup]);

  const handlePickupChange = (val) => {
    setPickup(val);
    if (isValidISODate(val) && (!isValidISODate(returnDate) || returnDate <= val)) {
      setReturnDate(addDaysISO(val, 1));
    }
  };

  const handleSetWatch = (e) => {
    e.preventDefault();
    const target = Number(watchTarget);
    if (!target || target <= 0) {
      toast('Enter a target price greater than 0.', 'error');
      return;
    }
    addPriceWatch({
      listingId: listing.id,
      listingTitle: listing.title,
      targetPrice: target,
      createdAt: new Date().toISOString(),
    });
    toast("Price watch set — we'll flag it here whenever it's true.", 'success');
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: 'var(--sp-lg)' }}>
        <div className="skeleton" style={{ height: 480, borderRadius: 'var(--r-lg)' }} />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="container section">
        <EmptyState
          title="Rental not found"
          description={error || 'It may have been removed.'}
          actionLabel="Browse rentals"
          actionTo="/browse"
        />
      </div>
    );
  }

  const isFav = isFavorite(listing.id);
  const demandInfo = getDemandInfo(listing.demandTier);
  const featureList = (listing.features || []).slice(0, 3).join(', ').toLowerCase();
  const longDescription = `${listing.shortDescription} Based in ${listing.location}, this ${categoryLabel(listing.category).toLowerCase()} rental comes with ${featureList || 'full amenities'}, and carries a ${Number(listing.rating || 4.5).toFixed(1)}-star average across ${listing.reviews || 0} reviews. Pricing here follows the same transparent engine as every listing on DynamicRent — the live breakdown to the right reflects current demand, your exact dates, and any coupon you apply, recalculated the moment you change them.`;

  const reviewAuthors = ['Elena R.', 'Marcus T.', 'Yuki S.', 'Noah B.'];
  const reviewLines = [
    'Exactly as described, and the price breakdown at checkout matched what I saw here.',
    'Smooth pickup, no surprises on the final charge.',
    'Would rent again — the demand pricing felt fair for the dates I chose.',
    'Great condition and the host was easy to reach.',
  ];

  return (
    <div id="details-root">
      <div className="container" style={{ paddingTop: 'var(--sp-lg)' }}>
        <nav className="breadcrumb" id="details-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link> <span>/</span>
          <Link to={`/browse?category=${listing.category}`}>
            {categoryLabel(listing.category)}
          </Link>{' '}
          <span>/</span>
          <span>{listing.title}</span>
        </nav>

        <div className="details-hero" id="details-gallery" onClick={() => setLightboxOpen(true)}>
          <div className="cell g1">
            {listing.image ? (
              <img className="thumb-fill" src={listing.image} alt={listing.title} />
            ) : (
              <div className={`thumb-fill grad-${listing.gradient || 'sage-sand'}`} />
            )}
          </div>
          <div className="cell">
            <img className="thumb-fill" src={listing.image} alt={listing.title} style={{ filter: 'hue-rotate(12deg)' }} />
          </div>
          <div className="cell">
            <img className="thumb-fill" src={listing.image} alt={listing.title} style={{ filter: 'hue-rotate(-12deg)' }} />
          </div>
          <div className="cell">
            <img className="thumb-fill" src={listing.image} alt={listing.title} style={{ filter: 'brightness(1.08)' }} />
          </div>
          <div className="cell more" data-more="+4 photos">
            <img className="thumb-fill" src={listing.image} alt={listing.title} style={{ filter: 'brightness(0.85)' }} />
          </div>
        </div>

        <div className="details-layout">
          <div className="details-main">
            <h1 id="details-title" className="reveal is-visible">{listing.title}</h1>
            <p className="loc muted reveal is-visible" id="details-location" style={{ marginTop: 4 }}>
              {listing.location}
            </p>
            <div className="reveal is-visible rating-display" id="details-rating">
              <span className="rating-star">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--c-gold)" style={{ flexShrink: 0 }}>
                  <path d="M12 2.5l2.9 6.4 6.9.7-5.2 4.8 1.5 6.9L12 17.9l-6.1 3.4 1.5-6.9L2.2 9.6l6.9-.7L12 2.5z" />
                </svg>
              </span>
              <span className="rating-score">{Number(listing.rating || 4.5).toFixed(1)}</span>
              <span className="rating-divider" />
              <span className="rating-count">
                {listing.reviews || 0} review{listing.reviews === 1 ? '' : 's'}
              </span>
            </div>

            <div className="details-badges reveal is-visible" id="details-badges">
              <span className="tag">{categoryLabel(listing.category)}</span>
              {listing.badge && <span className="tag">{listing.badge}</span>}
              <span className="tag">{demandInfo.label}</span>
            </div>

            <p
              className="reveal is-visible"
              id="details-description"
              style={{ marginTop: 'var(--sp-sm)', color: 'var(--text-secondary)', fontSize: 'var(--fs-lg)' }}
            >
              {longDescription}
            </p>

            <hr className="divider" />
            <h3 className="reveal is-visible">Features</h3>
            <div className="feature-pills reveal is-visible" id="details-features">
              {(listing.features || []).map((f) => (
                <span key={f} className="feature-pill tag">
                  {f}
                </span>
              ))}
            </div>

            <hr className="divider" />
            <h3 className="reveal is-visible">Specifications</h3>
            <div className="spec-grid reveal is-visible" id="details-specs">
              {Object.entries(listing.specifications || {}).map(([k, v]) => (
                <div key={k} className="spec-item">
                  <div className="k">{k}</div>
                  <div className="v">{String(v)}</div>
                </div>
              ))}
            </div>

            <hr className="divider" />
            <h3 className="reveal is-visible">Rental policies</h3>
            <ul className="policy-list reveal is-visible" id="details-policies">
              {(listing.policies || []).map((p) => (
                <li key={p}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>{' '}
                  {p}
                </li>
              ))}
            </ul>

            <hr className="divider" />
            <h3 className="reveal is-visible">Customer reviews</h3>
            <div id="details-reviews" className="reveal is-visible">
              {reviewAuthors.map((name, i) => (
                <div key={name} className="review-item">
                  <div className="person">
                    <div className={`avatar grad-${listing.gradient || 'sage-sand'}`}>
                      {name.charAt(0)}
                    </div>
                    <div>
                      <div className="name" style={{ fontWeight: 700 }}>
                        {name}
                      </div>
                      <div className="loc muted" style={{ fontSize: 'var(--fs-xs)' }}>
                        ★★★★★
                      </div>
                    </div>
                  </div>
                  <p className="muted">{reviewLines[i]}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="booking-widget reveal-right is-visible">
            <div className="price-line">
              <span className="amount" id="dw-price-amount">
                {quoteLoading ? (
                  <span className="unit">Calculating...</span>
                ) : quote ? (
                  <>
                    {formatMoney(quote.finalTotal)}{' '}
                    <span className="unit">
                      for {quote.days} day{quote.days > 1 ? 's' : ''}
                    </span>
                  </>
                ) : (
                  <span className="unit">Price unavailable</span>
                )}
              </span>
            </div>
            <span className={`tag demand-badge tier-${listing.demandTier}`} id="dw-demand">
              {demandInfo.label}
            </span>

            <div className="date-row">
              <div className="field">
                <label htmlFor="dw-pickup">Pickup</label>
                <input
                  type="date"
                  id="dw-pickup"
                  min={todayISO}
                  value={pickup}
                  onChange={(e) => handlePickupChange(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="dw-return">Return</label>
                <input
                  type="date"
                  id="dw-return"
                  min={addDaysISO(isValidISODate(pickup) ? pickup : todayISO, 1)}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                />
              </div>
            </div>

            {dateConflict && (
              <p style={{ color: 'var(--c-error)', fontSize: 'var(--fs-xs)', marginTop: 8, fontWeight: 700 }}>
                These dates overlap an existing confirmed booking. Please pick other dates.
              </p>
            )}

            {quoteError ? (
              <p className="muted" style={{ marginTop: 12 }}>
                {quoteError}
              </p>
            ) : (
              quote && <PriceBreakdown steps={quote.steps} finalTotal={quote.finalTotal} />
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 'var(--sp-md)' }}>
              <button
                type="button"
                className="btn btn-primary btn-block ripple-host"
                id="dw-book-btn"
                disabled={!listing.available || dateConflict}
                onClick={() =>
                  navigate(`/booking?id=${listing.id}&pickup=${pickup}&return=${returnDate}`)
                }
              >
                {listing.available ? 'Book now' : 'Currently unavailable'}
              </button>
              <button
                type="button"
                className={`btn-icon ${isFav ? 'is-active' : ''}`}
                id="dw-fav-btn"
                aria-label="Save to favorites"
                aria-pressed={isFav}
                onClick={() => {
                  const nowFav = toggleFavorite(listing.id);
                  toast(nowFav ? 'Added to favorites' : 'Removed from favorites', 'success', 2200);
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={isFav ? 'var(--c-terracotta)' : 'none'}
                  stroke={isFav ? 'var(--c-terracotta)' : 'currentColor'}
                  strokeWidth="1.8"
                >
                  <path d="M12 21s-7.5-4.6-10-9.2C.4 8.2 2.3 4.5 6 4.5c2 0 3.6 1 6 3 2.4-2 4-3 6-3 3.7 0 5.6 3.7 4 7.3-2.5 4.6-10 9.2-10 9.2Z" />
                </svg>
              </button>
            </div>

            {bookedRanges.length > 0 && (
              <p className="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 'var(--sp-sm)' }}>
                Already booked:{' '}
                {bookedRanges
                  .slice(0, 3)
                  .map((r) => `${formatShortDate(r.startDate)} – ${formatShortDate(r.endDate)}`)
                  .join(' · ')}
              </p>
            )}

            <p
              className="muted"
              style={{ fontSize: 'var(--fs-xs)', marginTop: 'var(--sp-sm)', textAlign: 'center' }}
            >
              Free cancellation on most rentals — see policies above.
            </p>
          </aside>
        </div>

        <section className="section">
          <div className="section-head reveal is-visible">
            <span className="eyebrow">Exclusive to DynamicRent</span>
            <h2>Price forecast — next 30 days</h2>
            <p>
              Every day is priced live by the same engine that built the total above. Greener days are cheaper; pick one straight from the calendar.
            </p>
          </div>
          <div className="price-calendar-card reveal-scale is-visible">
            <div className="price-calendar-legend">
              <span>
                <i className="dot" style={{ background: 'var(--c-sage)' }} /> Low
              </span>
              <span>
                <i className="dot" style={{ background: 'var(--c-gold)' }} /> Medium
              </span>
              <span>
                <i className="dot" style={{ background: 'var(--c-terracotta)' }} /> High / Peak
              </span>
            </div>
            <div className="price-calendar-grid" id="price-calendar">
              {forecastDays.map((day) => (
                <button
                  key={day.iso}
                  type="button"
                  className={`pc-day tier-${day.tier} ${pickup === day.iso ? 'is-selected' : ''}`}
                  title={`${formatMoney(day.price)} on ${day.label}`}
                  onClick={() => {
                    handlePickupChange(day.iso);
                    setCalendarHint(
                      `Pickup set to ${new Date(`${day.iso}T12:00:00Z`).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                      })}.`
                    );
                  }}
                >
                  <span className="pc-date">{day.label}</span>
                  <span className="pc-price">{formatMoney(day.price).replace(/\.00$/, '')}</span>
                </button>
              ))}
            </div>
            <p
              className="muted"
              id="price-calendar-hint"
              style={{ marginTop: 'var(--sp-sm)', fontSize: 'var(--fs-sm)' }}
            >
              {calendarHint}
            </p>
          </div>

          <div className="price-watch-card reveal-scale is-visible mt-lg">
            <div className="price-watch-copy">
              <span className="eyebrow">Price watch</span>
              <h3>Tell us your number. We'll flag it the moment it's true.</h3>
              <p className="muted">
                Set a target nightly price for this rental. Every time you're on this page, DynamicRent checks today's calculated price against it — right in your browser, nothing sent anywhere.
              </p>
            </div>
            <form className="price-watch-form" id="price-watch-form" onSubmit={handleSetWatch}>
              <div className="field">
                <label htmlFor="pw-target">Alert me when the price drops to</label>
                <input
                  type="number"
                  id="pw-target"
                  min="1"
                  step="1"
                  value={watchTarget}
                  onChange={(e) => setWatchTarget(e.target.value)}
                  placeholder="e.g. 40"
                />
              </div>
              <button type="submit" className="btn btn-primary ripple-host">
                Set price watch
              </button>
            </form>
            <div id="price-watch-status">
              {savedWatch && (
                currentNightlyPrice <= savedWatch.targetPrice ? (
                  <div className="watch-banner">
                    Met! Tonight's rate is {formatMoney(currentNightlyPrice)} — at or under your{' '}
                    {formatMoney(savedWatch.targetPrice)} target.
                  </div>
                ) : (
                  <div className="watch-banner pending">
                    Watching — current rate is {formatMoney(currentNightlyPrice)}, above your{' '}
                    {formatMoney(savedWatch.targetPrice)} target. Check back anytime.
                  </div>
                )
              )}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="section" style={{ paddingBottom: 0 }}>
            <div className="section-head reveal is-visible">
              <span className="eyebrow">You might also like</span>
              <h2>Related rentals</h2>
            </div>
            <div className="card-grid" id="details-related">
              {related.map((l) => (
                <RentalCard key={l.id} listing={l} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Modal isOpen={lightboxOpen} onClose={() => setLightboxOpen(false)} title={listing.title}>
        {listing.image ? (
          <img
            src={listing.image}
            alt={listing.title}
            style={{ width: '100%', borderRadius: 'var(--r-md)', objectFit: 'cover' }}
          />
        ) : (
          <div
            className={`grad-${listing.gradient || 'sage-sand'}`}
            style={{ height: 320, borderRadius: 'var(--r-md)' }}
          />
        )}
      </Modal>
    </div>
  );
}
