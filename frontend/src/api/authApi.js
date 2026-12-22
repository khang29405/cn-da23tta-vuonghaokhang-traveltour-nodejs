import axiosClient from './axiosClient.js';

export const register = async (payload) => {
  const { data } = await axiosClient.post('/auth/register', payload);
  return data.data;
};

export const login = async (payload) => {
  const { data } = await axiosClient.post('/auth/login', payload);
  return data.data;
};

export const getMe = async () => {
  const { data } = await axiosClient.get('/auth/me');
  return data.data;
};

export const forgotPassword = async (email) => {
  const { data } = await axiosClient.post('/auth/forgot-password', { email });
  return data.data;
};

export const resetPassword = async (payload) => {
  await axiosClient.post('/auth/reset-password', payload);
};
