import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const getProfile = () => getData(axiosClient.get('/profile'));
// payload: ho_ten, so_dien_thoai, dia_chi (chuỗi rỗng là xóa); email và vai trò không đổi được
export const updateProfile = (payload) => getData(axiosClient.put('/profile', payload));
export const changePassword = (payload) => getData(axiosClient.put('/profile/password', payload));
