import * as posedetection from "@tensorflow-models/pose-detection";
import * as tf from "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgpu";
import "@tensorflow/tfjs-backend-webgl";
import "@tensorflow/tfjs-backend-wasm";
import { TF_BACKENDS, GAME_CONFIG } from '../config.js';

let detector;
let currentBackend = 'unknown';
let performanceMonitor = {
  fps: 0,
  latency: 0,
  lastFrameTime: 0
};

export async function initDetector() {
  try {
    // 尝试初始化最佳后端
    await initBestBackend();
    
    // 创建检测器
    detector = await posedetection.createDetector(
      posedetection.SupportedModels.MoveNet,
      {
        modelType: posedetection.movenet.modelType[GAME_CONFIG.pose.modelType],
        inputResolution: GAME_CONFIG.pose.inputResolution,
        enableSmoothing: true,
        enableTracking: true
      }
    );
    
    console.log(`MoveNet检测器初始化成功，使用后端: ${currentBackend}`);
    
  } catch (error) {
    console.error('检测器初始化失败:', error);
    throw error;
  }
}

async function initBestBackend() {
  for (const backend of TF_BACKENDS) {
    try {
      await tf.setBackend(backend);
      await tf.ready();
      currentBackend = backend;
      console.log(`成功初始化后端: ${backend}`);
      break;
    } catch (error) {
      console.warn(`后端 ${backend} 初始化失败:`, error);
      continue;
    }
  }
  
  if (currentBackend === 'unknown') {
    throw new Error('所有TensorFlow.js后端都初始化失败');
  }
}

export function getCurrentBackend() {
  return currentBackend;
}

export async function estimatePose(video, prevWrist) {
  if (!detector) return null;
  
  const startTime = performance.now();
  
  try {
    const poses = await detector.estimatePoses(video);
    
    // 更新性能监控
    updatePerformanceMetrics(startTime);
    
    if (poses.length > 0) {
      const kps = poses[0].keypoints;
      const wrist = kps.find((k) => k.name === "right_wrist");
      const hip = kps.find((k) => k.name === "right_hip");
      const ankle = kps.find((k) => k.name === "right_ankle");

      let actions = { squat: false, jump: false, swing: false };

      // 检测挥臂 (基于手腕速度)
      if (wrist && prevWrist) {
        const dx = wrist.x - prevWrist.x;
        const dy = wrist.y - prevWrist.y;
        const speed = Math.sqrt(dx * dx + dy * dy);
        if (speed > GAME_CONFIG.actions.swing.speedThreshold) {
          actions.swing = true;
        }
      }

      return {
        wrist: wrist && wrist.score > GAME_CONFIG.pose.confidenceThreshold 
          ? { x: wrist.x, y: wrist.y } : null,
        hip,
        ankle,
        actions,
      };
    }
  } catch (error) {
    console.error('姿态估计失败:', error);
  }
  
  return null;
}

function updatePerformanceMetrics(startTime) {
  const currentTime = performance.now();
  const frameTime = currentTime - startTime;
  
  // 计算FPS
  if (performanceMonitor.lastFrameTime > 0) {
    const deltaTime = currentTime - performanceMonitor.lastFrameTime;
    performanceMonitor.fps = Math.round(1000 / deltaTime);
  }
  
  performanceMonitor.latency = Math.round(frameTime);
  performanceMonitor.lastFrameTime = currentTime;
}

export function getPerformanceMetrics() {
  return { 
    ...performanceMonitor,
    backend: currentBackend
  };
}

// 移除DOM操作，性能信息通过getPerformanceMetrics()获取
