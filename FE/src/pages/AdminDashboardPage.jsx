import { useCallback, useEffect, useState } from 'react';
import {
  createListing,
  deleteListing,
  getListings,
  updateListing,
} from '../services/listingService';
import { cancelBooking, getAllBookings } from '../services/bookingService';
import { createCoupon, getCoupons, toggleCoupon } from '../services/pricingService';
import { getCategories } from '../services/staticDataService';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { formatShortDate } from '../utils/dates';
import { categoryLabel } from '../utils/format';
import Modal from '../components/common/Modal';

const EMPTY_LISTING = {
  title: '',
  category: 'cars',
  location: '',
  basePrice: 50,
  demandTier: 'medium',
  badge: '',
  shortDescription: '',
  image: '',
  featuresText: '',
  policiesText: '',
  available: true,
};

export default function AdminDashboardPage() {
  const { formatMoney } = usePreferences();
  const { toast } = useToast();

  const [tab, setTab] = useState('listings');
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_LISTING);
  const [saving, setSaving] = useState(false);

  const [couponForm, setCouponForm] = useState({
    code: '',
    discountPercent: 10,
    expiresAt: '2030-12-31',
  });
  const [savingCoupon, setSavingCoupon] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [lRes, bRes, cRes, cats] = await Promise.all([
        getListings({ limit: 150 }),
        getAllBookings(),
        getCoupons(),
        getCategories(),
      ]);
      setListings(lRes.listings || []);
      setBookings(bRes || []);
      setCoupons(cRes || []);
      setCategories(cats || []);
    } catch (err) {
      toast(err.message || 'Could not load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_LISTING);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.mongoId);
    setForm({
      title: item.title || '',
      category: item.category || 'cars',
      location: item.location || '',
      basePrice: item.basePrice || 50,
      demandTier: item.demandTier || 'medium',
      badge: item.badge || '',
      shortDescription: item.shortDescription || '',
      image: item.image || '',
      featuresText: (item.features || []).join(', '),
      policiesText: (item.policies || []).join(', '),
      available: item.available !== false,
    });
    setModalOpen(true);
  };

  const handleSaveListing = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.location.trim() || Number(form.basePrice) < 1) {
      toast('Title, location, and valid base price are required.', 'error');
      return;
    }

    const payload = {
      title: form.title.trim(),
      category: form.category,
      location: form.location.trim(),
      basePrice: Number(form.basePrice),
      demandTier: form.demandTier,
      badge: form.badge.trim(),
      shortDescription: form.shortDescription.trim(),
      image: form.image.trim(),
      features: form.featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      policies: form.policiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      available: form.available,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateListing(editingId, payload);
        toast('Listing updated.', 'success');
      } else {
        await createListing(payload);
        toast('Listing created.', 'success');
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      toast(err.message || 'Could not save listing.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteListing = async (item) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;
    try {
      await deleteListing(item.mongoId);
      toast('Listing deleted.', 'info');
      await loadAll();
    } catch (err) {
      toast(err.message || 'Could not delete listing.', 'error');
    }
  };

  const handleAdminCancelBooking = async (bookingId) => {
    try {
      await cancelBooking(bookingId);
      toast('Booking cancelled.', 'info');
      await loadAll();
    } catch (err) {
      toast(err.message || 'Could not cancel booking.', 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code.trim()) {
      toast('Coupon code is required.', 'error');
      return;
    }
    setSavingCoupon(true);
    try {
      await createCoupon(couponForm);
      toast('Coupon created.', 'success');
      setCouponForm({ code: '', discountPercent: 10, expiresAt: '2030-12-31' });
      await loadAll();
    } catch (err) {
      toast(err.message || 'Could not create coupon.', 'error');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCoupon = async (c) => {
    try {
      await toggleCoupon(c._id, !c.active);
      toast(`Coupon ${c.code} ${c.active ? 'paused' : 'activated'}.`, 'info');
      await loadAll();
    } catch (err) {
      toast(err.message || 'Could not update coupon.', 'error');
    }
  };

  const confirmedRevenue = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  const visibleListings = listings.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.title?.toLowerCase().includes(q) ||
      l.location?.toLowerCase().includes(q) ||
      l.category?.toLowerCase().includes(q)
    );
  });

  return (
    <section className="section container">
      <div className="flex-between" style={{ flexWrap: 'wrap', gap: 16, marginBottom: 'var(--sp-lg)' }}>
        <div>
          <span className="eyebrow">Operations</span>
          <h1 style={{ marginTop: 6 }}>Admin Dashboard</h1>
          <p className="muted">Manage catalog listings, bookings, and coupons in MongoDB.</p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn btn-primary">
          + Add Listing
        </button>
      </div>

      <div className="admin-kpi-grid">
        <div className="profile-stat">
          <div className="num">{loading ? '—' : listings.length}</div>
          <div className="lbl">Total Listings</div>
        </div>
        <div className="profile-stat">
          <div className="num">{loading ? '—' : bookings.length}</div>
          <div className="lbl">Total Bookings</div>
        </div>
        <div className="profile-stat">
          <div className="num">{loading ? '—' : formatMoney(confirmedRevenue)}</div>
          <div className="lbl">Confirmed Revenue</div>
        </div>
        <div className="profile-stat">
          <div className="num">{loading ? '—' : coupons.filter((c) => c.active).length}</div>
          <div className="lbl">Active Coupons</div>
        </div>
      </div>

      <div className="profile-tabs">
        <button
          type="button"
          className={`profile-tab ${tab === 'listings' ? 'active' : ''}`}
          onClick={() => setTab('listings')}
        >
          Listings ({listings.length})
        </button>
        <button
          type="button"
          className={`profile-tab ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          Bookings ({bookings.length})
        </button>
        <button
          type="button"
          className={`profile-tab ${tab === 'coupons' ? 'active' : ''}`}
          onClick={() => setTab('coupons')}
        >
          Coupons ({coupons.length})
        </button>
      </div>

      {tab === 'listings' && (
        <div>
          <div className="search-box" style={{ maxWidth: 400, marginBottom: 'var(--sp-md)' }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter listings by title, city, category..."
            />
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Base / day</th>
                  <th>Demand</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleListings.map((item) => (
                  <tr key={item.mongoId}>
                    <td><strong>{item.title}</strong></td>
                    <td className="muted">{categoryLabel(item.category)}</td>
                    <td className="muted">{item.location}</td>
                    <td><strong>{formatMoney(item.basePrice)}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{item.demandTier}</td>
                    <td>{item.available !== false ? 'Available' : 'Paused'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="btn btn-outline btn-sm"
                        style={{ marginRight: 6 }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item)}
                        className="btn-ghost btn-sm"
                        style={{ color: 'var(--c-error)' }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Listing</th>
                <th>Customer</th>
                <th>Dates</th>
                <th>Total</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const canCancel = b.status === 'confirmed' && new Date(b.startDate) > new Date();
                return (
                  <tr key={b._id}>
                    <td><strong>{b.listing?.title || 'Deleted listing'}</strong></td>
                    <td>
                      <div>{b.fullName || b.user?.name}</div>
                      <div className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
                        {b.email || b.user?.email}
                      </div>
                    </td>
                    <td>
                      {formatShortDate(b.startDate)} → {formatShortDate(b.endDate)}
                    </td>
                    <td><strong>{formatMoney(b.totalPrice)}</strong></td>
                    <td style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: 'var(--fs-xs)' }}>
                      {b.status}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => handleAdminCancelBooking(b._id)}
                          className="btn btn-outline btn-sm"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center muted" style={{ padding: 'var(--sp-lg)' }}>
                    No bookings recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'coupons' && (
        <div className="admin-coupon-grid">
          <form className="form-card" onSubmit={handleCreateCoupon}>
            <h3 style={{ marginBottom: 'var(--sp-md)' }}>Create coupon</h3>
            <div className="field" style={{ marginBottom: 'var(--sp-sm)' }}>
              <label htmlFor="cp-code">Code</label>
              <input
                id="cp-code"
                type="text"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="SUMMER25"
              />
            </div>
            <div className="field" style={{ marginBottom: 'var(--sp-sm)' }}>
              <label htmlFor="cp-pct">Discount (%)</label>
              <input
                id="cp-pct"
                type="number"
                min="1"
                max="90"
                value={couponForm.discountPercent}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountPercent: Number(e.target.value) })
                }
              />
            </div>
            <div className="field" style={{ marginBottom: 'var(--sp-md)' }}>
              <label htmlFor="cp-exp">Expires at</label>
              <input
                id="cp-exp"
                type="date"
                value={couponForm.expiresAt}
                onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
              />
            </div>
            <button type="submit" disabled={savingCoupon} className="btn btn-primary btn-block">
              {savingCoupon ? 'Creating...' : 'Add coupon'}
            </button>
          </form>

          <div>
            {coupons.map((c) => (
              <div key={c._id} className="watch-item">
                <div>
                  <strong>{c.code}</strong> · {c.discountPercent}% off
                  <p className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
                    Expires {formatShortDate(c.expiresAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(c)}
                  className="btn btn-outline btn-sm"
                >
                  {c.active ? 'Active (Pause)' : 'Paused (Activate)'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingId ? 'Edit listing' : 'Create listing'}
      >
        <form onSubmit={handleSaveListing}>
          <div className="form-grid">
            <div className="field full">
              <label>Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Location</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Base price / day (USD)</label>
              <input
                type="number"
                min="1"
                required
                value={form.basePrice}
                onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label>Demand tier</label>
              <select
                value={form.demandTier}
                onChange={(e) => setForm({ ...form, demandTier: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="peak">Peak</option>
              </select>
            </div>

            <div className="field">
              <label>Badge (optional)</label>
              <input
                type="text"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                placeholder="Popular, Featured..."
              />
            </div>

            <div className="field">
              <label>Image URL</label>
              <input
                type="url"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://images.unsplash.com/..."
              />
            </div>

            <div className="field full">
              <label>Short description</label>
              <textarea
                rows={2}
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              />
            </div>

            <div className="field full">
              <label>Features (comma-separated)</label>
              <input
                type="text"
                value={form.featuresText}
                onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                placeholder="Electric, 4 Seats, Automatic"
              />
            </div>

            <div className="field full">
              <label>Policies (comma-separated)</label>
              <input
                type="text"
                value={form.policiesText}
                onChange={(e) => setForm({ ...form, policiesText: e.target.value })}
                placeholder="Minimum age 21, Free cancellation up to 48h"
              />
            </div>

            <div className="field full">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) => setForm({ ...form, available: e.target.checked })}
                />{' '}
                Available for booking
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 'var(--sp-md)' }}>
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="btn btn-outline btn-sm"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create listing'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
