// 性能监控工具
export class PerformanceMonitor {
  constructor() {
    this.fps = 0;
    this.frameCount = 0;
    this.lastTime = performance.now();
    this.fpsHistory = [];
    this.maxHistoryLength = 60; // 保留60帧的FPS历史
  }
  
  update() {
    this.frameCount++;
    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastTime;
    
    if (deltaTime >= 1000) { // 每秒更新一次FPS
      this.fps = Math.round((this.frameCount * 1000) / deltaTime);
      this.fpsHistory.push(this.fps);
      
      if (this.fpsHistory.length > this.maxHistoryLength) {
        this.fpsHistory.shift();
      }
      
      this.frameCount = 0;
      this.lastTime = currentTime;
    }
  }
  
  getAverageFPS() {
    if (this.fpsHistory.length === 0) {return 0;}
    return Math.round(
      this.fpsHistory.reduce((sum, fps) => sum + fps, 0) / this.fpsHistory.length
    );
  }
  
  getMinFPS() {
    return this.fpsHistory.length > 0 ? Math.min(...this.fpsHistory) : 0;
  }
  
  getMaxFPS() {
    return this.fpsHistory.length > 0 ? Math.max(...this.fpsHistory) : 0;
  }
}

// 内存使用监控
export function getMemoryUsage() {
  if (performance.memory) {
    return {
      used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024), // MB
      total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024), // MB
      limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024) // MB
    };
  }
  return null;
}

// 设备能力检测
export function detectDeviceCapabilities() {
  const capabilities = {
    webgpu: false,
    webgl: false,
    wasm: false,
    webgl2: false,
    sharedArrayBuffer: false,
    camera: false
  };
  
  // 检测WebGPU
  if (navigator.gpu) {
    capabilities.webgpu = true;
  }
  
  // 检测WebGL
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (gl) {
    capabilities.webgl = true;
    capabilities.webgl2 = !!canvas.getContext('webgl2');
  }
  
  // 检测WASM
  if (typeof WebAssembly === 'object') {
    capabilities.wasm = true;
  }
  
  // 检测SharedArrayBuffer
  if (typeof SharedArrayBuffer !== 'undefined') {
    capabilities.sharedArrayBuffer = true;
  }
  
  // 检测摄像头
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    capabilities.camera = true;
  }
  
  return capabilities;
}

// 性能建议
export function getPerformanceRecommendations(capabilities, currentFPS) {
  const recommendations = [];
  
  if (currentFPS < 30) {
    recommendations.push('当前帧率较低，建议降低游戏质量设置');
  }
  
  if (!capabilities.webgpu && capabilities.webgl) {
    recommendations.push('建议使用支持WebGPU的浏览器以获得更好性能');
  }
  
  if (!capabilities.webgl) {
    recommendations.push('当前浏览器不支持WebGL，游戏可能无法正常运行');
  }
  
  const memory = getMemoryUsage();
  if (memory && memory.used > memory.limit * 0.8) {
    recommendations.push('内存使用率较高，建议关闭其他标签页');
  }
  
  return recommendations;
}
