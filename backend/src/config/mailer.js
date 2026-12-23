import nodemailer from 'nodemailer';

let transporter = null;

export const isMailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

// Địa chỉ trang web dùng để tạo link trong email
export const getSiteUrl = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

// Tạo ở lần dùng đầu tiên chứ không lúc nạp file: thiếu cấu hình SMTP thì server vẫn chạy, chỉ việc gửi mail báo lỗi
const getTransporter = () => {
  if (transporter) return transporter;
  if (!isMailConfigured()) throw new Error('Chưa cấu hình SMTP_HOST, SMTP_USER, SMTP_PASS trong backend/.env');
  const port = Number(process.env.SMTP_PORT) || 587;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // Cổng 465 mã hóa ngay từ đầu; cổng 587 bắt đầu thường rồi nâng lên TLS (STARTTLS)
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
};

// Gọi lúc khởi động để biết ngay cấu hình SMTP sai (ví dụ sai mật khẩu ứng dụng), không phải đợi tới lúc có người bấm gửi.
// .env chỉ được đọc lúc khởi động: sửa .env xong phải khởi động lại backend
export const checkMailConnection = async () => {
  if (!isMailConfigured()) {
    console.warn('[Email] Chưa cấu hình SMTP trong backend/.env: các chức năng gửi email (quên mật khẩu) sẽ báo lỗi');
    return;
  }
  try {
    await getTransporter().verify();
    console.log(`[Email] Kết nối SMTP thành công (${process.env.SMTP_USER})`);
  } catch (err) {
    console.error(`[Email] Không kết nối được SMTP: ${err.message}`);
  }
};

// Hàm gửi mail dùng chung: quên mật khẩu (Bước 41), báo yêu cầu tư vấn (Bước 43), nhắc hạn thanh toán (Bước 46).
// Thành công hay thất bại đều ghi log; lỗi vẫn ném ra để nơi gọi quyết định báo cho người dùng hay bỏ qua
export const sendMail = async ({ to, subject, text, html }) => {
  try {
    const info = await getTransporter().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    console.log(`[Email] Đã gửi "${subject}" tới ${to}`);
    return info;
  } catch (err) {
    console.error(`[Email] Gửi "${subject}" tới ${to} thất bại: ${err.message}`);
    throw err;
  }
};
