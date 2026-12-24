import react from '@vitejs/plugin-react'
import { defineConfig, searchForWorkspaceRoot } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Chính sách đặt tour nằm ở shared/ ngoài thư mục frontend (dùng chung với backend);
  // khi chạy dev, Vite chỉ phục vụ file nằm trong frontend nếu không khai báo thêm
  server: {
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), '../shared'] },
  },
})
