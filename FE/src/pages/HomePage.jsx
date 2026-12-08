import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getListings } from '../services/listingService';
import { getCategories, getFaq, getFeatured, getTestimonials } from '../services/staticDataService';
import { usePreferences } from '../context/PreferencesContext';
import { useCounters, useReveal } from '../hooks/useAnimations';
import { calculatePrice } from '../utils/pricing';
import { addDaysISO, toInputDate } from '../utils/dates';
import { categoryLabel } from '../utils/format';
import RentalCard from '../components/rentals/RentalCard';
import SkeletonCard from '../components/common/SkeletonCard';
import EmptyState from '../components/common/EmptyState';
import CustomSelect from '../components/common/CustomSelect';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    formatMoney,
    favorites,
    recentlyViewed,
    addRecentSearch,
    getDraftBooking,
    setDraftBooking,
  } = usePreferences();

  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [featuredData, setFeaturedData] = useState(null);
  const [testimonials, setTestimonials] = useState([]);
  const [faq, setFaq] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchPickup, setSearchPickup] = useState('');
  const [openFaqId, setOpenFaqId] = useState('f1');
  const [scenarioIdx, setScenarioIdx] = useState(0);

  const todayISO = toInputDate(new Date());

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [listingRes, cats, feat, tests, faqs] = await Promise.all([
        getListings({ limit: 100 }),
        getCategories(),
        getFeatured(),
        getTestimonials(),
        getFaq(),
      ]);
      setListings(listingRes.listings || []);
      setCategories(cats || []);
      setFeaturedData(feat || null);
      setTestimonials(tests || []);
      setFaq(faqs || []);
    } catch (err) {
      setError(err.message || 'We had trouble loading featured rentals. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useReveal(listings.length + (featuredData ? 1 : 0));
  useCounters(featuredData ? 1 : 0);

  useEffect(() => {
    const timer = setInterval(() => {
      setScenarioIdx((i) => (i + 1) % 3);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const featuredListings = useMemo(() => {
    if (!featuredData?.featuredIds || !listings.length) return listings.slice(0, 6);
    const matched = featuredData.featuredIds
      .map((id) => listings.find((l) => l.id === id))
      .filter(Boolean);
    return matched.length ? matched : listings.slice(0, 6);
  }, [featuredData, listings]);

  const recentListings = useMemo(
    () => recentlyViewed.map((id) => listings.find((l) => l.id === id)).filter(Boolean),
    [recentlyViewed, listings]
  );

  const recommended = useMemo(() => {
    const seedIds = [...new Set([...favorites, ...recentlyViewed])];
    if (!seedIds.length || !listings.length) return { items: [], topCategory: null };

    const seedListings = seedIds.map((id) => listings.find((l) => l.id === id)).filter(Boolean);
    if (!seedListings.length) return { items: [], topCategory: null };

    const catScores = seedListings.reduce((acc, l) => {
      acc[l.category] = (acc[l.category] || 0) + 1;
      return acc;
    }, {});
    const avgPrice = seedListings.reduce((sum, l) => sum + l.basePrice, 0) / seedListings.length;
    const maxSpread = Math.max(...listings.map((l) => Math.abs(l.basePrice - avgPrice)), 1);

    const items = listings
      .filter((l) => !seedIds.includes(l.id))
      .map((l) => {
        const catScore = catScores[l.category] || 0;
        const priceScore = 1 - Math.abs(l.basePrice - avgPrice) / maxSpread;
        const ratingScore = (l.rating || 4.5) / 5;
        return { listing: l, score: catScore * 3 + priceScore * 1.4 + ratingScore * 0.8 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.listing);

    const topCategory = Object.entries(catScores).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return { items, topCategory };
  }, [favorites, recentlyViewed, listings]);

  const previewListing = useMemo(
    () => listings.find((l) => l.id === 'l15') || listings[0] || null,
    [listings]
  );

  const previewScenario = useMemo(() => {
    if (!previewListing) return null;
    const scenarios = [
      { label: 'Booked 3 weeks ahead', leadDays: 21 },
      { label: 'Weekend getaway', leadDays: 9 },
      { label: 'Booked last minute', leadDays: 1 },
    ];
    const s = scenarios[scenarioIdx];
    const start = addDaysISO(todayISO, s.leadDays);
    const end = addDaysISO(start, 4);
    const result = calculatePrice({
      basePrice: previewListing.basePrice,
      demandTier: previewListing.demandTier,
      startDate: start,
      endDate: end,
    });
    return { label: s.label, total: result.finalTotal, title: previewListing.title };
  }, [previewListing, scenarioIdx, todayISO]);

  const tickerItems = useMemo(() => {
    if (!listings.length) return [];
    const sample = [...listings].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 14);
    const end = addDaysISO(todayISO, 4);
    return sample.map((l) => {
      const calc = calculatePrice({
        basePrice: l.basePrice,
        demandTier: l.demandTier,
        startDate: todayISO,
        endDate: end,
      });
      return {
        id: l.id,
        title: l.title,
        demandTier: l.demandTier,
        perDay: calc.finalTotal / 4,
        up: calc.finalTotal >= l.basePrice * 4,
      };
    });
  }, [listings, todayISO]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const term = searchTerm.trim();
    if (term) addRecentSearch(term);
    if (searchPickup) {
      const draft = getDraftBooking() || {};
      setDraftBooking({ ...draft, pickup: searchPickup });
    }
    const params = new URLSearchParams();
    if (term) params.set('q', term);
    if (searchCategory) params.set('category', searchCategory);
    if (searchPickup) params.set('pickup', searchPickup);
    navigate(`/browse${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const categoryOptions = [
    { value: '', label: 'Any category' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const avatarGrads = [
    'sage-sand',
    'dustyblue-sand',
    'coral-sand',
    'olive-sand',
    'ocean-sand',
    'terracotta-sand',
  ];

  return (
    <>
      {/* ================= HERO ================= */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow reveal">Rentals, priced honestly</span>
            <h1 className="reveal">
              A price you can <em>trust</em>, before you ever ask.
            </h1>
            <p className="hero-sub reveal">
              DynamicRent shows you exactly how your rental price is built — base rate, demand, timing, and every discount — for cars, villas, gear, and more, across 68 cities.
            </p>

            <form
              className="hero-search reveal"
              id="hero-search-form"
              role="search"
              aria-label="Search rentals"
              onSubmit={handleHeroSearch}
            >
              <div className="search-field">
                <label htmlFor="hero-search-input">What are you renting</label>
                <input
                  type="text"
                  id="hero-search-input"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Villa in Santorini, camera in Tokyo..."
                />
              </div>

              <div className="search-field">
                <label htmlFor="hero-category">Category</label>
                <CustomSelect
                  id="hero-category"
                  value={searchCategory}
                  onChange={setSearchCategory}
                  options={categoryOptions}
                  ariaLabel="Category"
                />
              </div>

              <div className="search-field">
                <label htmlFor="hero-when">Pickup date</label>
                <input
                  type="date"
                  id="hero-when"
                  min={todayISO}
                  value={searchPickup}
                  onChange={(e) => setSearchPickup(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary ripple-host">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                Search
              </button>
            </form>

            <div className="chip-row" id="home-chips" aria-label="Popular categories">
              {categories.slice(0, 10).map((c) => (
                <Link key={c.id} className="chip" to={`/browse?category=${c.id}`}>
                  {c.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <figure className="hero-photo p1 float-anim-slow">
              <div className="thumb-fill grad-ocean-terracotta" style={{ width: '100%', height: '100%' }} />
            </figure>
            <figure className="hero-photo p2 float-anim">
              <div className="thumb-fill grad-sage-cream" style={{ width: '100%', height: '100%' }} />
            </figure>
            <div className="hero-price-card float-anim" aria-label="Live pricing example">
              <div className="label">Live pricing preview</div>
              <div key={scenarioIdx} className="amount price-tick" id="pricing-preview-amount">
                {previewScenario ? formatMoney(previewScenario.total) : '$0'}
              </div>
              <div className="row">
                <span id="pricing-preview-meta">
                  {previewScenario ? `${previewScenario.title} · ${previewScenario.label}` : 'Loading example...'}
                </span>
              </div>
              <div className="badge-live">
                <span className="dot dot-pulse" /> Updating in real time
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= STATS ================= */}
      {featuredData?.stats && (
        <section className="section container">
          <div className="stats-strip reveal-stagger" id="stats-grid">
            {featuredData.stats.map((s) => (
              <div key={s.label} className="stat-item">
                <div className="num">
                  <span data-counter data-target={s.value} data-suffix={s.suffix}>
                    0
                  </span>
                </div>
                <div className="lbl">{s.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= LIVE PRICE TICKER ================= */}
      {tickerItems.length > 0 && (
        <div className="price-ticker" aria-label="Live rental prices">
          <div className="price-ticker-track" id="price-ticker-track">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <span key={`${item.id}-${idx}`} className="ticker-item">
                <span className={`ticker-dot tier-${item.demandTier}`} />
                <Link to={`/listings/${item.id}`}>{item.title}</Link>
                <strong>{formatMoney(item.perDay)}/day</strong>
                <span className={`ticker-trend ${item.up ? 'up' : 'down'}`}>
                  {item.up ? '▲' : '▼'}
                </span>
                <span className="ticker-sep">·</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ================= RECOMMENDED FOR YOU ================= */}
      {recommended.items.length > 0 && (
        <section className="section container" id="recommended-section">
          <div className="section-head reveal">
            <span className="eyebrow">Built from your activity, in your browser</span>
            <h2 id="recommended-heading">Recommended for you</h2>
            <p id="recommended-subhead">
              {recommended.topCategory
                ? `Weighted toward ${categoryLabel(recommended.topCategory).toLowerCase()} and rentals near your usual price range — computed live from your favorites and recently viewed.`
                : 'Computed live from your favorites and recently viewed.'}
            </p>
          </div>
          <div className="card-grid" id="recommended-grid">
            {recommended.items.map((l) => (
              <RentalCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      {/* ================= FEATURED ================= */}
      <section className="section container">
        <div className="section-head reveal">
          <span className="eyebrow">Handpicked</span>
          <h2>Featured this week</h2>
          <p>A short list of rentals our travelers keep coming back to.</p>
        </div>
        <div className="card-grid" id="featured-grid">
          {loading ? (
            <SkeletonCard count={6} />
          ) : error ? (
            <EmptyState
              fullGrid
              title="Something didn't load"
              description={error}
              actionLabel="Try again"
              onAction={loadData}
            />
          ) : (
            featuredListings.map((l) => <RentalCard key={l.id} listing={l} />)
          )}
        </div>
        <div className="text-center mt-lg">
          <Link to="/browse" className="btn btn-outline">
            Browse all rentals
          </Link>
        </div>
      </section>

      {/* ================= RECENTLY VIEWED ================= */}
      {recentListings.length > 0 && (
        <section className="section container" id="recently-viewed-section">
          <div className="section-head reveal">
            <span className="eyebrow">Picking up where you left off</span>
            <h2>Recently viewed</h2>
          </div>
          <div className="card-grid" id="recently-viewed-grid">
            {recentListings.map((l) => (
              <RentalCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      {/* ================= DESTINATIONS ================= */}
      {featuredData?.destinations && (
        <section className="section container">
          <div className="section-head reveal">
            <span className="eyebrow">Where people are going</span>
            <h2>Popular destinations</h2>
          </div>
          <div className="scroller" id="destinations-grid">
            {featuredData.destinations.map((d) => (
              <Link
                key={d.name}
                className="dest-card reveal-scale"
                to={`/browse?q=${encodeURIComponent(d.name)}`}
              >
                <img className="dest-img" src={d.image} alt={d.name} loading="lazy" />
                <div className="overlay">
                  <h4>{d.name}</h4>
                  <span>
                    {d.country} · {d.listingCount} rentals
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ================= PRICING EXPLAINER ================= */}
      <section className="section container">
        <div className="section-head center reveal" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="eyebrow">How the number gets built</span>
          <h2>Six factors. One transparent total.</h2>
          <p>
            Every price on DynamicRent is calculated live from your dates and the item's current demand — never a flat number pulled from nowhere.
          </p>
        </div>
        <div className="formula-flow reveal-stagger">
          <div className="formula-step"><div className="k">Base × Days</div><div className="v">Start</div></div>
          <span className="formula-arrow">→</span>
          <div className="formula-step"><div className="k">Demand</div><div className="v">×0.85–1.45</div></div>
          <span className="formula-arrow">→</span>
          <div className="formula-step"><div className="k">Lead Time</div><div className="v">± discount</div></div>
          <span className="formula-arrow">→</span>
          <div className="formula-step"><div className="k">Weekend</div><div className="v">+ premium</div></div>
          <span className="formula-arrow">→</span>
          <div className="formula-step"><div className="k">Duration</div><div className="v">− discount</div></div>
          <span className="formula-arrow">→</span>
          <div className="formula-step"><div className="k">Coupon</div><div className="v">− code</div></div>
          <span className="formula-arrow">=</span>
          <div className="formula-step" style={{ background: 'var(--c-charcoal)', color: 'var(--c-cream)' }}>
            <div className="k" style={{ color: 'rgba(246,241,230,0.6)' }}>Final Price</div>
            <div className="v">Total</div>
          </div>
        </div>
        <div className="text-center">
          <Link to="/pricing" className="btn btn-accent">
            Try the pricing simulator
          </Link>
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      {testimonials.length > 0 && (
        <section className="section container">
          <div className="section-head reveal">
            <span className="eyebrow">Trusted by travelers</span>
            <h2>What renters are saying</h2>
          </div>
          <div className="scroller" id="testimonial-scroller">
            {testimonials.map((t, i) => (
              <div key={t.id} className="testimonial-card reveal">
                <div className="stars">
                  {'★'.repeat(Math.round(t.rating))}
                  {'☆'.repeat(5 - Math.round(t.rating))}
                </div>
                <p className="quote">"{t.quote}"</p>
                <div className="person">
                  <div className={`avatar grad-${avatarGrads[i % avatarGrads.length]}`}>
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <div className="name">{t.name}</div>
                    <div className="loc">{t.location}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= FAQ ================= */}
      {faq.length > 0 && (
        <section className="section container-narrow">
          <div className="section-head center reveal">
            <span className="eyebrow">Questions</span>
            <h2>Frequently asked</h2>
          </div>
          <div className="faq-list" id="home-faq">
            {faq.slice(0, 6).map((f) => {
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
      )}

      {/* ================= CTA ================= */}
      <section className="section container">
        <div className="cta-band reveal-scale">
          <h2>Ready to see your price?</h2>
          <p>Browse rentals with the full breakdown shown up front — no guesswork at checkout.</p>
          <Link to="/browse" className="btn btn-primary ripple-host">
            Start browsing
          </Link>
        </div>
      </section>
    </>
  );
}
