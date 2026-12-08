import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const createContactRequest = (payload) => getData(axiosClient.post('/contact-requests', payload));

// params: page, keyword, status; giá trị rỗng thì không gửi
export const getContactRequests = (params = {}) => {
  const query = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return getData(axiosClient.get('/manage/contact-requests', { params: query }));
};
export const updateContactRequest = (id, payload) => getData(axiosClient.put(`/manage/contact-requests/${id}`, payload));
