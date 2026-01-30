import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // front/env 폴더에서 환경변수 로드
  const env = loadEnv(mode, path.resolve(__dirname, 'env'), '')
  const port = parseInt(env.FRONTEND_SERVER_PORT || '8083')

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
      extensions: [".mjs", ".js", ".ts", ".jsx", ".tsx", ".json"],
    },
    server: {
      port: port,
      host: true, // 외부 접속 허용
      watch: {
        usePolling: true,
      },
    },
  }
})
