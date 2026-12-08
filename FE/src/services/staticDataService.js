const cache = new Map();

async function fetchJSON(path) {
  if (cache.has(path)) return cache.get(path);
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  const data = await res.json();
  cache.set(path, data);
  return data;
}

export const getCategories = () => fetchJSON('/data/categories.json');
export const getFeatured = () => fetchJSON('/data/featured.json');
export const getFaq = () => fetchJSON('/data/faq.json');
export const getTestimonials = () => fetchJSON('/data/testimonials.json');
