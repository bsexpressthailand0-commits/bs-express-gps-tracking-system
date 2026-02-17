import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // สำคัญมากสำหรับ GitHub Pages เพื่อให้โหลด assets จาก relative path ได้ถูกต้อง
  build: {
    outDir: 'dist',
    sourcemap: false
  },
  define: {
    // ป้องกัน error process is not defined ในบาง library เก่า
    // 'process.env': {} // Removed to allow process.env.API_KEY to be accessed
  }
});