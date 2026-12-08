import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CURRENCY_RATES, formatCurrency as formatUSD } from '../utils/format';
import { useAuth } from './AuthContext';

const PreferencesContext = createContext(null);

const KEYS = {
  THEME: 'dr_theme',
  PREFS: 'dr_preferences',
  FAVORITES: 'dr_favorites',
  RECENTLY_VIEWED: 'dr_recently_viewed',
  PRICE_WATCHES: 'dr_price_watches',
  RECENT_SEARCHES: 'dr_recent_searches',
  DRAFT_BOOKING: 'dr_draft_booking',
};

function readJSON(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function PreferencesProvider({ children }) {
  const { user } = useAuth();
  const namespace = user?.id || 'guest';

  const [theme, setTheme] = useState(() => {
    const saved = readJSON(window.localStorage, KEYS.THEME, 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [prefs, setPrefs] = useState(() =>
    readJSON(window.localStorage, KEYS.PREFS, { currency: 'USD', newsletter: false })
  );

  const [favorites, setFavorites] = useState(() =>
    readJSON(window.localStorage, `${KEYS.FAVORITES}::${namespace}`, [])
  );
  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    readJSON(window.localStorage, `${KEYS.RECENTLY_VIEWED}::${namespace}`, [])
  );
  const [priceWatches, setPriceWatches] = useState(() =>
    readJSON(window.localStorage, `${KEYS.PRICE_WATCHES}::${namespace}`, [])
  );
  const [recentSearches, setRecentSearches] = useState(() =>
    readJSON(window.localStorage, KEYS.RECENT_SEARCHES, [])
  );

  // Reload per-user lists whenever the signed-in user changes
  useEffect(() => {
    setFavorites(readJSON(window.localStorage, `${KEYS.FAVORITES}::${namespace}`, []));
    setRecentlyViewed(readJSON(window.localStorage, `${KEYS.RECENTLY_VIEWED}::${namespace}`, []));
    setPriceWatches(readJSON(window.localStorage, `${KEYS.PRICE_WATCHES}::${namespace}`, []));
  }, [namespace]);

  // Apply data-theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writeJSON(window.localStorage, KEYS.THEME, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const currency = CURRENCY_RATES[prefs.currency] ? prefs.currency : 'USD';

  const setCurrency = useCallback((code) => {
    if (!CURRENCY_RATES[code]) return;
    setPrefs((prev) => {
      const next = { ...prev, currency: code };
      writeJSON(window.localStorage, KEYS.PREFS, next);
      return next;
    });
  }, []);

  const setNewsletterSubscribed = useCallback((flag = true) => {
    setPrefs((prev) => {
      const next = { ...prev, newsletter: flag };
      writeJSON(window.localStorage, KEYS.PREFS, next);
      return next;
    });
  }, []);

  const formatMoney = useCallback(
    (amountUSD) => formatUSD(amountUSD, currency),
    [currency]
  );

  const isFavorite = useCallback((id) => favorites.includes(id), [favorites]);

  const toggleFavorite = useCallback(
    (id) => {
      let added = false;
      setFavorites((prev) => {
        const exists = prev.includes(id);
        added = !exists;
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        writeJSON(window.localStorage, `${KEYS.FAVORITES}::${namespace}`, next);
        return next;
      });
      return added;
    },
    [namespace]
  );

  const addRecentlyViewed = useCallback(
    (id) => {
      if (!id) return;
      setRecentlyViewed((prev) => {
        const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
        writeJSON(window.localStorage, `${KEYS.RECENTLY_VIEWED}::${namespace}`, next);
        return next;
      });
    },
    [namespace]
  );

  const addPriceWatch = useCallback(
    (watch) => {
      setPriceWatches((prev) => {
        const next = [...prev.filter((w) => w.listingId !== watch.listingId), watch];
        writeJSON(window.localStorage, `${KEYS.PRICE_WATCHES}::${namespace}`, next);
        return next;
      });
    },
    [namespace]
  );

  const removePriceWatch = useCallback(
    (listingId) => {
      setPriceWatches((prev) => {
        const next = prev.filter((w) => w.listingId !== listingId);
        writeJSON(window.localStorage, `${KEYS.PRICE_WATCHES}::${namespace}`, next);
        return next;
      });
    },
    [namespace]
  );

  const getPriceWatch = useCallback(
    (listingId) => priceWatches.find((w) => w.listingId === listingId) || null,
    [priceWatches]
  );

  const addRecentSearch = useCallback((term) => {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      writeJSON(window.localStorage, KEYS.RECENT_SEARCHES, next);
      return next;
    });
  }, []);

  const getDraftBooking = useCallback(
    () => readJSON(window.sessionStorage, KEYS.DRAFT_BOOKING, null),
    []
  );
  const setDraftBooking = useCallback(
    (draft) => writeJSON(window.sessionStorage, KEYS.DRAFT_BOOKING, draft),
    []
  );
  const clearDraftBooking = useCallback(
    () => window.sessionStorage.removeItem(KEYS.DRAFT_BOOKING),
    []
  );

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        toggleTheme,
        currency,
        setCurrency,
        formatMoney,
        newsletter: !!prefs.newsletter,
        setNewsletterSubscribed,
        favorites,
        isFavorite,
        toggleFavorite,
        recentlyViewed,
        addRecentlyViewed,
        priceWatches,
        addPriceWatch,
        removePriceWatch,
        getPriceWatch,
        recentSearches,
        addRecentSearch,
        getDraftBooking,
        setDraftBooking,
        clearDraftBooking,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
