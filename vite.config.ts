import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // On Vercel the room server's URL must be set, or the site would try
  // <its own host>:4000 and every room would fail to connect.
  if (process.env.VERCEL && !env.VITE_SERVER_URL) {
    throw new Error('Set VITE_SERVER_URL (the Render server URL, e.g. https://zipplay-server.onrender.com) in Vercel → Settings → Environment Variables.');
  }
  return {
    plugins: [react(), tailwindcss()],
    // Synced copy of the server's shared code (see src/shared/SYNCED.json).
    resolve: { alias: { '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)) } },
    server: { host: true },
  };
});
