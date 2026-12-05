import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber, formatPrice } from '../../../utils/format.js';

// Lấy giá trị từ global.css; recharts vẽ SVG nên cần mã màu, không đọc được var(--...) trong thuộc tính fill
const COLORS = {
  bar: '#0b63ce',
  grid: '#e7ebf0',
  axis: '#5f6b7a',
  cursor: '#e8f1fd',
};

// Mốc trên cùng làm tròn lên số đẹp (92,3 tr → 100 tr, 38,8 tr → 40 tr).
// Năm toàn số 0 thì giữ thang 100 tr, không để recharts chia 0; 0,25... rồi ghi "0 tr" lặp lại
const niceMax = (dataMax) => {
  if (!dataMax) return 100_000_000;
  const step = 10 ** Math.floor(Math.log10(dataMax));
  return Math.ceil(dataMax / step) * step;
};
const Y_DOMAIN = [0, niceMax];

// Trục dọc ghi gọn theo triệu: 50.000.000 → 50 tr
const formatAxisMoney = (value) => (value === 0 ? '0' : `${formatNumber(Math.round(value / 100_000) / 10)} tr`);

const ChartTooltip = ({ active, payload, year }) => {
  if (!active || !payload?.length) return null;
  const { thang, doanh_thu: revenue, so_don: bookings, so_khach: guests } = payload[0].payload;
  return (
    <div className="revenue-chart__tooltip">
      <p className="revenue-chart__tooltip-title">
        Tháng {thang}/{year}
      </p>
      <p className="revenue-chart__tooltip-value">{formatPrice(revenue)}</p>
      <p className="revenue-chart__tooltip-sub">
        {bookings} đơn · {guests} khách
      </p>
    </div>
  );
};

// Màn hình hẹp không đủ chỗ cho 12 nhãn "T10": chỉ ghi số tháng để không nhãn nào bị ẩn
const NARROW_QUERY = '(max-width: 600px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
};

const RevenueChart = ({ months, year }) => {
  const isNarrow = useMediaQuery(NARROW_QUERY);
  // Cột mọc từ đáy lên khi mở trang, đổi năm thì co giãn sang số mới; tắt khi người dùng chọn giảm chuyển động
  const animate = !useMediaQuery(REDUCED_MOTION_QUERY);
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={months} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis
          dataKey="thang"
          interval={0}
          tickFormatter={(month) => (isNarrow ? month : `T${month}`)}
          tickLine={false}
          axisLine={{ stroke: COLORS.grid }}
          tick={{ fill: COLORS.axis, fontSize: isNarrow ? 11 : 12 }}
        />
        <YAxis
          domain={Y_DOMAIN}
          tickFormatter={formatAxisMoney}
          tickLine={false}
          axisLine={false}
          width={isNarrow ? 48 : 64}
          tick={{ fill: COLORS.axis, fontSize: isNarrow ? 11 : 12 }}
        />
        <Tooltip content={<ChartTooltip year={year} />} cursor={{ fill: COLORS.cursor }} />
        <Bar
          dataKey="doanh_thu"
          fill={COLORS.bar}
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
          isAnimationActive={animate}
          animationDuration={700}
          animationEasing="ease-out"
        />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default RevenueChart;
