import { initDetector, estimatePose, getPerformanceMetrics } from "./detector.js";
import { GAME_CONFIG } from '../config.js';

let detector = null;
let prevWrist = null;
let isInitialized = false;

// 动作状态与计数
let squatState = "stand"; // stand → squat → stand
let squatCount = 0;
let jumpState = "ground"; // ground → air → ground
let jumpCount = 0;
let swingCount = 0;

// 性能监控
let frameCount = 0;
let lastStatsTime = 0;

// 初始化函数
async function initialize() {
  try {
    await initDetector();
    detector = true; // 标记检测器已初始化
    isInitialized = true;
    
    // 通知主线程初始化完成
    postMessage({
      type: 'initialized',
      success: true
    });
    
  } catch (error) {
    console.error('Worker初始化失败:', error);
    postMessage({
      type: 'initialized',
      success: false,
      error: error.message
    });
  }
}

// 处理来自主线程的视频帧
async function processFrame(videoData) {
  if (!isInitialized || !detector) return;
  
  try {
    const pose = await estimatePose(videoData, prevWrist);
    if (pose) {
      const { wrist, hip, ankle, actions } = pose;

      // 蹲下检测 (使用配置的阈值)
      if (hip && hip.y > GAME_CONFIG.actions.squat.hipThreshold && squatState === "stand") {
        squatState = "squat";
      }
      if (hip && hip.y < GAME_CONFIG.actions.squat.resetThreshold && squatState === "squat") {
        squatCount++;
        squatState = "stand";
      }

      // 跳跃检测 (使用配置的阈值)
      if (ankle && ankle.y < GAME_CONFIG.actions.jump.ankleThreshold && jumpState === "ground") {
        jumpState = "air";
      }
      if (ankle && ankle.y > GAME_CONFIG.actions.jump.resetThreshold && jumpState === "air") {
        jumpCount++;
        jumpState = "ground";
      }

      // 挥臂检测
      if (actions.swing) {
        swingCount++;
      }

      // 发送数据到主线程
      postMessage({
        type: 'pose',
        wrist,
        squatCount,
        jumpCount,
        swingCount,
        performance: getPerformanceMetrics()
      });

      prevWrist = wrist;
      frameCount++;
    }
  } catch (error) {
    console.error('帧处理失败:', error);
  }
}

// 监听来自主线程的消息
self.onmessage = function(e) {
  const { type, data } = e.data;
  
  switch (type) {
    case 'init':
      initialize();
      break;
    case 'processFrame':
      processFrame(data);
      break;
    case 'reset':
      // 重置动作计数
      squatCount = 0;
      jumpCount = 0;
      swingCount = 0;
      squatState = "stand";
      jumpState = "ground";
      break;
  }
};

// 开始初始化
initialize();
