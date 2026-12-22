// Link trong email mở ra tab mới, còn tab "Quên mật khẩu" vẫn mở. BroadcastChannel báo cho tab đó biết
// mật khẩu đã đặt lại xong để tự chuyển sang đăng nhập (chỉ các tab cùng trình duyệt nhận được)
const CHANNEL_NAME = 'traveltour:password-reset';

export const notifyPasswordReset = () => {
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.postMessage('done');
  channel.close();
};

export const onPasswordReset = (handler) => {
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = () => handler();
  return () => channel.close();
};
