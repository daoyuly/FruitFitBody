import { defineConfig } from 'vite';
import { resolve } from 'path';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig(({ mode }) => {
  const isAnalyze = mode === 'analyze' || process.env.ANALYZE === 'true';

  return {
    // 项目根目录
    root: '.',

    // 开发服务器配置
    server: {
      port: 5173,
      host: true,
      open: true,
      cors: true
    },

    plugins: isAnalyze
      ? [visualizer({ filename: 'dist/stats.html', gzipSize: true, brotliSize: true })]
      : [],

    // 构建配置
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: true,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html')
        },
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/phaser/')) return 'phaser';
            if (id.includes('/node_modules/@mediapipe/')) return 'mediapipe';
            return undefined;
          }
        }
      }
    },

    // 依赖优化
    optimizeDeps: {
      include: [
        'phaser',
        '@mediapipe/tasks-vision'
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
  };
});
