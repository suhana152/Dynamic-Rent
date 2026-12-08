import { Link } from 'react-router-dom';
import { useReveal } from '../hooks/useAnimations';

export default function AboutPage() {
  useReveal(1);

  return (
    <>
      <section className="page-hero container">
        <span className="eyebrow reveal">Our story</span>
        <h1 className="reveal">Rental pricing shouldn't feel like a guess</h1>
        <p className="reveal">
          DynamicRent started with a simple complaint: rental prices change constantly, and nobody ever explains why. We built a platform where the "why" is the whole point.
        </p>
      </section>

      <section className="section container-narrow">
        <div className="reveal">
          <h2 className="underline-draw">Dynamic pricing, done honestly</h2>
          <p
            style={{
              marginTop: 'var(--sp-md)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--fs-lg)',
              lineHeight: 'var(--lh-loose)',
            }}
          >
            Most rental platforms adjust prices behind the scenes and show you only the final number. We flipped that: every listing on DynamicRent carries a base price, a demand tier, and a set of timing rules that are all visible before you commit to a date. When the price moves, you can see exactly which factor moved it.
          </p>
        </div>

        <div className="reveal mt-lg">
          <h2 className="underline-draw">Built on transparency</h2>
          <p
            style={{
              marginTop: 'var(--sp-md)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--fs-lg)',
              lineHeight: 'var(--lh-loose)',
            }}
          >
            The pricing engine page on this site isn't marketing — it's the actual logic running behind every listing. Early-bird discounts, weekend premiums, and duration discounts are calculated the same way whether you're renting a bicycle in Amsterdam or a villa in Santorini.
          </p>
        </div>
      </section>

      <section className="section container">
        <div className="section-head center reveal" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <span className="eyebrow">What we optimize for</span>
          <h2>Three commitments</h2>
        </div>

        <div className="about-values reveal-stagger">
          <div className="value-card">
            <div className="icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 2 2 7l10 5 10-5-10-5ZM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <h4>Transparency</h4>
            <p className="muted">
              Every price factor is disclosed before you book — never buried in a footnote at checkout.
            </p>
          </div>

          <div className="value-card">
            <div className="icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 21C7 17 3 13.5 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4.5-4 8-9 12Z" />
              </svg>
            </div>
            <h4>Customer trust</h4>
            <p className="muted">
              Consistent rules, applied the same way every time, build the kind of trust a discount code never could.
            </p>
          </div>

          <div className="value-card">
            <div className="icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M13 2 3 14h7l-1 8 11-14h-8l1-6Z" />
              </svg>
            </div>
            <h4>Fair, live pricing</h4>
            <p className="muted">
              Prices respond to real demand and timing rather than static seasonal guesses — in both directions.
            </p>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="cta-band reveal-scale">
          <h2>See it in action</h2>
          <p>Every rule on this page is running live on every listing, right now.</p>
          <Link to="/browse" className="btn btn-primary ripple-host">
            Browse rentals
          </Link>
        </div>
      </section>
    </>
  );
}
