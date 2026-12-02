import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

// params: page, keyword, status, paymentStatus, departureFrom/To, bookedFrom/To, sort; giá trị rỗng thì không gửi
export const getManageBookings = (params = {}) => {
  const query = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return getData(axiosClient.get('/manage/bookings', { params: query }));
};
export const getManageBooking = (id) => getData(axiosClient.get(`/manage/bookings/${id}`));
export const confirmBooking = (id) => getData(axiosClient.put(`/manage/bookings/${id}/confirm`));
export const completeBooking = (id) => getData(axiosClient.put(`/manage/bookings/${id}/complete`));
export const cancelBooking = (id) => getData(axiosClient.put(`/manage/bookings/${id}/cancel`));
export const addBookingPayment = (id, payload) => getData(axiosClient.post(`/manage/bookings/${id}/payments`, payload));
