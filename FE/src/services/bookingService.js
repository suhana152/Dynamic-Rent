import api from './api';

export async function createBooking(payload) {
  const { data } = await api.post('/bookings', payload);
  return data;
}

export async function getMyBookings() {
  const { data } = await api.get('/bookings/my');
  return data;
}

export async function cancelBooking(id) {
  const { data } = await api.patch(`/bookings/${encodeURIComponent(id)}/cancel`);
  return data;
}

export async function getAllBookings() {
  const { data } = await api.get('/bookings');
  return data;
}

export async function getListingAvailability(listingId) {
  const { data } = await api.get(`/bookings/availability/${encodeURIComponent(listingId)}`);
  return data;
}
