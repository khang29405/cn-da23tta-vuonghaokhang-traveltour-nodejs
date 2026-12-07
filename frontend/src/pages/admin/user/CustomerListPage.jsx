import UserManager from './UserManager.jsx';
import { getCustomers } from '../../../api/adminUserApi.js';

// Khai báo ngoài component để fetchList giữ nguyên giữa các lần render, không làm bảng tải lại liên tục
const config = { title: 'Khách hàng', itemLabel: 'khách hàng', isCustomer: true, fetchList: getCustomers, canCreate: false };

const CustomerListPage = () => <UserManager config={config} />;

export default CustomerListPage;
