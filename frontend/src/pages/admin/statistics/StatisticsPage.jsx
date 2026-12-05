import { useCallback, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import OverviewTiles, { OverviewTilesSkeleton } from './OverviewTiles.jsx';
import MonthlyRevenue from './MonthlyRevenue.jsx';
import TourRevenue from './TourRevenue.jsx';
import { getStatisticsOverview } from '../../../api/statisticsApi.js';
import { getErrorMessage } from '../../../api/axiosClient.js';
import './StatisticsPage.css';

const StatisticsPage = () => {
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // Tăng số này để biểu đồ và bảng tải lại cùng các ô tổng quan, vẫn giữ năm, khoảng ngày đang chọn
  const [reloadKey, setReloadKey] = useState(0);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      setOverview(await getStatisticsOverview());
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const reload = () => {
    loadOverview();
    setReloadKey((key) => key + 1);
  };

  return (
    <>
      <div className="stats-page__toolbar">
        <h1 className="dashboard-page__title stats-page__title">Tổng quan</h1>
        <button type="button" className="btn btn--outline btn--sm" onClick={reload} disabled={isLoading}>
          <FontAwesomeIcon icon={faRotateRight} />
          Tải lại
        </button>
      </div>

      {loadError && (
        <p className="alert alert--error stats-page__error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      )}
      {!loadError && (overview ? <OverviewTiles overview={overview} /> : <OverviewTilesSkeleton />)}

      <div className="stats-page__sections">
        <MonthlyRevenue reloadKey={reloadKey} />
        <TourRevenue reloadKey={reloadKey} />
      </div>
    </>
  );
};

export default StatisticsPage;
