import { Link } from 'react-router-dom';
import Modal from '../common/Modal';
import { usePreferences } from '../../context/PreferencesContext';
import { getDemandInfo } from '../../utils/pricing';

export default function CompareModal({ isOpen, onClose, listings = [] }) {
  const { formatMoney } = usePreferences();
  if (!listings.length) return null;

  const rows = [
    { label: 'Price / day', get: (l) => formatMoney(l.basePrice) },
    { label: 'Rating', get: (l) => `${Number(l.rating || 4.5).toFixed(1)} ★ (${l.reviews || 0})` },
    { label: 'Location', get: (l) => l.location },
    { label: 'Demand', get: (l) => getDemandInfo(l.demandTier).label },
    { label: 'Top features', get: (l) => (l.features || []).slice(0, 3).join(', ') },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Comparing ${listings.length} rentals`}>
      <div className="compare-table">
        <div className="compare-table-row compare-table-head">
          <div />
          {listings.map((l) => (
            <div key={l.id}>
              <strong>{l.title}</strong>
              <div className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
                {l.category.replace(/-/g, ' ')}
              </div>
            </div>
          ))}
        </div>

        {rows.map((row) => (
          <div key={row.label} className="compare-table-row">
            <div className="compare-table-label">{row.label}</div>
            {listings.map((l) => (
              <div key={l.id}>{String(row.get(l))}</div>
            ))}
          </div>
        ))}

        <div className="compare-table-row">
          <div />
          {listings.map((l) => (
            <div key={l.id}>
              <Link to={`/listings/${l.id}`} onClick={onClose} className="btn btn-outline btn-sm">
                View
              </Link>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
