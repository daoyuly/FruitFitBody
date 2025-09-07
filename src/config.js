// 游戏配置
export const GAME_CONFIG = {
  // 游戏尺寸
  width: 800,
  height: 600,
  
  // 物理引擎配置
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 300 },
      debug: false
    }
  },
  
  // 水果生成配置
  fruit: {
    spawnInterval: 1000, // 毫秒
    velocityRange: {
      x: [-100, 100],
      y: [-400, -300]
    },
    bounce: 0.6,
    fruits: ['apple', 'orange', 'banana', 'grape', 'watermelon']
  },
  
  // 刀线配置
  sword: {
    maxPathLength: 10,
    lineWidth: 4,
    color: 0xff0000,
    speedThreshold: 20, // 像素/帧
    collisionRadius: 20
  },
  
  // 动作检测配置
  pose: {
    modelType: 'SINGLEPOSE_LIGHTNING', // 或 'SINGLEPOSE_THUNDER'
    inputResolution: { width: 640, height: 480 },
    confidenceThreshold: 0.5,
    updateFrequency: 30 // FPS
  },
  
  // 动作计数阈值
  actions: {
    squat: {
      hipThreshold: 400, // 髋部Y坐标阈值
      resetThreshold: 380
    },
    jump: {
      ankleThreshold: 350, // 脚踝Y坐标阈值
      resetThreshold: 400
    },
    swing: {
      speedThreshold: 20 // 手腕移动速度阈值
    }
  },
  
  // 性能配置
  performance: {
    targetFPS: 60,
    maxFPS: 120,
    enableWebGPU: true,
    enableWebGL: true,
    enableWASM: true
  }
};

// TensorFlow.js 后端优先级
export const TF_BACKENDS = [
  'webgpu',
  'webgl', 
  'wasm'
];

// 游戏状态
export const GAME_STATES = {
  LOADING: 'loading',
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'game_over'
};
