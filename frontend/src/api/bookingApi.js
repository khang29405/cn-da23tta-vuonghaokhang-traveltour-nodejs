import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const createBooking = (payload) => getData(axiosClient.post('/bookings', payload));
export const getMyBookings = (params = {}) => getData(axiosClient.get('/bookings/me', { params }));
// Chuyến sắp đi gần nhất của khách (null nếu không có), dùng ở trang hồ sơ
export const getMyNextBooking = () => getData(axiosClient.get('/bookings/me/next'));
export const getMyBooking = (id) => getData(axiosClient.get(`/bookings/${id}`));
export const cancelMyBooking = (id) => getData(axiosClient.put(`/bookings/${id}/cancel`));

// Chuyến hoàn tất chưa đánh giá: lấy đơn hoàn tất rồi lọc ở giao diện (một khách thường ít đơn, 50 là đủ)
export const getBookingsToReview = async () => {
  const { items } = await getMyBookings({ status: 'hoan_tat', limit: 50 });
  return items.filter((booking) => !booking.ma_danh_gia);
};
