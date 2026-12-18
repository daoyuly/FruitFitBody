import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { GAME_CONFIG } from '../config.js';

// MediaPipe Pose 的 33 个关键点中，游戏需要用到的部分
const LANDMARK_INDEX = {
  nose: 0,
  left_eye: 2,
  right_eye: 5,
  left_ear: 7,
  right_ear: 8,
  left_shoulder: 11,
  right_shoulder: 12,
  left_elbow: 13,
  right_elbow: 14,
  left_wrist: 15,
  right_wrist: 16,
  left_hip: 23,
  right_hip: 24,
  left_knee: 25,
  right_knee: 26,
  left_ankle: 27,
  right_ankle: 28,
  left_heel: 29,
  right_heel: 30,
  left_foot_index: 31,
  right_foot_index: 32
};

let poseLandmarker = null;
let currentBackend = 'unknown';
let lastTimestamp = 0;
const performanceMonitor = {
  fps: 0,
  latency: 0,
  lastFrameTime: 0
};

function getBaseUrl() {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function resolveAssetPath(path) {
  if (!path) {return path;}
  if (/^(https?:)?\/\//.test(path) || path.startsWith('/')) {
    return path;
  }
  return `${getBaseUrl()}${path}`;
}

function landmarkScore(landmark) {
  const visibility = landmark.visibility ?? 1;
  const presence = landmark.presence ?? 1;
  return Math.min(visibility, presence);
}

function buildKeypoints(landmarks, videoWidth, videoHeight, isWorld) {
  const result = [];
  Object.keys(LANDMARK_INDEX).forEach((name) => {
    const landmark = landmarks[LANDMARK_INDEX[name]];
    if (!landmark) {return;}
    const point = {
      name,
      x: isWorld ? landmark.x : landmark.x * videoWidth,
      y: isWorld ? landmark.y : landmark.y * videoHeight,
      z: landmark.z,
      score: landmarkScore(landmark)
    };
    result.push(point);
  });
  return result;
}

export async function initDetector() {
  if (poseLandmarker) {return;}

  const fileset = await FilesetResolver.forVisionTasks(
    resolveAssetPath(GAME_CONFIG.pose.wasmPath)
  );
  const modelAssetPath = resolveAssetPath(GAME_CONFIG.pose.modelAssetPath);
  const baseOptions = { modelAssetPath };
  const baseConfig = {
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    outputSegmentationMasks: false
  };

  // 调试/兼容：可通过 ?delegate=cpu 强制使用 CPU 推理
  const searchParams = new URLSearchParams(window.location.search);
  const forceCpu = searchParams.get('delegate') === 'cpu';
  const delegates = GAME_CONFIG.pose.preferGPU && !forceCpu ? ['GPU', 'CPU'] : ['CPU'];
  let lastError = null;

  for (const delegate of delegates) {
    try {
      poseLandmarker = await PoseLandmarker.createFromOptions(fileset, {
        ...baseConfig,
        baseOptions: { ...baseOptions, delegate }
      });
      currentBackend = `MediaPipe ${delegate}`;
      return;
    } catch (error) {
      lastError = error;
      console.warn(`MediaPipe ${delegate} 初始化失败，尝试回退:`, error);
      if (poseLandmarker) {
        try {
          poseLandmarker.close();
        } catch (closeError) {
          // 忽略清理异常
        }
        poseLandmarker = null;
      }
    }
  }

  throw new Error(`姿态模型初始化失败: ${lastError ? lastError.message : '未知错误'}`);
}

export function getCurrentBackend() {
  return currentBackend;
}

export function estimatePose(video) {
  if (!poseLandmarker) {return null;}
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
    return null;
  }

  // MediaPipe VIDEO 模式要求时间戳严格递增
  const timestamp = Math.max(Math.round(performance.now()), lastTimestamp + 1);
  lastTimestamp = timestamp;
  const startTime = performance.now();

  try {
    const result = poseLandmarker.detectForVideo(video, timestamp);
    updatePerformanceMetrics(startTime);

    if (!result || !result.landmarks || result.landmarks.length === 0) {
      return null;
    }

    const landmarks = result.landmarks[0];
    const worldLandmarks = result.worldLandmarks && result.worldLandmarks[0]
      ? result.worldLandmarks[0]
      : [];
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    return {
      keypoints: buildKeypoints(landmarks, videoWidth, videoHeight, false),
      worldKeypoints: buildKeypoints(worldLandmarks, videoWidth, videoHeight, true),
      videoWidth,
      videoHeight,
      timestamp
    };
  } catch (error) {
    console.error('姿态估计失败:', error);
    return null;
  }
}

function updatePerformanceMetrics(startTime) {
  const currentTime = performance.now();
  const frameTime = currentTime - startTime;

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
