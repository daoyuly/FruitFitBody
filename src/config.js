// 游戏配置
export const GAME_CONFIG = {
  // 游戏尺寸
  width: 800,
  height: 600,

  // 单局时长（秒）
  roundDuration: 60,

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
    spawnInterval: 900, // 毫秒
    initialBurst: 2, // 开局立即生成的水果数量
    initialDelay: 200, // 毫秒
    velocityRange: {
      x: [-100, 100],
      y: [-400, -300]
    },
    bounce: 0.6,
    lifeTime: 5000, // 毫秒，超时自动销毁
    fruits: ['apple', 'orange', 'banana', 'grape', 'watermelon']
  },

  // 刀线配置
  sword: {
    maxPathLength: 10,
    maxPointAge: 250, // 轨迹点最长保留时间（毫秒）
    lineWidth: 4,
    color: 0xff0000,
    fastColor: 0x00ff00,
    minSpeed: 600 // 像素/秒，低于该速度的线段不参与切割
  },

  // 姿态检测配置（MediaPipe Pose Landmarker）
  pose: {
    inputResolution: { width: 640, height: 480 }, // 摄像头请求分辨率
    confidenceThreshold: 0.5,
    updateFrequency: 30, // 推理频率上限（FPS）
    wasmPath: 'mediapipe/wasm',
    modelAssetPath: 'models/pose_landmarker_full.task',
    preferGPU: true
  },

  // 动作识别配置
  // - 角度单位为度
  // - 位移和速度按躯干长度（肩-髋距离）归一化，避免受身高、站位距离影响
  actions: {
    torsoFallbackRatio: 0.25, // 躯干不可见时用画面高度 * 该比例估算躯干长度
    hintFrames: 12,
    squat: {
      kneeAngleEnter: 130, // 膝关节角度小于该值进入下蹲
      kneeAngleExit: 160, // 大于该值回到站立
      hipDropRatio: 0.3, // 备用判据：髋部相对站立基线下移超过躯干长度的 30%
      hipRecoverRatio: 0.12,
      confirmFrames: 2
    },
    jump: {
      riseRatio: 0.3, // 脚踝/髋部相对站立基线上移超过躯干长度的 30%
      landRatio: 0.12,
      confirmFrames: 2
    },
    swing: {
      speedThreshold: 2.0, // 手腕速度，单位为“躯干长度/秒”
      cooldownMs: 400,
      pulseMs: 250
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

// 游戏状态
export const GAME_STATES = {
  LOADING: 'loading',
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'game_over'
};
