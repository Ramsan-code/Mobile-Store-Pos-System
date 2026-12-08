import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { atlasHandler } from './server/atlas/handler.mjs';
import { cloudinaryHandler } from './server/cloudinary.mjs';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), {
    name: 'local-cloudinary-media',
    configureServer(server) {
      server.middlewares.use('/api/atlas', atlasHandler(loadEnv(mode, process.cwd(), 'MONGODB_'), { local: true }));
      const env = loadEnv(mode, process.cwd(), 'CLOUDINARY_');
      server.middlewares.use('/api/cloudinary', cloudinaryHandler(env, { local: true }));
    },
  }],
}));
