import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const getTourReviews = (tourId, params = {}) => getData(axiosClient.get(`/tours/${tourId}/reviews`, { params }));
export const createReview = (bookingId, payload) => getData(axiosClient.post(`/bookings/${bookingId}/review`, payload));
export const updateReview = (id, payload) => getData(axiosClient.put(`/reviews/${id}`, payload));
export const deleteReview = (id) => getData(axiosClient.delete(`/reviews/${id}`));
