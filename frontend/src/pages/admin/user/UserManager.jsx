import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleCheck,
  faCircleExclamation,
  faLock,
  faLockOpen,
  faMagnifyingGlass,
  faPlus,
  faRotateRight,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Pagination from '../../../components/Pagination/Pagination.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import StaffFormModal from './StaffFormModal.jsx';
import { lockUser, unlockUser } from '../../../api/adminUserApi.js';
import { getErrorMessage } from '../../../api/axiosClient.js';
import { ADMIN_PATH } from '../../../config/roles.js';
import { formatDateOnly } from '../../../utils/format.js';
import './UserManager.css';

const SEARCH_DELAY = 400;
const LOCKED = 'bi_khoa';
const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'hoat_dong', label: 'Đang hoạt động' },
  { value: LOCKED, label: 'Bị khóa' },
];

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

// Trang đơn đặt tour tìm được theo email khách nên dẫn sang đó để xem đơn của từng khách
const bookingsLink = (email) => `${ADMIN_PATH}/don-dat-tour?keyword=${encodeURIComponent(email)}`;

const BookingSummary = ({ user }) => {
  if (user.so_don === 0) return <span className="user-table__muted">Chưa đặt đơn nào</span>;
  return (
    <>
      <Link to={bookingsLink(user.email)} className="user-table__strong user-table__link">
        {user.so_don} đơn
      </Link>
      {user.so_don_dang_mo > 0 && <span className="user-table__open">{user.so_don_dang_mo} đơn chưa hoàn tất</span>}
    </>
  );
};

const lockMessage = (user, isCustomer) => {
  const base = `${user.ho_ten} (${user.email}) sẽ không đăng nhập được nữa và bị đăng xuất ngay trên mọi thiết bị. Có thể mở khóa lại bất cứ lúc nào.`;
  return isCustomer ? base : `${base} Các đơn nhân viên này đã xử lý vẫn giữ nguyên.`;
};

// Khách còn đơn đang giữ chỗ thì nói rõ hậu quả của việc khóa (vẫn cho khóa, ví dụ khách đặt ảo)
const OpenBookingWarning = ({ user }) => (
  <div className="alert alert--warning user-lock__warning">
    <FontAwesomeIcon icon={faTriangleExclamation} />
    <p>
      Khách đang có <strong>{user.so_don_dang_mo} đơn chưa hoàn tất</strong> (chờ xác nhận hoặc đã xác nhận). Sau khi
      khóa, khách không tự xem hay hủy được các đơn này và đơn vẫn giữ chỗ.{' '}
      <Link to={bookingsLink(user.email)}>Xem đơn của khách</Link>
    </p>
  </div>
);

// config: title, itemLabel, isCustomer, fetchList, canCreate (chỉ trang nhân viên có nút thêm)
const UserManager = ({ config }) => {
  const { title, itemLabel, isCustomer, fetchList, canCreate } = config;
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const status = searchParams.get('status') ?? '';
  const keyword = searchParams.get('keyword') ?? '';

  const [keywordInput, setKeywordInput] = useState(keyword);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);
  const [target, setTarget] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const latestRequest = useRef(0);

  const updateParams = useCallback(
    (changes, options) =>
      setSearchParams((current) => {
        Object.entries(changes).forEach(([key, value]) => {
          if (value && !(key === 'page' && value === 1)) current.set(key, value);
          else current.delete(key);
        });
        return current;
      }, options),
    [setSearchParams],
  );
  const goToPage = useCallback((nextPage, options) => updateParams({ page: nextPage }, options), [updateParams]);

  // Như ô tìm ở các trang quản trị khác: URL đổi từ ngoài thì cập nhật ô, gõ xong một lúc mới tìm
  useEffect(() => {
    setKeywordInput((current) => (current.trim() === keyword ? current : keyword));
  }, [keyword]);

  useEffect(() => {
    const trimmed = keywordInput.trim();
    if (trimmed === keyword) return undefined;
    const timer = setTimeout(() => updateParams({ keyword: trimmed, page: 1 }, { replace: true }), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [keywordInput, keyword, updateParams]);

  const loadUsers = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const result = await fetchList({ page, keyword, status });
      if (requestId !== latestRequest.current) return;
      setData(result);
      if (result.pagination.page !== page) goToPage(result.pagination.page, { replace: true });
    } catch (error) {
      if (requestId === latestRequest.current) setLoadError(getErrorMessage(error));
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [fetchList, page, keyword, status, goToPage]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openConfirm = (user) => {
    setNotice(null);
    setTarget(user);
  };

  const isLocking = target?.trang_thai_tai_khoan !== LOCKED;

  // Đang lọc theo trạng thái thì tải lại để dòng vừa đổi rời khỏi bảng, còn không thì chỉ cập nhật dòng đó
  const handleConfirm = async () => {
    setIsProcessing(true);
    try {
      const updated = await (isLocking ? lockUser : unlockUser)(target.ma_nguoi_dung);
      setNotice({
        type: 'success',
        text: isLocking
          ? `Đã khóa tài khoản ${target.ho_ten}. Tài khoản không đăng nhập được cho tới khi mở khóa.`
          : `Đã mở khóa tài khoản ${target.ho_ten}. Tài khoản đăng nhập lại được.`,
      });
      if (status) await loadUsers();
      else {
        setData((current) => ({
          ...current,
          items: current.items.map((item) =>
            item.ma_nguoi_dung === updated.ma_nguoi_dung
              ? { ...item, trang_thai_tai_khoan: updated.trang_thai_tai_khoan }
              : item,
          ),
        }));
      }
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setIsProcessing(false);
      setTarget(null);
    }
  };

  // Nhân viên mới tạo nằm đầu danh sách (mới tạo trước) nên bỏ lọc, về trang 1 để thấy ngay
  const handleCreated = (staff) => {
    setIsFormOpen(false);
    setNotice({
      type: 'success',
      text: `Đã thêm nhân viên ${staff.ho_ten}. Nhân viên đăng nhập bằng ${staff.email} và mật khẩu vừa đặt.`,
    });
    setKeywordInput('');
    if (page === 1 && !keyword && !status) loadUsers();
    else updateParams({ page: 1, keyword: '', status: '' });
  };

  const users = data?.items ?? [];
  const columnCount = isCustomer ? 6 : 5;
  const hasSearch = Boolean(keyword);

  const renderRows = () => {
    if (users.length === 0) {
      // Nói rõ cả trạng thái đang lọc, để vừa mở khóa xong ở tab "Bị khóa" không tưởng tài khoản đã mất
      const statusText = status === LOCKED ? ' đang bị khóa' : status ? ' đang hoạt động' : '';
      let emptyText = `Chưa có ${itemLabel} nào.`;
      if (isLoading) emptyText = 'Đang tải danh sách...';
      else if (hasSearch) emptyText = `Không có ${itemLabel} nào${statusText} khớp với "${keyword}".`;
      else if (status) emptyText = `Không có ${itemLabel} nào${statusText}.`;
      return (
        <tr>
          <td colSpan={columnCount} className="user-table__empty">
            {emptyText}
          </td>
        </tr>
      );
    }
    return users.map((user) => {
      const isLocked = user.trang_thai_tai_khoan === LOCKED;
      return (
        <tr key={user.ma_nguoi_dung} className={isLocked ? 'user-table__row--locked' : undefined}>
          <td className="user-table__name">
            <span className="user-table__strong">{user.ho_ten}</span>
            <span className="user-table__sub">{user.email}</span>
          </td>
          <td className="user-table__nowrap">{user.so_dien_thoai || <span className="user-table__muted">Chưa có</span>}</td>
          {isCustomer && (
            <td className="user-table__bookings">
              <BookingSummary user={user} />
            </td>
          )}
          <td className="user-table__nowrap">{formatDateOnly(user.ngay_tao.slice(0, 10))}</td>
          <td>
            <span className={`status-badge status-badge--${isLocked ? 'danger' : 'visible'}`}>
              {isLocked ? 'Bị khóa' : 'Hoạt động'}
            </span>
          </td>
          <td className="user-table__action">
            <button
              type="button"
              className={`btn btn--outline btn--sm${isLocked ? '' : ' user-table__lock'}`}
              onClick={() => openConfirm(user)}
              aria-label={`${isLocked ? 'Mở khóa' : 'Khóa'} tài khoản ${user.ho_ten}`}
            >
              <FontAwesomeIcon icon={isLocked ? faLockOpen : faLock} />
              {isLocked ? 'Mở khóa' : 'Khóa'}
            </button>
          </td>
        </tr>
      );
    });
  };

  return (
    <>
      <div className="user-list__toolbar">
        <h1 className="dashboard-page__title user-list__title">
          {title} <span className="user-list__count">{data ? `(${data.pagination.total})` : ''}</span>
        </h1>
        <div className="user-list__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={loadUsers} disabled={isLoading}>
            <FontAwesomeIcon icon={faRotateRight} />
            <span className="user-list__action-text">Tải lại</span>
          </button>
          {canCreate && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => {
                setNotice(null);
                setIsFormOpen(true);
              }}
            >
              <FontAwesomeIcon icon={faPlus} />
              Thêm nhân viên
            </button>
          )}
        </div>
      </div>

      <div className="page-tabs" role="tablist" aria-label="Lọc theo trạng thái tài khoản">
        {STATUS_TABS.map(({ value, label }) => (
          <button
            key={value || 'all'}
            type="button"
            role="tab"
            aria-selected={status === value}
            className={`page-tabs__tab${status === value ? ' page-tabs__tab--active' : ''}`}
            onClick={() => updateParams({ status: value, page: 1 }, { replace: true })}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        className="user-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          updateParams({ keyword: keywordInput.trim(), page: 1 }, { replace: true });
        }}
      >
        <FontAwesomeIcon icon={faMagnifyingGlass} className="user-search__icon" />
        <input
          type="search"
          className="input user-search__input"
          value={keywordInput}
          onChange={(event) => setKeywordInput(event.target.value)}
          placeholder="Tên, email hoặc số điện thoại"
          aria-label={`Tìm ${itemLabel} theo tên, email hoặc số điện thoại`}
          maxLength={100}
        />
      </form>

      {notice && (
        <p className={`alert alert--${notice.type} user-list__notice`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <FontAwesomeIcon icon={notice.type === 'error' ? faCircleExclamation : faCircleCheck} />
          {notice.text}
        </p>
      )}

      {loadError ? (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      ) : (
        <>
          <div className={`user-table__wrapper${isLoading && users.length > 0 ? ' user-table__wrapper--loading' : ''}`}>
            <table className="user-table">
              <thead>
                <tr>
                  <th scope="col">{isCustomer ? 'Khách hàng' : 'Nhân viên'}</th>
                  <th scope="col">Số điện thoại</th>
                  {isCustomer && <th scope="col">Đơn đặt tour</th>}
                  <th scope="col">Ngày tạo</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col" className="user-table__action">
                    <span className="visually-hidden">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>{renderRows()}</tbody>
            </table>
          </div>
          {data && (
            <Pagination pagination={data.pagination} itemLabel={itemLabel} onPageChange={goToPage} disabled={isLoading} />
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={isLocking ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}
        message={target && (isLocking ? lockMessage(target, isCustomer) : `${target.ho_ten} (${target.email}) sẽ đăng nhập lại được.`)}
        confirmLabel={isLocking ? 'Khóa tài khoản' : 'Mở khóa'}
        danger={isLocking}
        isProcessing={isProcessing}
        onConfirm={handleConfirm}
        onCancel={() => setTarget(null)}
      >
        {isCustomer && isLocking && target?.so_don_dang_mo > 0 && <OpenBookingWarning user={target} />}
      </ConfirmDialog>

      {isFormOpen && <StaffFormModal onClose={() => setIsFormOpen(false)} onCreated={handleCreated} />}
    </>
  );
};

export default UserManager;
