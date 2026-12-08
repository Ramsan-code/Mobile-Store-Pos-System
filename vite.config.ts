import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudinaryHandler } from './server/cloudinary.mjs';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), {
    name: 'local-cloudinary-media',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), 'CLOUDINARY_');
      server.middlewares.use('/api/cloudinary', cloudinaryHandler(env, { local: true }));
    },
  }],
}));
