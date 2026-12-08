import api from './api';

export async function updateProfile({ name, phone }) {
  const { data } = await api.put('/users/me', { name, phone });
  return data;
}

export async function uploadAvatar(file) {
  const formData = new FormData();
  formData.append('avatar', file);
  const { data } = await api.post('/users/avatar', formData);
  return data;
}
