import Phaser from "phaser";
import { GameScene } from "./game/scenes/GameScene.js";
import { GAME_CONFIG } from "./config.js";
import { initDetector, estimatePose, getPerformanceMetrics } from "./ml/detector.js";

class GameManager {
  constructor() {
    this.game = null;
    this.gameScene = null;
    this.isInitialized = false;
    this.video = null;
    this.detectorReady = false;
    this.prevWrist = null;
    
    // 动作状态与计数
    this.squatState = "stand";
    this.squatCount = 0;
    this.jumpState = "ground";
    this.jumpCount = 0;
    this.swingCount = 0;
    
    this.init();
  }
  
  async init() {
    try {
      // 初始化摄像头
      await this.setupCamera();
      
      // 初始化姿态检测器
      await this.initDetector();
      
      // 创建Phaser游戏
      this.createGame();
      
    } catch (error) {
      console.error('游戏初始化失败:', error);
      this.showError('游戏初始化失败: ' + error.message);
    }
  }
  
  async initDetector() {
    try {
      await initDetector();
      this.detectorReady = true;
      console.log('姿态检测器初始化成功');
      this.hideLoading();
    } catch (error) {
      console.error('姿态检测器初始化失败:', error);
      this.showError('AI模型初始化失败: ' + error.message);
    }
  }
  
  async setupCamera() {
    try {
      this.video = document.createElement("video");
      this.video.width = GAME_CONFIG.pose.inputResolution.width;
      this.video.height = GAME_CONFIG.pose.inputResolution.height;
      this.video.autoplay = true;
      this.video.playsInline = true;

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: GAME_CONFIG.pose.inputResolution.width,
          height: GAME_CONFIG.pose.inputResolution.height,
          frameRate: GAME_CONFIG.pose.updateFrequency
        } 
      });
      this.video.srcObject = stream;

      return new Promise((resolve, reject) => {
        this.video.onloadedmetadata = () => {
          this.video.play().then(() => {
            console.log('摄像头初始化成功');
            this.startDetectionLoop();
            resolve();
          }).catch(reject);
        };
        this.video.onerror = reject;
      });
    } catch (error) {
      console.error('摄像头初始化失败:', error);
      throw error;
    }
  }
  
  startDetectionLoop() {
    let lastTime = 0;
    const targetInterval = 1000 / GAME_CONFIG.pose.updateFrequency;
    
    const loop = (currentTime) => {
      if (!this.detectorReady) {
        requestAnimationFrame(loop);
        return;
      }
      
      // 控制帧率
      if (currentTime - lastTime >= targetInterval) {
        this.processFrame();
        lastTime = currentTime;
      }
      
      requestAnimationFrame(loop);
    };
    
    requestAnimationFrame(loop);
  }
  
  async processFrame() {
    if (!this.detectorReady || !this.video) return;
    
    try {
      const pose = await estimatePose(this.video, this.prevWrist);
      if (pose) {
        const { wrist, hip, ankle, actions } = pose;

        // 蹲下检测
        if (hip && hip.y > GAME_CONFIG.actions.squat.hipThreshold && this.squatState === "stand") {
          this.squatState = "squat";
        }
        if (hip && hip.y < GAME_CONFIG.actions.squat.resetThreshold && this.squatState === "squat") {
          this.squatCount++;
          this.squatState = "stand";
        }

        // 跳跃检测
        if (ankle && ankle.y < GAME_CONFIG.actions.jump.ankleThreshold && this.jumpState === "ground") {
          this.jumpState = "air";
        }
        if (ankle && ankle.y > GAME_CONFIG.actions.jump.resetThreshold && this.jumpState === "air") {
          this.jumpCount++;
          this.jumpState = "ground";
        }

        // 挥臂检测
        if (actions.swing) {
          this.swingCount++;
        }

        // 更新游戏场景
        if (this.gameScene && this.isInitialized) {
          this.gameScene.updateSwordPath(wrist);
          this.gameScene.updateStats({ 
            squat: this.squatCount, 
            jump: this.jumpCount, 
            swing: this.swingCount 
          });
          
          // 更新性能信息
          const performance = getPerformanceMetrics();
          this.updatePerformanceInfo(performance);
        }

        this.prevWrist = wrist;
      }
    } catch (error) {
      console.error('帧处理失败:', error);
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
    
    // 等待场景创建完成
    this.game.events.once('ready', () => {
      this.gameScene = this.game.scene.getScene('GameScene');
      this.isInitialized = true;
    });
  }
  
  // 移除Worker相关代码，姿态检测现在在主线程进行
  
  hideLoading() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
      loadingElement.classList.add('hidden');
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
  
  updatePerformanceInfo(performance) {
    const fpsElement = document.getElementById('fps');
    const backendElement = document.getElementById('backend');
    const latencyElement = document.getElementById('latency');
    const performanceElement = document.getElementById('performance-info');
    
    if (fpsElement) {
      fpsElement.textContent = `FPS: ${performance.fps || 0}`;
    }
    if (backendElement) {
      backendElement.textContent = `Backend: ${performance.backend || 'unknown'}`;
    }
    if (latencyElement) {
      latencyElement.textContent = `延迟: ${performance.latency || 0}ms`;
    }
    if (performanceElement) {
      performanceElement.classList.remove('hidden');
    }
  }
  
  destroy() {
    if (this.game) {
      this.game.destroy(true);
    }
    if (this.video && this.video.srcObject) {
      const tracks = this.video.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
  }
}

// 启动游戏
const gameManager = new GameManager();

// 页面卸载时清理资源
window.addEventListener('beforeunload', () => {
  gameManager.destroy();
});
