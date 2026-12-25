import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const getNotifications = (params = {}) => getData(axiosClient.get('/notifications', { params }));
export const readNotification = (id) => getData(axiosClient.put(`/notifications/${id}/read`));
export const readAllNotifications = () => getData(axiosClient.put('/notifications/read-all'));
