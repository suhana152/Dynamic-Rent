import { useEffect } from 'react';

export function useReveal(depKey) {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = Array.from(
      document.querySelectorAll(
        '.reveal, .reveal-scale, .reveal-left, .reveal-right, .reveal-stagger, .underline-draw'
      )
    );

    if (!targets.length) return undefined;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-visible'));
      return undefined;
    }

    const vh = window.innerHeight || 800;
    const toObserve = [];
    targets.forEach((t) => {
      const rect = t.getBoundingClientRect();
      if (rect.top < vh * 0.95) {
        t.classList.add('is-visible');
      } else {
        toObserve.push(t);
      }
    });

    if (!toObserve.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );
    toObserve.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, [depKey]);
}

export function useCounters(depKey) {
  useEffect(() => {
    const counters = Array.from(document.querySelectorAll('[data-counter]'));
    if (!counters.length) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const animateCounter = (el) => {
      if (el.dataset.counted === 'true') return;
      el.dataset.counted = 'true';
      const target = parseFloat(el.dataset.target || '0');
      const suffix = el.dataset.suffix || '';
      const isDecimal = target % 1 !== 0;

      if (prefersReducedMotion) {
        el.textContent = (isDecimal ? target.toFixed(1) : target.toLocaleString()) + suffix;
        return;
      }

      const duration = 1200;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(Math.max((now - start) / duration, 0), 1);
        const eased = 1 - (1 - progress) ** 3;
        const current = target * eased;
        el.textContent =
          (isDecimal ? current.toFixed(1) : Math.round(current).toLocaleString()) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, [depKey]);
}
