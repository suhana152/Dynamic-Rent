import { usePreferences } from '../../context/PreferencesContext';

export default function PriceBreakdown({
  steps = [],
  finalTotal = 0,
  quantity = 1,
  showBars = false,
  totalLabel = 'Total',
}) {
  const { formatMoney } = usePreferences();
  const maxAbs = Math.max(...steps.map((s) => Math.abs(s.amount)), 1);
  const grandTotal = Math.round(finalTotal * quantity * 100) / 100;

  return (
    <div className="breakdown-list">
      {steps.map((s) => {
        const prefix = s.amount < 0 ? '-' : s.type === 'charge' ? '+' : '';
        const widthPct = Math.max((Math.abs(s.amount) / maxAbs) * 100, 3);
        return (
          <div key={s.key}>
            <div className={`row ${s.type}`}>
              <span>{s.label}</span>
              <span className="val">
                {prefix}
                {formatMoney(Math.abs(s.amount))}
              </span>
            </div>
            {showBars && (
              <div className="sim-bar-track">
                <div className={`sim-bar-fill ${s.type}`} style={{ width: `${widthPct}%` }} />
              </div>
            )}
          </div>
        );
      })}
      {quantity > 1 && (
        <div className="row">
          <span>Quantity x{quantity}</span>
          <span className="val" />
        </div>
      )}
      <div className="row total">
        <span>{totalLabel}</span>
        <span className="val">{formatMoney(grandTotal)}</span>
      </div>
    </div>
  );
}
