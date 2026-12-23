// Nội dung email gửi cho người dùng; mỗi hàm trả về { subject, text, html } để truyền thẳng vào sendMail.
// Có cả bản chữ thường (text) cho hộp thư không hiển thị HTML. Bố cục dùng bảng và style viết thẳng vào thẻ
// vì nhiều hộp thư (Outlook, Gmail) bỏ qua thẻ <style> và không hiểu flex/grid.

// Giống frontend/src/config/siteInfo.js; đổi thông tin công ty bên đó thì đổi cả ở đây
const COMPANY = {
  brand: 'TravelTour',
  name: 'Công ty Du lịch TravelTour',
  hotline: '0974 714 067',
  address: 'Đường Hoàng Hoa Thám, Phường Trà Vinh, Tỉnh Vĩnh Long',
};

const COLORS = { primary: '#0b63ce', text: '#1b2a3a', muted: '#5b6b7c', border: '#dbe1e8', background: '#f3f5f8' };

// Họ tên do người dùng nhập nên phải thoát ký tự HTML trước khi chèn vào email
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const pad = (number) => String(number).padStart(2, '0');

// Giờ Việt Nam dù máy chủ đặt múi giờ nào, ví dụ "21:30 ngày 22/12/2026"
const formatDateTime = (date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  return `${pad(parts.hour % 24)}:${parts.minute} ngày ${parts.day}/${parts.month}/${parts.year}`;
};

const button = (href, label) => `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px">
    <tr><td style="border-radius:6px;background:${COLORS.primary}">
      <a href="${href}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:6px">${label}</a>
    </td></tr>
  </table>`;

// Khung chung: tên thương hiệu, nội dung, chân thư thông tin công ty. preheader là dòng xem trước trong danh sách thư
const layout = ({ preheader, title, content, siteUrl }) => `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:${COLORS.background}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLORS.background}">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:${COLORS.text}">
        <tr><td style="padding:0 4px 12px">
          <a href="${siteUrl}" style="font-size:22px;font-weight:bold;color:${COLORS.primary};text-decoration:none">${COMPANY.brand}</a>
        </td></tr>
        <tr><td style="background:#ffffff;border:1px solid ${COLORS.border};border-radius:8px;padding:28px 28px 8px">
          <h1 style="margin:0 0 16px;font-size:20px;line-height:1.4;color:${COLORS.text}">${title}</h1>
          ${content}
        </td></tr>
        <tr><td style="padding:16px 4px;font-size:12px;line-height:1.6;color:${COLORS.muted}">
          <strong style="color:${COLORS.text}">${COMPANY.name}</strong><br>
          Hotline: ${COMPANY.hotline} · ${COMPANY.address}<br>
          Email này được gửi tự động, vui lòng không trả lời.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

const infoRow = (label, value) => `
            <tr>
              <td style="width:120px;padding:8px 0;border-bottom:1px solid ${COLORS.border};font-size:14px;color:${COLORS.muted};vertical-align:top">${label}</td>
              <td style="padding:8px 0;border-bottom:1px solid ${COLORS.border};font-size:14px">${value}</td>
            </tr>`;

// Thư nội bộ báo nhân viên; mọi trường do khách nhập nên đều phải thoát ký tự HTML
export const newContactRequestMail = ({ request, tourLink, manageLink, siteUrl }) => {
  const { ma_yeu_cau: id, ho_ten: hoTen, so_dien_thoai: phone, email, noi_dung: noiDung, ten_tour: tenTour } = request;
  const sentAt = formatDateTime(new Date());
  const customerType = request.ma_khach_hang ? 'khách có tài khoản' : 'khách chưa đăng nhập';
  const title = `Yêu cầu tư vấn mới #${id}`;

  return {
    subject: `[${COMPANY.brand}] Yêu cầu tư vấn mới: ${hoTen} - ${phone}`,
    text: [
      `${title} (gửi lúc ${sentAt})`,
      '',
      `Khách hàng: ${hoTen} (${customerType})`,
      `Số điện thoại: ${phone}`,
      `Email: ${email || 'không để lại'}`,
      `Tour quan tâm: ${tenTour ? `${tenTour} - ${tourLink}` : 'không chọn tour'}`,
      '',
      'Nội dung:',
      noiDung,
      '',
      `Mở trang xử lý: ${manageLink}`,
    ].join('\n'),
    html: layout({
      preheader: `${escapeHtml(hoTen)} - ${escapeHtml(phone)}: ${escapeHtml(noiDung.slice(0, 90))}`,
      title,
      siteUrl,
      content: `
          <p style="margin:0 0 12px;font-size:14px;color:${COLORS.muted}">Gửi lúc ${sentAt} từ trang Liên hệ. Gọi lại cho khách rồi cập nhật trạng thái trên trang xử lý.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px">
            ${infoRow('Khách hàng', `<strong>${escapeHtml(hoTen)}</strong> <span style="color:${COLORS.muted}">(${customerType})</span>`)}
            ${infoRow('Số điện thoại', `<a href="tel:${escapeHtml(phone)}" style="color:${COLORS.primary};font-weight:bold">${escapeHtml(phone)}</a>`)}
            ${infoRow('Email', email ? `<a href="mailto:${escapeHtml(email)}" style="color:${COLORS.primary}">${escapeHtml(email)}</a>` : `<span style="color:${COLORS.muted}">Không để lại</span>`)}
            ${infoRow('Tour quan tâm', tenTour ? `<a href="${tourLink}" style="color:${COLORS.primary}">${escapeHtml(tenTour)}</a>` : `<span style="color:${COLORS.muted}">Không chọn tour</span>`)}
          </table>
          <p style="margin:0 0 6px;font-size:14px;font-weight:bold">Nội dung khách cần tư vấn</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px">
            <tr><td style="background:${COLORS.background};border-left:3px solid ${COLORS.primary};padding:10px 14px;font-size:14px">
              ${escapeHtml(noiDung).replace(/\r?\n/g, '<br>')}
            </td></tr>
          </table>
          ${button(manageLink, 'Mở trang xử lý')}`,
    }),
  };
};

export const passwordResetMail = ({ hoTen, email, link, minutes, siteUrl }) => {
  const now = new Date();
  const requestedAt = formatDateTime(now);
  const expiresAt = formatDateTime(new Date(now.getTime() + minutes * 60_000));
  const title = 'Đặt lại mật khẩu';

  return {
    subject: `[${COMPANY.brand}] Đặt lại mật khẩu tài khoản`,
    text: [
      `Xin chào ${hoTen},`,
      '',
      `${COMPANY.brand} nhận được yêu cầu đặt lại mật khẩu cho tài khoản ${email} lúc ${requestedAt}.`,
      '',
      'Mở link sau để đặt mật khẩu mới:',
      link,
      '',
      `Link chỉ dùng được một lần và hết hạn sau ${minutes} phút (lúc ${expiresAt}).`,
      'Không phải bạn yêu cầu? Hãy bỏ qua email này, mật khẩu hiện tại vẫn giữ nguyên. Không chia sẻ link này cho người khác.',
      '',
      '--',
      COMPANY.name,
      `Hotline: ${COMPANY.hotline} · ${COMPANY.address}`,
      'Email này được gửi tự động, vui lòng không trả lời.',
    ].join('\n'),
    html: layout({
      preheader: `Link đặt mật khẩu mới cho tài khoản ${escapeHtml(email)}, dùng được trong ${minutes} phút.`,
      title,
      siteUrl,
      content: `
          <p style="margin:0 0 12px">Xin chào <strong>${escapeHtml(hoTen)}</strong>,</p>
          <p style="margin:0 0 12px">${COMPANY.brand} nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>${escapeHtml(email)}</strong> lúc ${requestedAt}. Bấm nút dưới đây để đặt mật khẩu mới:</p>
          ${button(link, 'Đặt mật khẩu mới')}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px">
            <tr><td style="background:${COLORS.background};border-left:3px solid ${COLORS.primary};padding:10px 14px;font-size:14px">
              Link chỉ dùng được <strong>một lần</strong> và hết hạn sau <strong>${minutes} phút</strong> (lúc ${expiresAt}).
            </td></tr>
          </table>
          <p style="margin:0 0 8px;font-size:13px;color:${COLORS.muted}">Nút không bấm được? Chép link sau vào trình duyệt:</p>
          <p style="margin:0 0 16px;font-size:13px;word-break:break-all"><a href="${link}" style="color:${COLORS.primary}">${link}</a></p>
          <p style="margin:0 0 20px;padding-top:16px;border-top:1px solid ${COLORS.border};font-size:13px;color:${COLORS.muted}">
            Không phải bạn yêu cầu? Hãy bỏ qua email này, mật khẩu hiện tại vẫn giữ nguyên. Không chia sẻ link này cho người khác.
          </p>`,
    }),
  };
};
