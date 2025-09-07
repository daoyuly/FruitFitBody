// 开发环境配置
export const DEV_CONFIG = {
  // 调试模式
  debug: true,
  
  // 性能监控
  enablePerformanceMonitor: true,
  
  // 摄像头配置
  camera: {
    width: 640,
    height: 480,
    frameRate: 30
  },
  
  // TensorFlow.js 后端优先级（开发环境）
  tfBackends: ['webgpu', 'webgl', 'wasm'],
  
  // 游戏配置
  game: {
    width: 800,
    height: 600,
    targetFPS: 60
  },
  
  // 日志级别
  logLevel: 'debug',
  
  // 热重载配置
  hmr: {
    enabled: true,
    overlay: true
  }
};
