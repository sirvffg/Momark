import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

const repoRoot = resolve(__dirname, '../..')

export default defineConfig({
  plugins: [vue()],
  // 相对路径：发布包扁平化后放在任意目录都能用
  base: './',
  define: {
    // 演示站/嵌入页的 draw.io、abcjs、Graphviz、ECharts、文件预览库资源来自 publicDir（vendor/）
    __MOMARK_DRAWIO_BASE__: JSON.stringify('./drawio/'),
    __MOMARK_ABCJS_URL__: JSON.stringify('./abcjs/abcjs-basic-min.js'),
    __MOMARK_GRAPHVIZ_URL__: JSON.stringify('./graphviz/viz-standalone.mjs'),
    __MOMARK_ECHARTS_URL__: JSON.stringify('./echarts/echarts.min.js'),
    __MOMARK_JSZIP_URL__: JSON.stringify('./preview/jszip.min.js'),
    __MOMARK_DOCXPREVIEW_URL__: JSON.stringify('./preview/docx-preview.min.js'),
    __MOMARK_XLSX_URL__: JSON.stringify('./preview/xlsx.full.min.js'),
    __MOMARK_PPTXPREVIEW_URL__: JSON.stringify('./preview/pptx-preview.min.js')
  },
  // vendor/drawio 作为静态资源目录：dev 下 /drawio/** 可直接访问，构建时复制到 dist/drawio
  publicDir: resolve(repoRoot, 'vendor'),
  resolve: {
    alias: {
      '@momark/core': resolve(repoRoot, 'packages/core/src/index.ts'),
      '@momark/editor/element': resolve(repoRoot, 'packages/editor/src/element.ts'),
      '@momark/editor': resolve(repoRoot, 'packages/editor/src/index.ts'),
      '@momark/theme': resolve(repoRoot, 'packages/theme/src')
    }
  },
  server: {
    // 绑 IPv4 回环：frpc 默认拨 127.0.0.1，只听 ::1 会连接被拒
    host: '127.0.0.1',
    port: 5173,
    // 通过 frp 等隧道访问时 Host 是外部域名，放行所有 host（仅演示站）
    allowedHosts: true,
    fs: { allow: [repoRoot] }
  },
  build: {
    // 显式清空 dist：默认策略未生效会导致旧 hash 产物残留并混入发布包与 web 同步
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        embed: resolve(__dirname, 'embed.html')
      }
    }
  }
})
