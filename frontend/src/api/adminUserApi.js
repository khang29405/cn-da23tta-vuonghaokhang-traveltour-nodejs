import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

// params: keyword, status (hoat_dong/bi_khoa), page, limit; giá trị rỗng thì không gửi
const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));

export const getCustomers = (params = {}) => getData(axiosClient.get('/admin/customers', { params: cleanParams(params) }));
export const getStaff = (params = {}) => getData(axiosClient.get('/admin/staff', { params: cleanParams(params) }));
export const createStaff = (payload) => getData(axiosClient.post('/admin/staff', payload));
export const lockUser = (id) => getData(axiosClient.put(`/admin/users/${id}/lock`));
export const unlockUser = (id) => getData(axiosClient.put(`/admin/users/${id}/unlock`));
