import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: false,
    hmr: {
      protocol: 'wss',
      host: 'b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com',
      port: 443,
      clientPort: 443
    },
    allowedHosts: [
      // Host específico del preview actual
      'b81d2a07-5fe7-44e0-8897-494f7fda948a.cluster-5.preview.emergentcf.cloud',
      'b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com',
      'reporter-chile.preview.emergentagent.com',
      // Permitir todos los subdominios de preview dinámicamente
      '.preview.emergentcf.cloud',
      '.preview.emergentagent.com',
      '.cluster-5.preview.emergentcf.cloud',
      // Localhost para desarrollo local
      'localhost',
      '127.0.0.1'
    ]
  }
});
