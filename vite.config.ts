import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { atlasHandler } from './server/atlas/handler.mjs';
import { cloudinaryHandler } from './server/cloudinary.mjs';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), {
    name: 'local-cloudinary-media',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), ['MONGODB_', 'CLOUDINARY_', 'FIREBASE_', 'POS_', 'VITE_FIREBASE_', 'VITE_POS_', 'VERCEL_ENV']);
      server.middlewares.use('/api/atlas', atlasHandler(env, { local: true }));
      server.middlewares.use('/api/cloudinary', cloudinaryHandler(env, { local: true }));
    },
  }],
}));
