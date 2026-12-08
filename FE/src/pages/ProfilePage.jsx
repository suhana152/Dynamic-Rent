import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getMyBookings } from '../services/bookingService';
import { getListings } from '../services/listingService';
import { updateProfile, uploadAvatar } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks/useAnimations';
import { assetUrl, formatNumber } from '../utils/format';
import { isValidPhone } from '../utils/validation';
import RentalCard from '../components/rentals/RentalCard';
import EmptyState from '../components/common/EmptyState';

const TIERS = [
  { name: 'Bronze', min: 0, color: '#9c7a54' },
  { name: 'Silver', min: 1000, color: '#8a95a3' },
  { name: 'Gold', min: 3000, color: '#b99653' },
  { name: 'Platinum', min: 7000, color: '#5f6f50' },
];

export default function ProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, updateUser } = useAuth();
  const { favorites, recentlyViewed, priceWatches, removePriceWatch, formatMoney } = usePreferences();
  const { toast } = useToast();

  const initialTab = searchParams.get('tab') || 'info';
  const [activeTab, setActiveTab] = useState(
    ['info', 'favorites', 'recent', 'watches'].includes(initialTab) ? initialTab : 'info'
  );

  const [bookings, setBookings] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const fileInputRef = useRef(null);

  useReveal(loading ? 0 : 1);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && ['info', 'favorites', 'recent', 'watches'].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    Promise.all([getMyBookings(), getListings({ limit: 100 })])
      .then(([bData, lRes]) => {
        setBookings(bData || []);
        setListings(lRes.listings || []);
      })
      .catch((err) => toast(err.message || 'Could not load profile.', 'error'))
      .finally(() => setLoading(false));
  }, [toast]);

  const points = Math.round(
    bookings
      .filter((b) => b.status === 'confirmed')
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0) * 10
  );
  const tierIdx = TIERS.reduce((idx, tier, i) => (points >= tier.min ? i : idx), 0);
  const currentTier = TIERS[tierIdx];
  const nextTier = TIERS[tierIdx + 1];
  const progressPct = nextTier
    ? Math.min(((points - currentTier.min) / (nextTier.min - currentTier.min)) * 100, 100)
    : 100;

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—';

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Please choose a JPG, PNG or WEBP image.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('That photo is larger than 2 MB.', 'error');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const data = await uploadAvatar(file);
      updateUser({ avatar: data.avatar });
      toast('Profile photo updated.', 'success');
    } catch (err) {
      toast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!name.trim() || name.trim().length < 2) errs.name = 'Minimum 2 characters required.';
    if (phone.trim() && !isValidPhone(phone)) errs.phone = 'Please enter a valid phone number.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSaving(true);
    try {
      const saved = await updateProfile({ name: name.trim(), phone: phone.trim() });
      updateUser({ name: saved.name, phone: saved.phone });
      toast('Profile updated.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const favListings = favorites.map((id) => listings.find((l) => l.id === id)).filter(Boolean);
  const recentListings = recentlyViewed.map((id) => listings.find((l) => l.id === id)).filter(Boolean);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  return (
    <section className="section container" id="profile-root">
      <div className="account-header reveal is-visible">
        <div className="account-avatar" id="p-avatar" style={{ overflow: 'hidden' }}>
          {user?.avatar ? (
            <img
              src={assetUrl(user.avatar)}
              alt={user.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
            />
          ) : (
            user?.name?.charAt(0).toUpperCase()
          )}
        </div>
        <div>
          <h2 style={{ margin: 0 }} id="p-title-name">
            {user?.name}
          </h2>
          <p className="muted">
            {user?.email} · Member since {memberSince}
          </p>
          <div style={{ marginTop: 8 }}>
            <input
              ref={fileInputRef}
              type="file"
              id="p-avatar-file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={handleAvatarChange}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              id="p-avatar-btn"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? 'Uploading...' : 'Change photo'}
            </button>
            <span className="muted" style={{ fontSize: 'var(--fs-xs)', marginLeft: 8 }}>
              JPG, PNG or WEBP, up to 2 MB
            </span>
          </div>
        </div>
      </div>

      <div className="loyalty-card reveal is-visible">
        <div className="loyalty-badge" style={{ background: currentTier.color }}>
          {currentTier.name.charAt(0)}
        </div>
        <div className="loyalty-body">
          <div className="loyalty-top">
            <div>
              <span className="eyebrow">Rewards</span>
              <h3>
                {currentTier.name} member · {formatNumber(points)} pts
              </h3>
            </div>
            <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
              {nextTier
                ? `${formatNumber(nextTier.min - points)} pts to ${nextTier.name}`
                : 'Top tier reached'}
            </span>
          </div>
          <div className="loyalty-track">
            <div
              className="loyalty-fill"
              style={{ width: `${progressPct}%`, background: currentTier.color }}
            />
          </div>
          <p className="muted" style={{ fontSize: 'var(--fs-xs)', marginTop: 6 }}>
            Earned 10 points per dollar on confirmed bookings.
          </p>
        </div>
      </div>

      <div className="profile-stat-row reveal-stagger is-visible">
        <div className="profile-stat">
          <div className="num">{loading ? '—' : bookings.length}</div>
          <div className="lbl">Bookings</div>
        </div>
        <div className="profile-stat">
          <div className="num">{favorites.length}</div>
          <div className="lbl">Favorites</div>
        </div>
        <div className="profile-stat">
          <div className="num">{priceWatches.length}</div>
          <div className="lbl">Price watches</div>
        </div>
      </div>

      <div className="profile-tabs reveal is-visible">
        <button
          type="button"
          className={`profile-tab ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => switchTab('info')}
        >
          Profile info
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'favorites' ? 'active' : ''}`}
          onClick={() => switchTab('favorites')}
        >
          Favorites
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'recent' ? 'active' : ''}`}
          onClick={() => switchTab('recent')}
        >
          Recently viewed
        </button>
        <button
          type="button"
          className={`profile-tab ${activeTab === 'watches' ? 'active' : ''}`}
          onClick={() => switchTab('watches')}
        >
          Price watches
        </button>
      </div>

      {activeTab === 'info' && (
        <div className="profile-panel active" id="panel-info">
          <div className="form-card">
            <h3 style={{ marginBottom: 'var(--sp-md)' }}>Edit profile</h3>
            <form id="profile-form" onSubmit={handleSaveProfile} noValidate>
              <div className="form-grid">
                <div className={`field ${formErrors.name ? 'has-error' : ''}`} id="p-field-name">
                  <label htmlFor="p-name">Full name</label>
                  <input
                    type="text"
                    id="p-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <span className="error-msg">{formErrors.name}</span>
                </div>

                <div className="field">
                  <label htmlFor="p-email">Email</label>
                  <input
                    type="email"
                    id="p-email"
                    value={user?.email || ''}
                    disabled
                    style={{ opacity: 0.6 }}
                  />
                </div>

                <div className={`field ${formErrors.phone ? 'has-error' : ''}`} id="p-field-phone">
                  <label htmlFor="p-phone">Phone</label>
                  <input
                    type="tel"
                    id="p-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                  <span className="error-msg">{formErrors.phone}</span>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary mt-lg"
                id="p-save-btn"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'favorites' && (
        <div className="profile-panel active" id="panel-favorites">
          <div className="card-grid" id="profile-favorites-grid">
            {favListings.length ? (
              favListings.map((l) => <RentalCard key={l.id} listing={l} />)
            ) : (
              <EmptyState
                fullGrid
                title="No favorites yet"
                description="Save any rental by tapping the heart icon."
                actionLabel="Browse rentals"
                actionTo="/browse"
              />
            )}
          </div>
        </div>
      )}

      {activeTab === 'recent' && (
        <div className="profile-panel active" id="panel-recent">
          <div className="card-grid" id="profile-recent-grid">
            {recentListings.length ? (
              recentListings.map((l) => <RentalCard key={l.id} listing={l} />)
            ) : (
              <EmptyState
                fullGrid
                title="Nothing viewed recently"
                description="Open a rental's details page and it will show up here."
                actionLabel="Browse rentals"
                actionTo="/browse"
              />
            )}
          </div>
        </div>
      )}

      {activeTab === 'watches' && (
        <div className="profile-panel active" id="panel-watches">
          <div id="profile-watches-list">
            {priceWatches.length ? (
              priceWatches.map((w) => (
                <div key={w.listingId} className="watch-item">
                  <div>
                    <strong>{w.listingTitle}</strong>
                    <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                      Alert below {formatMoney(w.targetPrice)}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Link to={`/listings/${w.listingId}`} className="btn btn-outline btn-sm">
                      View
                    </Link>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={() => {
                        removePriceWatch(w.listingId);
                        toast('Price watch removed.', 'info');
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                icon={
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 3" />
                  </svg>
                }
                title="No price watches yet"
                description="Set one from any rental's details page."
                actionLabel="Browse rentals"
                actionTo="/browse"
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
