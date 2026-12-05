import axiosClient from './axiosClient.js';

const getData = async (request) => {
  const { data } = await request;
  return data.data;
};

export const getStatisticsOverview = () => getData(axiosClient.get('/admin/statistics/overview'));

export const getRevenueByMonth = (year) =>
  getData(axiosClient.get('/admin/statistics/revenue-by-month', { params: { year } }));

// from, to rỗng thì không gửi: API tính toàn bộ thời gian
export const getRevenueByTour = ({ from, to }) =>
  getData(
    axiosClient.get('/admin/statistics/revenue-by-tour', { params: { from: from || undefined, to: to || undefined } }),
  );
