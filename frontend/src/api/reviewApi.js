import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const getTourReviews = (tourId, params = {}) => getData(axiosClient.get(`/tours/${tourId}/reviews`, { params }));
export const createReview = (bookingId, payload) => getData(axiosClient.post(`/bookings/${bookingId}/review`, payload));
export const updateReview = (id, payload) => getData(axiosClient.put(`/reviews/${id}`, payload));
export const deleteReview = (id) => getData(axiosClient.delete(`/reviews/${id}`));

// Quản trị: params tourId, rating, visibility (visible/hidden), page, limit; giá trị rỗng thì không gửi
export const getAdminReviews = (params = {}) => {
  const query = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return getData(axiosClient.get('/admin/reviews', { params: query }));
};
export const setReviewVisibility = (id, visible) =>
  getData(axiosClient.put(`/admin/reviews/${id}/visibility`, { trang_thai_hien_thi: visible }));
