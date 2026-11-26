import { existsSync } from 'node:fs'
import { cp } from 'node:fs/promises'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [
    {
      // abcjs / Graphviz / ECharts / 文件预览库随 SDK 一起发布：momark.js 同级放 abcjs/、graphviz/、echarts/、preview/
      name: 'momark-bundle-assets',
      // 用异步 cp：Node 25 上 cpSync 会在进程退出时崩溃（0xC0000409）
      async closeBundle() {
        const abcjs = resolve(__dirname, '../../vendor/abcjs')
        if (existsSync(abcjs)) await cp(abcjs, resolve(__dirname, 'dist/abcjs'), { recursive: true })
        const graphviz = resolve(__dirname, '../../vendor/graphviz')
        if (existsSync(graphviz)) await cp(graphviz, resolve(__dirname, 'dist/graphviz'), { recursive: true })
        const echarts = resolve(__dirname, '../../vendor/echarts')
        if (existsSync(echarts)) await cp(echarts, resolve(__dirname, 'dist/echarts'), { recursive: true })
        const preview = resolve(__dirname, '../../vendor/preview')
        if (existsSync(preview)) await cp(preview, resolve(__dirname, 'dist/preview'), { recursive: true })
      }
    }
  ],
  resolve: {
    alias: {
      '@momark/core': resolve(__dirname, '../core/src/index.ts'),
      '@momark/theme': resolve(__dirname, '../theme/src')
    }
  },
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'momark.js'
    },
    rollupOptions: {
      output: {
        assetFileNames: (asset) => (asset.name?.endsWith('.css') ? 'momark.css' : 'assets/[name][extname]'),
        chunkFileNames: 'langs/[name].js',
        manualChunks(id) {
          const marker = '@shikijs/langs/'
          if (!id.includes(marker)) return undefined
          const file = id.slice(id.indexOf(marker) + marker.length).split(/[\\/]/).pop()
          return file ? `lang-${file.replace(/\.[^.]+$/, '')}` : undefined
        }
      }
    }
  }
})
