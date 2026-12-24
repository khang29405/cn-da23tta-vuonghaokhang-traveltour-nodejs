import axiosClient from './axiosClient.js';

// loai: dat_coc hoặc tra_du; số tiền do backend tính, trả về url_thanh_toan để chuyển khách sang VNPay
export const createVnpayPayment = async (bookingId, loai) => {
  const { data } = await axiosClient.post(`/bookings/${bookingId}/vnpay`, { loai });
  return data.data;
};

// Gửi nguyên chuỗi query VNPay trả về, không qua params của axios: chữ ký tính trên đúng các giá trị này,
// mã hóa lại có thể làm lệch chữ ký. Trả cả message vì thông báo thất bại có lý do do backend dịch từ mã VNPay
export const verifyVnpayReturn = async (search) => {
  const { data } = await axiosClient.get(`/payments/vnpay-return${search}`);
  return { message: data.message, result: data.data };
};
