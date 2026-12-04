import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const getFavorites = (params = {}) => getData(axiosClient.get('/favorites', { params }));
export const addFavorite = (tourId) => getData(axiosClient.post(`/favorites/${tourId}`));
export const removeFavorite = (tourId) => getData(axiosClient.delete(`/favorites/${tourId}`));
