import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getListings } from '../services/listingService';
import { getCategories } from '../services/staticDataService';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { useReveal } from '../hooks/useAnimations';
import RentalCard from '../components/rentals/RentalCard';
import CompareModal from '../components/rentals/CompareModal';
import SkeletonCard from '../components/common/SkeletonCard';
import EmptyState from '../components/common/EmptyState';
import CustomSelect from '../components/common/CustomSelect';

const PAGE_LIMIT = 12;

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addRecentSearch } = usePreferences();
  const { toast } = useToast();

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('q') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || '');
  const [demandTier, setDemandTier] = useState(() => searchParams.get('demand') || '');
  const [sort, setSort] = useState(() => searchParams.get('sort') || '');
  const [page, setPage] = useState(() => Number(searchParams.get('page')) || 1);
  const presetPickup = searchParams.get('pickup') || '';

  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const catParam = searchParams.get('category') || '';
    setSearchInput(qParam);
    setDebouncedSearch(qParam);
    setCategory(catParam);
  }, [searchParams]);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch(trimmed);
      setPage(1);
      if (trimmed) addRecentSearch(trimmed);
    }, 320);
    return () => clearTimeout(t);
  }, [searchInput, addRecentSearch]);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getListings({
        search: debouncedSearch,
        category,
        demandTier,
        sort,
        page,
        limit: PAGE_LIMIT,
      });
      setListings(res.listings || []);
      setTotal(res.total || 0);
      setTotalPages(Math.max(res.pages || 1, 1));
    } catch (err) {
      setError(err.message || 'We had trouble loading rentals. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, demandTier, sort, page]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  useReveal(listings.length);

  const updateFilterParam = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setSearchParams(next, { replace: true });
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        toast('You can compare up to 3 at a time.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const comparedListings = compareIds
    .map((id) => listings.find((l) => l.id === id))
    .filter(Boolean);

  const categoryOptions = [
    { value: '', label: 'All categories' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const demandOptions = [
    { value: '', label: 'Any demand' },
    { value: 'low', label: 'Low demand' },
    { value: 'medium', label: 'Medium demand' },
    { value: 'high', label: 'High demand' },
    { value: 'peak', label: 'Peak demand' },
  ];

  const sortOptions = [
    { value: '', label: 'Relevance' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Top Rated' },
  ];

  return (
    <>
      <section className="page-hero container">
        <span className="eyebrow reveal">Full catalog</span>
        <h1 className="reveal">Browse rentals</h1>
        <p className="reveal">Sixteen categories, priced live. Filter by what matters to you.</p>
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <div className="toolbar reveal">
          <div className="search-box">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <label htmlFor="browse-search" style={{ position: 'absolute', left: '-9999px' }}>
              Search rentals
            </label>
            <input
              type="text"
              id="browse-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title, location, category..."
            />
          </div>

          <div className="filter-row">
            <CustomSelect
              id="browse-category"
              value={category}
              onChange={(val) => {
                setCategory(val);
                setPage(1);
                updateFilterParam({ category: val });
              }}
              options={categoryOptions}
              className="select-field"
              ariaLabel="Filter by category"
            />
            <CustomSelect
              id="browse-demand"
              value={demandTier}
              onChange={(val) => {
                setDemandTier(val);
                setPage(1);
                updateFilterParam({ demand: val });
              }}
              options={demandOptions}
              className="select-field"
              ariaLabel="Filter by demand"
            />
            <CustomSelect
              id="browse-sort"
              value={sort}
              onChange={(val) => {
                setSort(val);
                setPage(1);
                updateFilterParam({ sort: val });
              }}
              options={sortOptions}
              className="select-field"
              ariaLabel="Sort results"
            />
          </div>
        </div>

        <div className="chip-row" id="browse-chips" style={{ marginTop: 0, marginBottom: 'var(--sp-md)' }}>
          {categories.slice(0, 9).map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip ${category === c.id ? 'active' : ''}`}
              onClick={() => {
                const nextCat = category === c.id ? '' : c.id;
                setCategory(nextCat);
                setPage(1);
                updateFilterParam({ category: nextCat });
              }}
            >
              {c.name}
            </button>
          ))}
        </div>

        {presetPickup && (
          <p className="tag" style={{ marginBottom: 'var(--sp-md)' }}>
            Showing rentals for pickup on{' '}
            {new Date(presetPickup).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} — dates carry through when you book.
          </p>
        )}

        <p className="results-meta" id="browse-results-meta">
          {loading ? 'Loading rentals...' : `${total} rental${total === 1 ? '' : 's'} found`}
        </p>

        <div className="card-grid" id="browse-grid">
          {loading ? (
            <SkeletonCard count={8} />
          ) : error ? (
            <EmptyState
              fullGrid
              title="Something didn't load"
              description={error}
              actionLabel="Try again"
              onAction={fetchCatalog}
            />
          ) : listings.length === 0 ? (
            <EmptyState
              fullGrid
              icon={
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              }
              title="No rentals match yet"
              description="Try widening your filters or searching a different term."
            />
          ) : (
            listings.map((listing) => {
              const isCompared = compareIds.includes(listing.id);
              return (
                <RentalCard
                  key={listing.id}
                  listing={listing}
                  compareEnabled
                  isCompared={isCompared}
                  compareDisabled={!isCompared && compareIds.length >= 3}
                  onToggleCompare={toggleCompare}
                />
              );
            })
          )}
        </div>

        {!loading && totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 'var(--sp-xl)', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => {
              const p = idx + 1;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-outline'}`}
                >
                  {p}
                </button>
              );
            })}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            >
              Next
            </button>
          </div>
        )}
      </section>

      <div className={`compare-bar ${comparedListings.length > 0 ? 'is-open' : ''}`} id="compare-bar">
        <div className="compare-bar-inner container">
          <div className="compare-bar-items" id="compare-bar-items">
            {comparedListings.length > 0 ? (
              comparedListings.map((l) => (
                <span key={l.id} className="compare-chip">
                  {l.title.length > 22 ? `${l.title.slice(0, 20)}…` : l.title}
                  <button
                    type="button"
                    aria-label="Remove"
                    onClick={() => toggleCompare(l.id)}
                  >
                    &times;
                  </button>
                </span>
              ))
            ) : (
              <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>
                Pick 2–3 rentals to compare
              </span>
            )}
          </div>
          <div className="compare-bar-actions">
            <button
              type="button"
              className="btn-ghost btn-sm"
              id="compare-clear"
              onClick={() => setCompareIds([])}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              id="compare-now"
              disabled={comparedListings.length < 2}
              onClick={() => setCompareOpen(true)}
            >
              {`Compare (${comparedListings.length})`}
            </button>
          </div>
        </div>
      </div>

      <CompareModal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        listings={comparedListings}
      />
    </>
  );
}
