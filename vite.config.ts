import { defineConfig } from 'vite';
import { devApi } from './server/devApi';

export default defineConfig({
  plugins: [devApi()],
  server: {
    port: 5173,
    open: true,
  },
});
