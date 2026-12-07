import UserManager from './UserManager.jsx';
import { getStaff } from '../../../api/adminUserApi.js';

// Khai báo ngoài component để fetchList giữ nguyên giữa các lần render, không làm bảng tải lại liên tục
const config = { title: 'Nhân viên', itemLabel: 'nhân viên', isCustomer: false, fetchList: getStaff, canCreate: true };

const StaffListPage = () => <UserManager config={config} />;

export default StaffListPage;
