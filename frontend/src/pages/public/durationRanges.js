// Mốc thời gian tour chọn nhanh ở trang /tour, lọc theo TOUR.so_ngay; mốc cuối không giới hạn trên.
// Muốn đổi mốc thì chỉ sửa danh sách này. URL vẫn nhận khoảng bất kỳ (minDays, maxDays).
export const DURATION_RANGES = [
  { label: '1 ngày', minDays: '1', maxDays: '1' },
  { label: '2 – 3 ngày', minDays: '2', maxDays: '3' },
  { label: 'Từ 4 ngày trở lên', minDays: '4', maxDays: '' },
];

// Giá trị so khớp một khoảng ngày: "minDays-maxDays", đầu nào để trống thì không giới hạn đầu đó
export const toDurationValue = ({ minDays, maxDays }) => (minDays || maxDays ? `${minDays}-${maxDays}` : '');

export const getDurationLabel = ({ minDays, maxDays }) => {
  const preset = DURATION_RANGES.find((range) => range.minDays === minDays && range.maxDays === maxDays);
  if (preset) return preset.label;
  if (minDays && maxDays) return minDays === maxDays ? `${minDays} ngày` : `${minDays} – ${maxDays} ngày`;
  return minDays ? `Từ ${minDays} ngày trở lên` : `Đến ${maxDays} ngày`;
};
