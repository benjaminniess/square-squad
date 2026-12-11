import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// The game version shown in the footer comes from the root package.json
const rootPackage = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
)

// The Node server (npm run dev at the root) listens on this port
const apiTarget = process.env.API_URL || 'http://localhost:8080'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  define: {
    __APP_VERSION__: JSON.stringify(rootPackage.version)
  },
  css: {
    preprocessorOptions: {
      // The stylesheets still use @import, which Sass now flags as deprecated
      scss: { silenceDeprecations: ['import', 'global-builtin'] }
    }
  },
  server: {
    port: 1080,
    // Same origin as the front: no CORS needed in development
    proxy: {
      '/env': apiTarget,
      '/socket.io': { target: apiTarget, ws: true }
    }
  },
  build: {
    // Keep the built JS/CSS apart from the public /assets folder
    assetsDir: 'build'
  },
  test: {
    environment: 'jsdom',
    globals: true
  }
})
