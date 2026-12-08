import api from './api';
import { normalizeListing } from '../utils/format';

export async function getListings(params = {}) {
  const cleanParams = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') cleanParams[k] = v;
  });
  const { data } = await api.get('/listings', { params: cleanParams });
  return {
    ...data,
    listings: (data.listings || []).map(normalizeListing),
  };
}

export async function getListing(id) {
  const { data } = await api.get(`/listings/${encodeURIComponent(id)}`);
  return normalizeListing(data);
}

export async function createListing(payload) {
  const { data } = await api.post('/listings', payload);
  return normalizeListing(data);
}

export async function updateListing(id, payload) {
  const { data } = await api.put(`/listings/${encodeURIComponent(id)}`, payload);
  return normalizeListing(data);
}

export async function deleteListing(id) {
  const { data } = await api.delete(`/listings/${encodeURIComponent(id)}`);
  return data;
}
