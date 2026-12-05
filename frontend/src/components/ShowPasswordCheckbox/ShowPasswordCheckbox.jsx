import './ShowPasswordCheckbox.css';

// controls: id các ô mật khẩu mà ô tick này bật/tắt hiển thị, để trình đọc màn hình biết nó điều khiển ô nào
const ShowPasswordCheckbox = ({ checked, onChange, controls }) => (
  <label className="show-password">
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      aria-controls={controls}
    />
    Hiện mật khẩu
  </label>
);

export default ShowPasswordCheckbox;
