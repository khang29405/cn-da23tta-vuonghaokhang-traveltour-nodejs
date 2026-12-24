// Viết tách nhóm cho dễ đọc; link gọi điện và link Zalo tự bỏ khoảng trắng
const hotline = '0974 714 067';
const hotlineDigits = hotline.replace(/\s/g, '');
// Zalo nhắn qua số hotline (https://zalo.me/<số điện thoại>), đổi hotline là link Zalo đổi theo
const zalo = `https://zalo.me/${hotlineDigits}`;

// Đây là THÔNG TIN MẪU (không phải của tổ chức có thật), sửa tại đây là toàn bộ website cập nhật theo
const siteInfo = {
  name: 'TravelTour',
  companyName: 'Công ty Du lịch TravelTour',
  slogan: 'Chọn ngày đi, giữ chỗ trước, chuyện còn lại để chúng tôi lo.',
  address: 'Đường Hoàng Hoa Thám, Phường Trà Vinh, Tỉnh Vĩnh Long',
  hotline,
  hotlineHref: `tel:${hotlineDigits}`,
  zalo,
  email: 'khangtv29405@gmail.com',
  workingHours: '8:00 – 20:00, Thứ 2 – Thứ 7',
  // type quyết định icon ở Footer: cash (tiền mặt), bank (chuyển khoản), online (VNPay)
  paymentMethods: [
    { type: 'cash', label: 'Tiền mặt tại văn phòng' },
    { type: 'bank', label: 'Chuyển khoản ngân hàng' },
    { type: 'online', label: 'Thẻ ATM, thẻ quốc tế qua VNPay' },
  ],
  // Tài khoản thật nên quét QR là ra đúng người nhận. bankBin là mã ngân hàng theo NAPAS (MB Bank = 970422),
  // đổi ngân hàng thì phải đổi cả mã này, không thì QR trỏ sai ngân hàng
  bankAccount: {
    bankName: 'MB Bank (Ngân hàng TMCP Quân đội)',
    bankShortName: 'MB Bank',
    bankBin: '970422',
    accountNumber: '6000974714067',
    accountName: 'VUONG HAO KHANG',
  },
  // Đang trỏ tới trang chủ mạng xã hội; có trang riêng thì thay link
  socials: {
    facebook: 'https://facebook.com/',
    zalo,
    tiktok: 'https://tiktok.com/',
  },
};

export default siteInfo;
