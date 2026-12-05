import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { getRevenueByMonth } from '../../../api/statisticsApi.js';
import { getErrorMessage } from '../../../api/axiosClient.js';
import { formatPrice } from '../../../utils/format.js';

// recharts khá nặng: chỉ tải khi mở trang thống kê, các trang của khách không phải tải theo
const RevenueChart = lazy(() => import('./RevenueChart.jsx'));

const currentYear = new Date().getFullYear();
// Có cả năm sau vì đơn đã xác nhận của chuyến năm sau được tính vào năm khởi hành
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, index) => currentYear + 1 - index);

const ChartSkeleton = () => <div className="skeleton revenue-chart__skeleton" aria-hidden="true" />;

const MonthlyRevenue = ({ reloadKey }) => {
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const latestRequest = useRef(0);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setLoadError('');
    getRevenueByMonth(year)
      .then((result) => {
        if (requestId === latestRequest.current) setData(result);
      })
      .catch((error) => {
        if (requestId === latestRequest.current) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (requestId === latestRequest.current) setIsLoading(false);
      });
  }, [year, reloadKey]);

  const months = data?.thang ?? [];
  const bestMonth = months.reduce((best, month) => (month.doanh_thu > (best?.doanh_thu ?? 0) ? month : best), null);

  const renderBody = () => {
    if (loadError) {
      return (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      );
    }
    if (!data) return <ChartSkeleton />;
    return (
      <>
        <div className={`revenue-chart${isLoading ? ' revenue-chart--loading' : ''}`}>
          <Suspense fallback={<ChartSkeleton />}>
            <RevenueChart months={months} year={data.nam} />
          </Suspense>
          {data.tong_doanh_thu === 0 && (
            <p className="revenue-chart__empty">Chưa có doanh thu từ chuyến khởi hành trong năm {data.nam}.</p>
          )}
        </div>

        <details className="stats-details">
          <summary>Xem số liệu từng tháng</summary>
          <div className="stats-table__wrapper">
            <table className="stats-table">
              <thead>
                <tr>
                  <th scope="col">Tháng</th>
                  <th scope="col" className="stats-table__number">
                    Doanh thu
                  </th>
                  <th scope="col" className="stats-table__number">
                    Số đơn
                  </th>
                  <th scope="col" className="stats-table__number">
                    Số khách
                  </th>
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month.thang}>
                    <td>
                      Tháng {month.thang}/{data.nam}
                    </td>
                    <td className="stats-table__number">{formatPrice(month.doanh_thu)}</td>
                    <td className="stats-table__number">{month.so_don}</td>
                    <td className="stats-table__number">{month.so_khach}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </>
    );
  };

  return (
    <section className="stats-section" aria-labelledby="monthly-revenue-title">
      <div className="stats-section__header">
        <div>
          <h2 id="monthly-revenue-title" className="stats-section__title">
            Doanh thu theo tháng
          </h2>
          <p className="stats-section__note">Tiền đã thu, tính vào tháng của ngày khởi hành</p>
        </div>
        <select
          className="input stats-section__year"
          value={year}
          onChange={(event) => setYear(Number(event.target.value))}
          aria-label="Chọn năm"
        >
          {YEAR_OPTIONS.map((option) => (
            <option key={option} value={option}>
              Năm {option}
            </option>
          ))}
        </select>
      </div>

      {data && !loadError && (
        <dl className="stats-summary">
          <div>
            <dt>Tổng năm {data.nam}</dt>
            <dd>{formatPrice(data.tong_doanh_thu)}</dd>
          </div>
          {bestMonth && (
            <div>
              <dt>Tháng cao nhất</dt>
              <dd>
                Tháng {bestMonth.thang} · {formatPrice(bestMonth.doanh_thu)}
              </dd>
            </div>
          )}
        </dl>
      )}

      {renderBody()}
    </section>
  );
};

export default MonthlyRevenue;
