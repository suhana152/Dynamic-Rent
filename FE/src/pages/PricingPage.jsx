import { useEffect, useState } from 'react';
import { simulateQuote } from '../services/pricingService';
import { usePreferences } from '../context/PreferencesContext';
import { useReveal } from '../hooks/useAnimations';
import { calculatePrice, getDemandInfo } from '../utils/pricing';
import { addDaysISO, toInputDate } from '../utils/dates';
import PriceBreakdown from '../components/common/PriceBreakdown';

const DEMAND_TIERS = ['low', 'medium', 'high', 'peak'];

export default function PricingPage() {
  const { formatMoney } = usePreferences();

  const [basePrice, setBasePrice] = useState(50);
  const [days, setDays] = useState(4);
  const [leadDays, setLeadDays] = useState(0);
  const [demandIdx, setDemandIdx] = useState(1);
  const [couponCode, setCouponCode] = useState('');

  const demandTier = DEMAND_TIERS[demandIdx];
  const todayISO = toInputDate(new Date());
  const startDate = addDaysISO(todayISO, leadDays);
  const endDate = addDaysISO(startDate, days);

  const [result, setResult] = useState(() =>
    calculatePrice({ basePrice, demandTier, startDate, endDate, couponCode })
  );

  useReveal(1);

  useEffect(() => {
    setResult(calculatePrice({ basePrice, demandTier, startDate, endDate, couponCode }));
    const t = setTimeout(() => {
      simulateQuote({ basePrice, demandTier, startDate, endDate, couponCode })
        .then((serverRes) => setResult(serverRes))
        .catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [basePrice, demandTier, startDate, endDate, couponCode]);

  return (
    <>
      <section className="page-hero container">
        <span className="eyebrow reveal">Under the hood</span>
        <h1 className="reveal">The pricing engine, explained</h1>
        <p className="reveal">
          Six factors, applied in a fixed order, every single time. Nothing here is ever a flat number pulled from nowhere.
        </p>
      </section>

      <section className="section container">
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

        <div className="engine-cards reveal-stagger">
          <div className="engine-card">
            <div className="num">01</div>
            <h3>Base &amp; demand</h3>
            <p className="muted">
              Base price × the number of days you book, then adjusted by how in-demand the item currently is: low demand can drop the price below base, peak demand adds up to 45%.
            </p>
          </div>
          <div className="engine-card">
            <div className="num">02</div>
            <h3>Timing</h3>
            <p className="muted">
              Book 14+ days ahead and receive a 10% early-bird discount. Book within 48 hours and a 15% last-minute charge applies instead. Weekend days add a per-day premium.
            </p>
          </div>
          <div className="engine-card">
            <div className="num">03</div>
            <h3>Discounts</h3>
            <p className="muted">
              Stays of 7+ days save 5%, and 14+ days save 12%, calculated on the adjusted subtotal. A valid coupon code is applied last, on top of everything else.
            </p>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head center reveal" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="eyebrow">Try it yourself</span>
          <h2>Interactive pricing simulator</h2>
          <p>Move the sliders to see exactly how each factor changes the final total.</p>
        </div>

        <div className="simulator reveal-scale" id="pricing-simulator">
          <div className="simulator-grid">
            <div>
              <div className="slider-field">
                <div className="top">
                  <span>Base price per day</span>
                  <span id="sim-base-val">{formatMoney(basePrice)}</span>
                </div>
                <input
                  type="range"
                  id="sim-base"
                  min="10"
                  max="400"
                  step="5"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                />
              </div>

              <div className="slider-field">
                <div className="top">
                  <span>Rental duration</span>
                  <span id="sim-days-val">
                    {days} day{days > 1 ? 's' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  id="sim-days"
                  min="1"
                  max="21"
                  step="1"
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                />
              </div>

              <div className="slider-field">
                <div className="top">
                  <span>Booking lead time</span>
                  <span id="sim-lead-val">
                    {leadDays === 0 ? 'Booking today' : `${leadDays} days ahead`}
                  </span>
                </div>
                <input
                  type="range"
                  id="sim-lead"
                  min="0"
                  max="30"
                  step="1"
                  value={leadDays}
                  onChange={(e) => setLeadDays(Number(e.target.value))}
                />
              </div>

              <div className="slider-field">
                <div className="top">
                  <span>Demand tier</span>
                  <span id="sim-demand-val">{getDemandInfo(demandTier).label}</span>
                </div>
                <input
                  type="range"
                  id="sim-demand"
                  min="0"
                  max="3"
                  step="1"
                  value={demandIdx}
                  onChange={(e) => setDemandIdx(Number(e.target.value))}
                />
              </div>

              <div className="field">
                <label htmlFor="sim-coupon">Coupon code (optional)</label>
                <input
                  type="text"
                  id="sim-coupon"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Try WELCOME10, SAVE20, or FIRSTRENT"
                />
              </div>
            </div>

            <div>
              <div className="hero-price-card" style={{ position: 'static', width: '100%' }}>
                <div className="label">Estimated total</div>
                <div className="amount price-tick" id="sim-result-amount">
                  {formatMoney(result.finalTotal)}
                </div>
              </div>
              <div className="mt-lg" id="sim-result-breakdown">
                <PriceBreakdown
                  steps={result.steps}
                  finalTotal={result.finalTotal}
                  showBars
                  totalLabel="Final total"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
