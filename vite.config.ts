import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// Server ESM — typed loosely for the Vite config project
// @ts-expect-error — no .d.ts for server/*.mjs under nodenext
import { v3ApiPlugin } from './server/v3Api.mjs'
// @ts-expect-error — no .d.ts for server/*.mjs under nodenext
import { v4ApiPlugin } from './server/v4Api.mjs'
// @ts-expect-error — no .d.ts for server/*.mjs under nodenext
import { subscribeApiPlugin } from './server/subscribeApi.mjs'
// @ts-expect-error — no .d.ts for server/*.mjs under nodenext
import { jobServeApiPlugin } from './server/jobServeApi.mjs'

export default defineConfig(({ mode }) => {
  // Expose AOI_* to the Vite Node process (API plugin), not to the browser.
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of [
    'AOI_USERNAME',
    'AOI_PASSWORD',
    'AOI_BASE_URL',
    'DEARCC_PROFILE_URL',
    'PROFILE_SYNC_SECRET',
    'RESEND_API_KEY',
    'RESEND_FROM_EMAIL',
    'JOB_INDEX_DATABASE_URL',
  ]) {
    if (env[key] && !process.env[key]) process.env[key] = env[key]
  }

  return {
    base: process.env.GITHUB_PAGES === 'true' ? '/fieldreport/' : '/',
    ssr: { noExternal: ['posthog-js'] },
    define: {
      // Lets analytics tag preview builds apart from production.
      'import.meta.env.VITE_VERCEL_ENV': JSON.stringify(process.env.VERCEL_ENV || ''),
    },
    plugins: [
      {
        name: 'exclude-nonproduction-from-search',
        transformIndexHtml(html) {
          const nonproduction = (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') || process.env.APP_ENV === 'staging'
          return nonproduction
            ? html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, follow" />')
            : html
        },
      },
      react(),
      tailwindcss(),
      v3ApiPlugin(),
      v4ApiPlugin(),
      subscribeApiPlugin(),
      jobServeApiPlugin(),
    ],
  }
})
