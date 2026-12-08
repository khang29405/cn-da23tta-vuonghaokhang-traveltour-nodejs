import { useEffect, useState } from 'react';
import { getTourDestinations } from '../../api/publicTourApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';

// Menu máy tính và menu điện thoại cùng dùng một lần gọi; lỗi thì bỏ để lần mở sau gọi lại
let request = null;
const loadTourDestinations = () => {
  request ??= getTourDestinations().catch((error) => {
    request = null;
    throw error;
  });
  return request;
};

// Chỉ tải khi khách mở menu Điểm đến lần đầu, không tải sẵn ở mọi trang
export const useTourDestinations = (enabled) => {
  const [state, setState] = useState({ items: null, error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || state.items) return undefined;
    let active = true;
    loadTourDestinations()
      .then((items) => active && setState({ items, error: '' }))
      .catch((error) => active && setState({ items: null, error: getErrorMessage(error) }));
    return () => {
      active = false;
    };
  }, [enabled, state.items, attempt]);

  const retry = () => {
    setState({ items: null, error: '' });
    setAttempt((count) => count + 1);
  };

  return { ...state, retry };
};
