import { existsSync } from 'node:fs'
import { cp } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  // 两种产物：
  // vite build              → dist/momark-editor.js + momark-editor.css（自带 Vue，script 标签接入）
  // vite build --mode lib   → dist/index.js + index.css（Vue 外部化，npm 里当 Vue 组件用）
  const isLib = mode === 'lib'

  const plugins = [vue()]

  if (!isLib) {
    plugins.push({
      // 把 draw.io / abcjs / Graphviz / ECharts 运行资源一起打进 dist：接入方部署 editor/ 即可离线使用
      name: 'momark-bundle-assets',
      // 用异步 cp：Node 25 上 cpSync 会在进程退出时崩溃（0xC0000409）
      async closeBundle() {
        const drawio = resolve(__dirname, '../../vendor/drawio')
        if (existsSync(drawio)) await cp(drawio, resolve(__dirname, 'dist/drawio'), { recursive: true })
        const abcjs = resolve(__dirname, '../../vendor/abcjs')
        if (existsSync(abcjs)) await cp(abcjs, resolve(__dirname, 'dist/abcjs'), { recursive: true })
        const graphviz = resolve(__dirname, '../../vendor/graphviz')
        if (existsSync(graphviz)) await cp(graphviz, resolve(__dirname, 'dist/graphviz'), { recursive: true })
        const echarts = resolve(__dirname, '../../vendor/echarts')
        if (existsSync(echarts)) await cp(echarts, resolve(__dirname, 'dist/echarts'), { recursive: true })
        const preview = resolve(__dirname, '../../vendor/preview')
        if (existsSync(preview)) await cp(preview, resolve(__dirname, 'dist/preview'), { recursive: true })
      }
    })
  }

  return {
    plugins,
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false'
    },
    resolve: {
      alias: {
        '@momark/core': resolve(__dirname, '../core/src/index.ts'),
        '@momark/theme': resolve(__dirname, '../theme/src')
      }
    },
    build: {
      outDir: 'dist',
      // 先跑默认构建，再跑 --mode lib，避免第二次清空带资源的 dist
      emptyOutDir: !isLib,
      cssCodeSplit: false,
      lib: {
        entry: resolve(__dirname, isLib ? 'src/index.ts' : 'src/standalone.ts'),
        formats: ['es'],
        fileName: () => (isLib ? 'index.js' : 'momark-editor.js')
      },
      rollupOptions: {
        // npm 场景复用宿主项目的 Vue，避免出现两份运行时
        external: isLib ? ['vue'] : undefined,
        output: {
          assetFileNames: (assetInfo) => {
            if (assetInfo.name?.endsWith('.css')) return isLib ? 'index.css' : 'momark-editor.css'
            return 'assets/[name]-[hash][extname]'
          },
          chunkFileNames: (chunk) =>
            chunk.name.startsWith('lang-') ? 'langs/[name].js' : 'assets/[name]-[hash].js',
          manualChunks(id) {
            const marker = '@shikijs/langs/'
            if (!id.includes(marker)) return undefined
            const file = id.slice(id.indexOf(marker) + marker.length).split(/[\\/]/).pop()
            return file ? `lang-${file.replace(/\.[^.]+$/, '')}` : undefined
          }
        }
      }
    }
  }
})
