import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowUpRightFromSquare,
  faCircleCheck,
  faCircleExclamation,
  faMagnifyingGlass,
  faPenToSquare,
  faRotateRight,
} from '@fortawesome/free-solid-svg-icons';
import Pagination from '../../components/Pagination/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge/StatusBadge.jsx';
import Modal from '../../components/Modal/Modal.jsx';
import FormField from '../../components/FormField/FormField.jsx';
import { getContactRequests, updateContactRequest } from '../../api/contactRequestApi.js';
import { getErrorMessage } from '../../api/axiosClient.js';
import { notifyContactRequestsChanged } from '../../hooks/useNewContactRequestCount.js';
import { CONTACT_REQUEST_STATUS, MAX_CONTACT_NOTE } from '../../config/contactRequest.js';
import { formatDateTime } from '../../utils/format.js';
import './ContactRequestsPage.css';

const COLUMN_COUNT = 5;
const SEARCH_DELAY = 400;
const LONG_CONTENT = 140;
const TABS = [
  { value: '', label: 'Tất cả' },
  ...Object.entries(CONTACT_REQUEST_STATUS).map(([value, { label }]) => ({ value, label })),
];

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

const RequestMessage = ({ text }) => {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > LONG_CONTENT;
  return (
    <>
      <p className={`contact-table__text${isLong && !expanded ? ' contact-table__text--clamped' : ''}`}>{text}</p>
      {isLong && (
        <button type="button" className="contact-table__more" onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
    </>
  );
};

const UpdateDialog = ({ request, onClose, onSaved }) => {
  const [status, setStatus] = useState(request.trang_thai);
  const [note, setNote] = useState(request.ghi_chu_xu_ly ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (note.trim().length > MAX_CONTACT_NOTE) {
      setError(`Ghi chú tối đa ${MAX_CONTACT_NOTE} ký tự`);
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      const updated = await updateContactRequest(request.ma_yeu_cau, { trang_thai: status, ghi_chu_xu_ly: note.trim() });
      notifyContactRequestsChanged();
      onSaved(updated);
    } catch (saveError) {
      setError(getErrorMessage(saveError));
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      title={`Cập nhật yêu cầu của ${request.ho_ten}`}
      onClose={onClose}
      closeDisabled={isSaving}
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose} disabled={isSaving}>
            Hủy
          </button>
          <button type="submit" form="contact-update-form" className="btn btn--primary" disabled={isSaving}>
            {isSaving ? 'Đang lưu...' : 'Lưu'}
          </button>
        </>
      }
    >
      <form id="contact-update-form" onSubmit={handleSubmit} className="contact-update">
        <div className="contact-update__summary">
          <a href={`tel:${request.so_dien_thoai}`} className="contact-update__phone">
            {request.so_dien_thoai}
          </a>
          <p className="contact-update__message">{request.noi_dung}</p>
        </div>
        {error && (
          <p className="alert alert--error" role="alert">
            <FontAwesomeIcon icon={faCircleExclamation} />
            {error}
          </p>
        )}
        <fieldset className="contact-update__statuses">
          <legend className="form-label">Trạng thái</legend>
          {Object.entries(CONTACT_REQUEST_STATUS).map(([value, { label }], index) => (
            <label
              key={value}
              className={`contact-update__status${status === value ? ' contact-update__status--selected' : ''}`}
            >
              <input
                type="radio"
                name="trang_thai"
                value={value}
                checked={status === value}
                onChange={() => setStatus(value)}
                data-autofocus={index === 0 ? true : undefined}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <FormField
          id="contact-update-note"
          label="Ghi chú xử lý (không bắt buộc)"
          hint={`Chỉ nhân viên, quản trị thấy. ${note.length}/${MAX_CONTACT_NOTE} ký tự`}
        >
          <textarea
            id="contact-update-note"
            rows={3}
            className="input contact-update__note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby="contact-update-note-message"
          />
        </FormField>
      </form>
    </Modal>
  );
};

// Dùng chung cho khu nhân viên và khu quản trị như trang xử lý đơn
const ContactRequestsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const status = searchParams.get('status') ?? '';
  const keyword = searchParams.get('keyword') ?? '';

  const [searchText, setSearchText] = useState(keyword);
  const [syncedKeyword, setSyncedKeyword] = useState(keyword);
  const [data, setData] = useState(null);
  // Kết quả gắn với khóa truy vấn: khóa đổi (đổi trang, tab, từ khóa, bấm Tải lại) là đang tải, khỏi đặt cờ trong effect
  const [loaded, setLoaded] = useState({ key: null, error: '' });
  const [reloadCount, setReloadCount] = useState(0);
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const queryKey = `${page}|${status}|${keyword}|${reloadCount}`;
  const isLoading = loaded.key !== queryKey;
  const loadError = isLoading ? '' : loaded.error;

  const goToPage = useCallback(
    (nextPage, options) =>
      setSearchParams((current) => {
        if (nextPage > 1) current.set('page', nextPage);
        else current.delete('page');
        return current;
      }, options),
    [setSearchParams],
  );

  const changeFilters = useCallback(
    (changes) =>
      setSearchParams(
        (current) => {
          Object.entries(changes).forEach(([key, value]) => {
            if (value) current.set(key, value);
            else current.delete(key);
          });
          current.delete('page');
          return current;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  // Như ô tìm ở trang xử lý đơn: URL đổi từ ngoài (Back, bấm tab) thì cập nhật ô, gõ xong một lúc mới tìm
  if (syncedKeyword !== keyword) {
    setSyncedKeyword(keyword);
    if (searchText.trim() !== keyword) setSearchText(keyword);
  }

  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === keyword) return undefined;
    const timer = setTimeout(() => changeFilters({ keyword: trimmed }), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [searchText, keyword, changeFilters]);

  useEffect(() => {
    let ignore = false;
    getContactRequests({ page, status, keyword })
      .then((result) => {
        if (ignore) return;
        setData(result);
        setLoaded({ key: queryKey, error: '' });
        if (result.pagination.page !== page) goToPage(result.pagination.page, { replace: true });
      })
      .catch((error) => !ignore && setLoaded({ key: queryKey, error: getErrorMessage(error) }));
    return () => {
      ignore = true;
    };
  }, [queryKey, page, status, keyword, goToPage]);

  const reload = () => setReloadCount((count) => count + 1);

  // Tải lại cả danh sách để số trên các tab và vị trí dòng (khi đang lọc theo trạng thái) luôn đúng
  const handleSaved = (updated) => {
    setEditing(null);
    setNotice(`Đã cập nhật yêu cầu của ${updated.ho_ten} sang “${CONTACT_REQUEST_STATUS[updated.trang_thai].label}”.`);
    reload();
  };

  const requests = data?.items ?? [];

  const renderRows = () => {
    if (requests.length === 0) {
      let emptyText = 'Chưa có yêu cầu tư vấn nào.';
      if (isLoading) emptyText = 'Đang tải danh sách...';
      else if (keyword) emptyText = 'Không có yêu cầu nào khớp từ khóa.';
      else if (status) emptyText = 'Không có yêu cầu nào ở trạng thái này.';
      return (
        <tr>
          <td colSpan={COLUMN_COUNT} className="contact-table__empty">
            {emptyText}
          </td>
        </tr>
      );
    }
    return requests.map((request) => (
      <tr key={request.ma_yeu_cau} className={request.trang_thai === 'da_xu_ly' ? 'contact-table__row--done' : undefined}>
        <td className="contact-table__customer">
          <span className="contact-table__strong">{request.ho_ten}</span>
          <a href={`tel:${request.so_dien_thoai}`} className="contact-table__phone">
            {request.so_dien_thoai}
          </a>
          {request.email && <span className="contact-table__sub">{request.email}</span>}
          {request.ma_khach_hang && <span className="contact-table__member">Có tài khoản</span>}
        </td>
        <td className="contact-table__content">
          {request.ma_tour && (
            <a href={`/tour/${request.ma_tour}`} target="_blank" rel="noreferrer" className="contact-table__tour">
              {request.ten_tour}
              <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
            </a>
          )}
          <RequestMessage text={request.noi_dung} />
        </td>
        <td>{formatDateTime(request.ngay_gui)}</td>
        <td className="contact-table__status">
          <StatusBadge statusMap={CONTACT_REQUEST_STATUS} value={request.trang_thai} />
          {request.ten_nhan_vien && (
            <span className="contact-table__sub">
              {request.ten_nhan_vien} · {formatDateTime(request.ngay_cap_nhat)}
            </span>
          )}
          {request.ghi_chu_xu_ly && <span className="contact-table__note">{request.ghi_chu_xu_ly}</span>}
        </td>
        <td className="contact-table__action">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              setNotice('');
              setEditing(request);
            }}
          >
            <FontAwesomeIcon icon={faPenToSquare} />
            Cập nhật
          </button>
        </td>
      </tr>
    ));
  };

  return (
    <>
      <div className="contact-requests__toolbar">
        <h1 className="dashboard-page__title contact-requests__title">Yêu cầu tư vấn</h1>
        <button type="button" className="btn btn--outline btn--sm" onClick={reload} disabled={isLoading}>
          <FontAwesomeIcon icon={faRotateRight} />
          Tải lại
        </button>
      </div>

      <div className="page-tabs" role="tablist" aria-label="Lọc theo trạng thái yêu cầu">
        {TABS.map(({ value, label }) => (
          <button
            key={value || 'all'}
            type="button"
            role="tab"
            aria-selected={status === value}
            className={`page-tabs__tab${status === value ? ' page-tabs__tab--active' : ''}`}
            onClick={() => changeFilters({ status: value })}
          >
            {label}
            {data && <span className="contact-requests__tab-count">{data.counts[value || 'all']}</span>}
          </button>
        ))}
      </div>

      <form
        className="contact-requests__search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          changeFilters({ keyword: searchText.trim() });
        }}
      >
        <FontAwesomeIcon icon={faMagnifyingGlass} className="contact-requests__search-icon" />
        <input
          type="search"
          className="input contact-requests__search-input"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          aria-label="Tìm theo tên khách, số điện thoại, email, nội dung hoặc tên tour"
          maxLength={100}
        />
      </form>

      {notice && (
        <p className="alert alert--success contact-requests__notice" role="status">
          <FontAwesomeIcon icon={faCircleCheck} />
          {notice}
        </p>
      )}

      {loadError ? (
        <p className="alert alert--error" role="alert">
          <FontAwesomeIcon icon={faCircleExclamation} />
          {loadError}
        </p>
      ) : (
        <>
          <div className={`contact-table__wrapper${isLoading && requests.length > 0 ? ' contact-table__wrapper--loading' : ''}`}>
            <table className="contact-table">
              <thead>
                <tr>
                  <th scope="col">Khách</th>
                  <th scope="col">Nội dung</th>
                  <th scope="col">Ngày gửi</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col" className="contact-table__action">
                    <span className="visually-hidden">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>{renderRows()}</tbody>
            </table>
          </div>
          {data && (
            <Pagination pagination={data.pagination} itemLabel="yêu cầu" onPageChange={goToPage} disabled={isLoading} />
          )}
        </>
      )}

      {editing && <UpdateDialog request={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}
    </>
  );
};

export default ContactRequestsPage;
