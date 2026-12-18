import Phaser from 'phaser';
import { GameScene } from './game/scenes/GameScene.js';
import { GAME_CONFIG } from './config.js';
import { initDetector, estimatePose, getPerformanceMetrics } from './ml/detector.js';
import { ActionTracker } from './ml/actionTracker.js';
import { mapPoseToCanvas } from './utils/poseMapper.js';

class GameManager {
  constructor() {
    this.game = null;
    this.gameScene = null;
    this.isInitialized = false;
    this.video = null;
    this.stream = null;
    this.detectorReady = false;
    this.performanceTimer = null;
    this.destroyed = false;
    this.actionTracker = new ActionTracker();
    this.activeWristSide = null;

    this.init();
  }

  async init() {
    try {
      await this.setupCamera();
      await this.setupDetector();
      this.createGame();
      this.startPerformancePanel();
    } catch (error) {
      console.error('游戏初始化失败:', error);
      this.showError('游戏初始化失败: ' + error.message);
    }
  }

  async setupDetector() {
    await initDetector();
    this.detectorReady = true;
  }

  async setupCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('当前浏览器不支持摄像头访问');
    }

    this.video = document.createElement('video');
    this.video.id = 'camera-preview';
    this.video.autoplay = true;
    this.video.playsInline = true;
    this.video.muted = true;
    document.body.appendChild(this.video);

    const { width, height } = GAME_CONFIG.pose.inputResolution;
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: width },
        height: { ideal: height },
        frameRate: { ideal: GAME_CONFIG.pose.updateFrequency }
      },
      audio: false
    });
    this.video.srcObject = this.stream;

    await new Promise((resolve, reject) => {
      const onReady = () => {
        this.video.play().then(resolve).catch(reject);
      };

      if (this.video.readyState >= 2) {
        onReady();
        return;
      }
      this.video.addEventListener('loadeddata', onReady, { once: true });
      this.video.addEventListener('error', () => reject(new Error('摄像头视频加载失败')), { once: true });
    });

    this.startDetectionLoop();
  }

  startDetectionLoop() {
    let lastTime = 0;
    let inFlight = false;
    const targetInterval = 1000 / GAME_CONFIG.pose.updateFrequency;

    const loop = (currentTime) => {
      if (this.destroyed) {return;}

      // 上一次推理未完成时不重复发起，避免推理任务堆积
      if (this.detectorReady && !inFlight && currentTime - lastTime >= targetInterval) {
        lastTime = currentTime;
        inFlight = true;
        this.processFrame()
          .catch((error) => console.error('帧处理循环异常:', error))
          .finally(() => {
            inFlight = false;
          });
      }

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }

  async processFrame() {
    if (this.destroyed || !this.detectorReady || !this.video || this.video.readyState < 2) {
      return;
    }

    try {
      const rawPose = estimatePose(this.video);
      const now = performance.now();

      if (!rawPose) {
        this.handlePoseLost(now);
        return;
      }

      const pose = mapPoseToCanvas(rawPose, GAME_CONFIG.width, GAME_CONFIG.height);
      const actionState = this.actionTracker.update(pose, now);
      this.pushPoseToGame(pose, actionState);
    } catch (error) {
      console.error('帧处理失败:', error);
      this.handlePoseLost(performance.now());
    }
  }

  handlePoseLost(now) {
    const actionState = this.actionTracker.update(null, now);
    this.activeWristSide = null;
    if (!this.gameScene || !this.isInitialized) {return;}

    this.gameScene.updateSwordPath(null);
    this.gameScene.updateActions(actionState.actions);
    this.gameScene.updatePose(null);
    this.gameScene.setHint(actionState.hint);
  }

  pushPoseToGame(pose, actionState) {
    if (!this.gameScene || !this.isInitialized) {return;}

    this.gameScene.updateSwordPath(this.selectSwordWrist(pose, actionState));
    this.gameScene.updateStats({
      squat: actionState.squatCount,
      jump: actionState.jumpCount,
      swing: actionState.swingCount
    });
    // 先更新动作状态（只保存），再更新姿态（统一绘制一次）
    this.gameScene.updateActions(actionState.actions);
    this.gameScene.updatePose(pose);
    this.gameScene.setHint(actionState.hint);
  }

  // 左右手都可见时保持使用同一只手作为刀线，只有另一只手明显更快时才切换
  selectSwordWrist(pose, actionState) {
    const threshold = GAME_CONFIG.pose.confidenceThreshold;
    const left = pose.keypoints.find((kp) => kp.name === 'left_wrist' && kp.score >= threshold) || null;
    const right = pose.keypoints.find((kp) => kp.name === 'right_wrist' && kp.score >= threshold) || null;

    if (!left && !right) {
      this.activeWristSide = null;
      return null;
    }
    if (!left) {
      this.activeWristSide = 'right';
      return right;
    }
    if (!right) {
      this.activeWristSide = 'left';
      return left;
    }

    const speeds = actionState.wristSpeeds || { left: 0, right: 0 };
    if (!this.activeWristSide) {
      this.activeWristSide = speeds.left > speeds.right ? 'left' : 'right';
    }

    const otherSide = this.activeWristSide === 'left' ? 'right' : 'left';
    const activeSpeed = speeds[this.activeWristSide] || 0;
    const otherSpeed = speeds[otherSide] || 0;
    if (otherSpeed > activeSpeed * 1.8 && otherSpeed > 0.4) {
      this.activeWristSide = otherSide;
    }

    return this.activeWristSide === 'left' ? left : right;
  }

  resetActionState() {
    this.actionTracker.reset();
    this.activeWristSide = null;
    if (this.gameScene) {
      this.gameScene.updateStats({ squat: 0, jump: 0, swing: 0 });
      this.gameScene.updateActions({ squat: false, jump: false, swing: false });
      this.gameScene.setHint('');
    }
  }

  createGame() {
    const config = {
      type: Phaser.AUTO,
      width: GAME_CONFIG.width,
      height: GAME_CONFIG.height,
      physics: GAME_CONFIG.physics,
      scene: [GameScene],
      parent: 'game-container',
      backgroundColor: '#2c3e50'
    };

    this.game = new Phaser.Game(config);

    this.game.events.once('ready', () => {
      this.gameScene = this.game.scene.getScene('GameScene');
      this.isInitialized = true;
      if (this.gameScene) {
        this.gameScene.onResetActions = () => this.resetActionState();
      }
    });
  }

  startPerformancePanel() {
    this.performanceTimer = setInterval(() => {
      this.updatePerformanceInfo(getPerformanceMetrics());
    }, 500);
  }

  updatePerformanceInfo(performance) {
    const fpsElement = document.getElementById('fps');
    const backendElement = document.getElementById('backend');
    const latencyElement = document.getElementById('latency');
    const performanceElement = document.getElementById('performance-info');

    const renderFps = this.game && this.game.loop ? Math.round(this.game.loop.actualFps) : 0;

    if (fpsElement) {
      fpsElement.textContent = `FPS: ${renderFps}`;
    }
    if (backendElement) {
      backendElement.textContent = `后端: ${performance.backend || 'unknown'}`;
    }
    if (latencyElement) {
      latencyElement.textContent = `推理延迟: ${performance.latency || 0}ms`;
    }
    if (performanceElement) {
      performanceElement.classList.remove('hidden');
    }
  }

  showError(message) {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
      loadingElement.innerHTML = `
        <div style="color: #ff4444;">❌ 错误</div>
        <div style="font-size: 16px; margin-top: 10px;">${message}</div>
        <button onclick="location.reload()" style="margin-top: 15px; padding: 10px 20px; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer;">
          重新加载
        </button>
      `;
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.performanceTimer) {
      clearInterval(this.performanceTimer);
      this.performanceTimer = null;
    }
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video.remove();
      this.video = null;
    }
  }
}

// 启动游戏
const gameManager = new GameManager();

// 开发模式下暴露实例，便于在控制台检查场景与调试
if (import.meta.env.DEV) {
  window.__fruitfit = gameManager;
}

// 页面卸载时清理资源
window.addEventListener('beforeunload', () => {
  gameManager.destroy();
});
