import './UserAvatar.css';

// Màu đậm vừa để chữ trắng đủ tương phản (≥ 4.5:1); tránh đỏ vì đỏ đang dùng cho lỗi/cảnh báo
const AVATAR_COLORS = ['#0b63ce', '#12854a', '#c2410c', '#7c3aed', '#be185d', '#0f766e', '#b45309', '#4338ca', '#0e7490'];

// Tên người Việt gọi theo chữ cuối ("Vương Hào Khang" → "K") nên lấy chữ cái đầu của từ cuối
const getInitial = (name = '') => name.trim().split(/\s+/).pop()?.charAt(0).toLocaleUpperCase('vi') || '?';

// Chọn màu theo mã người dùng chứ không theo tên, để đổi họ tên ở hồ sơ thì màu vẫn giữ nguyên
const getColor = (seed) => {
  const text = String(seed ?? '');
  const hash = [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const UserAvatar = ({ user, size = 'sm', className = '' }) => (
  <span
    className={`user-avatar user-avatar--${size}${className ? ` ${className}` : ''}`}
    style={{ backgroundColor: getColor(user.ma_nguoi_dung ?? user.email) }}
    aria-hidden="true"
  >
    {getInitial(user.ho_ten)}
  </span>
);

export default UserAvatar;
