import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: { exclude: ['lucide-react'] },
  // In development the API runs as its own process; the browser still sees one origin.
  server: { proxy: { '/api': 'http://localhost:3001' } },
});
