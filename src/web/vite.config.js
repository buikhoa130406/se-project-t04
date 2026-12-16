import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, workspaceRoot, 'API_');
  const port = process.env.API_PORT ?? env.API_PORT ?? '3001';

  return {
    plugins: [react()],
    server: {
      proxy: { '/api/v1': `http://127.0.0.1:${port}` },
    },
  };
});
