import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // 项目根目录
  root: '.',
  
  // 开发服务器配置
  server: {
    port: 5173,
    host: true,
    open: true,
    cors: true
  },
  
  // 构建配置
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      }
    }
  },
  
  // 依赖优化
  optimizeDeps: {
    include: [
      'phaser',
      '@tensorflow/tfjs',
      '@tensorflow/tfjs-backend-webgpu',
      '@tensorflow/tfjs-backend-webgl', 
      '@tensorflow/tfjs-backend-wasm',
      '@tensorflow-models/pose-detection'
    ]
  },
  
  // 解析配置
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@game': resolve(__dirname, 'src/game'),
      '@ml': resolve(__dirname, 'src/ml'),
      '@utils': resolve(__dirname, 'src/utils')
    }
  },
  
  // 环境变量
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
    __VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0')
  }
});
