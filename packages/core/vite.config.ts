import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  build: {
    target: 'es2022',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js'
    },
    rollupOptions: {
      // 运行时依赖交给 Node / 打包器解析；入口与相对路径保持内联
      external: (id) =>
        !id.startsWith('.') &&
        !id.startsWith('/') &&
        !id.startsWith('\\') &&
        !/^[A-Za-z]:[\\/]/.test(id) &&
        !id.startsWith('\0')
    }
  }
})
