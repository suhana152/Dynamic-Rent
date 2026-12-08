import api from './api';

export async function registerUser({ name, email, phone, password }) {
  const { data } = await api.post('/auth/register', { name, email, phone, password });
  return data;
}

export async function loginUser({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data;
}
