import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../services/bookingService';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks/useAnimations';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import PriceBreakdown from '../components/common/PriceBreakdown';

export default function MyBookingsPage() {
  const { formatMoney } = usePreferences();
  const { toast } = useToast();

  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyBookings();
      setBookings(data || []);
    } catch (err) {
      setError(err.message || 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useReveal(bookings.length);

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelBooking(cancelTarget._id);
      toast('Booking cancelled.', 'info');
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      toast(err.message || 'Could not cancel booking.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <section className="page-hero container" style={{ textAlign: 'left', paddingBottom: 'var(--sp-md)' }}>
        <span className="eyebrow reveal">Your rentals</span>
        <h1 className="reveal">My bookings</h1>
        <p className="reveal" style={{ marginLeft: 0 }}>
          Every confirmation in your account, in one place.
        </p>
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <div className="pill-toggle reveal" id="bookings-filter" style={{ marginBottom: 'var(--sp-lg)' }}>
          {['all', 'confirmed', 'cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              className={filter === status ? 'active' : ''}
              onClick={() => setFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        <div id="bookings-list">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton" style={{ height: 130, borderRadius: 'var(--r-lg)' }} />
              ))}
            </div>
          ) : error ? (
            <EmptyState
              title="Something didn't load"
              description={error}
              actionLabel="Try again"
              onAction={loadBookings}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M8 3v4M16 3v4M3 10h18" />
                </svg>
              }
              title={`No bookings ${filter === 'all' ? 'yet' : `marked ${filter}`}`}
              description="Once you complete a booking, it will show up here."
              actionLabel="Browse rentals"
              actionTo="/browse"
            />
          ) : (
            filtered.map((b) => {
              const l = b.listing || {};
              const title = l.title || 'Rental no longer available';
              const listingId = l.legacyId || l._id;
              const pickup = String(b.startDate).slice(0, 10);
              const ret = String(b.endDate).slice(0, 10);
              const pay = b.payment?.last4 ? b.payment : null;
              const isExpanded = expandedId === b._id;
              const canCancel = b.status === 'confirmed' && new Date(b.startDate) > new Date();

              return (
                <div key={b._id} className="booking-item reveal is-visible" data-booking-id={b._id}>
                  {l.image ? (
                    <img className="thumb-fill" src={l.image} alt={title} />
                  ) : (
                    <div className={`thumb-fill with-icon grad-${l.gradient || 'sage-sand'}`} />
                  )}

                  <div>
                    <h4>
                      {listingId ? <Link to={`/listings/${listingId}`}>{title}</Link> : title}
                    </h4>
                    <span className={`status-tag ${b.status}`}>{b.status}</span>
                    <p className="meta">
                      {l.location || ''} · {pickup} → {ret} · Qty {b.quantity || 1}
                    </p>
                    <p className="meta">
                      Booked by {b.fullName || ''} · {b.email || ''}
                    </p>
                    {pay && (
                      <p className="meta">
                        {pay.brand} ending {pay.last4} · Confirmation #{pay.transactionId}
                      </p>
                    )}

                    {isExpanded && b.priceBreakdown?.steps && (
                      <div style={{ marginTop: 12, maxWidth: 380 }}>
                        <PriceBreakdown
                          steps={b.priceBreakdown.steps}
                          finalTotal={b.priceBreakdown.finalTotal}
                          quantity={b.quantity || 1}
                          totalLabel="Paid total"
                        />
                      </div>
                    )}
                  </div>

                  <div className="actions">
                    <div className="total">{formatMoney(b.totalPrice)}</div>
                    {b.priceBreakdown?.steps?.length > 0 && (
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => setExpandedId(isExpanded ? null : b._id)}
                      >
                        {isExpanded ? 'Hide breakdown' : 'Breakdown'}
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setCancelTarget(b)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <Modal
        isOpen={!!cancelTarget}
        onClose={() => !cancelling && setCancelTarget(null)}
        title="Cancel booking?"
      >
        {cancelTarget && (
          <div>
            <p className="muted">
              Cancel your reservation for <strong>{cancelTarget.listing?.title || 'this rental'}</strong> (
              {String(cancelTarget.startDate).slice(0, 10)} → {String(cancelTarget.endDate).slice(0, 10)})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 'var(--sp-lg)' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
              >
                Keep booking
              </button>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                disabled={cancelling}
                onClick={handleConfirmCancel}
              >
                {cancelling ? 'Cancelling...' : 'Yes, cancel booking'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
