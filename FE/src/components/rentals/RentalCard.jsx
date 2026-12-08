import { Link } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/ToastContext';
import { categoryLabel } from '../../utils/format';

const DEMAND_BADGE_LABEL = {
  low: 'Low demand',
  medium: '',
  high: 'High demand',
  peak: 'Peak demand',
};

export default function RentalCard({
  listing,
  compareEnabled = false,
  isCompared = false,
  compareDisabled = false,
  onToggleCompare,
}) {
  const { isFavorite, toggleFavorite, formatMoney } = usePreferences();
  const { toast } = useToast();
  const isFav = isFavorite(listing.id);
  const demand = DEMAND_BADGE_LABEL[listing.demandTier];

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
    e.currentTarget.style.setProperty('--my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
  };

  const handleFavClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nowFav = toggleFavorite(listing.id);
    toast(nowFav ? 'Added to favorites' : 'Removed from favorites', 'success', 2200);
  };

  return (
    <article
      className="rental-card reveal is-visible"
      data-listing-id={listing.id}
      onPointerMove={handlePointerMove}
    >
      <div className="thumb">
        <Link to={`/listings/${listing.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
          {listing.image ? (
            <img className="thumb-fill" src={listing.image} alt={listing.title} loading="lazy" />
          ) : (
            <div className={`thumb-fill with-icon grad-${listing.gradient || 'sage-sand'}`} />
          )}
        </Link>

        {listing.badge ? (
          <span className="badge">{listing.badge}</span>
        ) : (
          demand && <span className={`badge tier-${listing.demandTier}`}>{demand}</span>
        )}

        <button
          type="button"
          className={`fav-btn ripple-host ${isFav ? 'is-active' : ''}`}
          onClick={handleFavClick}
          aria-label="Save to favorites"
          aria-pressed={isFav}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            style={{ flexShrink: 0 }}
          >
            <path d="M12 21s-7.5-4.6-10-9.2C.4 8.2 2.3 4.5 6 4.5c2 0 3.6 1 6 3 2.4-2 4-3 6-3 3.7 0 5.6 3.7 4 7.3-2.5 4.6-10 9.2-10 9.2Z" />
          </svg>
        </button>

        {compareEnabled && (
          <label className="compare-check" title="Add to comparison" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={isCompared}
              disabled={compareDisabled}
              onChange={() => onToggleCompare?.(listing.id)}
            />
            <span>Compare</span>
          </label>
        )}
      </div>

      <div className="body">
        <span className="cat">{categoryLabel(listing.category)}</span>
        <Link to={`/listings/${listing.id}`}>
          <h4>{listing.title}</h4>
        </Link>
        <span className="loc">{listing.location}</span>
        <p className="card-blurb">{listing.shortDescription}</p>
        <div className="meta-row">
          <span className="rating">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--c-gold)" style={{ flexShrink: 0 }}>
              <path d="M12 2.5l2.9 6.4 6.9.7-5.2 4.8 1.5 6.9L12 17.9l-6.1 3.4 1.5-6.9L2.2 9.6l6.9-.7L12 2.5z" />
            </svg>
            {Number(listing.rating || 4.5).toFixed(1)}{' '}
            <span className="muted">({listing.reviews || 0})</span>
          </span>
          <div className="price">
            <div className="amount">{formatMoney(listing.basePrice)}</div>
            <div className="unit">per day</div>
          </div>
        </div>
      </div>
    </article>
  );
}
