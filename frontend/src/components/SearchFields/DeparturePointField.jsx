import { faCity, faEarthAsia, faPlaneDeparture } from '@fortawesome/free-solid-svg-icons';
import SelectMenu from './SelectMenu.jsx';

// value là mã điểm khởi hành dạng chuỗi, '' là tất cả. points: diem_khoi_hanh của API trang chủ (có so_tour,
// đã bỏ điểm chưa có tour) hoặc danh mục điểm khởi hành (trang /tour, không có số tour thì không ghi số)
const DeparturePointField = ({ id, value, points, onChange, onActivate }) => {
  const hasCounts = points.length > 0 && points.every((point) => point.so_tour !== undefined);
  const total = hasCounts ? points.reduce((sum, point) => sum + point.so_tour, 0) : 0;
  const options = [
    {
      value: '',
      label: 'Tất cả điểm khởi hành',
      icon: faEarthAsia,
      iconClassName: 'select-field__icon--all',
      meta: total > 0 ? `${total} tour đang mở bán` : null,
    },
    ...points.map((point) => ({
      value: String(point.ma_diem_khoi_hanh),
      label: point.ten_diem_khoi_hanh,
      icon: faCity,
      meta: hasCounts ? `${point.so_tour} tour khởi hành từ đây` : null,
    })),
  ];

  return (
    <SelectMenu
      id={id}
      value={value}
      options={options}
      onChange={onChange}
      onOpen={onActivate}
      listLabel="Điểm khởi hành"
      leadingIcon={faPlaneDeparture}
    />
  );
};

export default DeparturePointField;
