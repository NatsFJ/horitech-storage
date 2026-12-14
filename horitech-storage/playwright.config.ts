import { defineConfig } from '@playwright/test'
const unified = process.env.SERVE_UI === 'true'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: unified ? 'http://127.0.0.1:3187' : 'http://127.0.0.1:4187',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [
    {
      command:
        'node --env-file-if-exists=server/.env --require ./server/database/use-test-db.js server/server.js',
      env: { PORT: '3187', NODE_ENV: 'test', SERVE_UI: String(unified) },
      url: 'http://127.0.0.1:3187/health',
    },
    ...(unified
      ? []
      : [
          {
            command:
              'npm run preview -- --port 4187 --host 127.0.0.1 --strictPort',
            env: { API_TARGET: 'http://127.0.0.1:3187' },
            url: 'http://127.0.0.1:4187',
          },
        ]),
  ],
})
