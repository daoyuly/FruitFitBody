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
      // 等待视频完全加载
      if (this.video && this.video.readyState < 2) {
        await new Promise((resolve) => {
          this.video.onloadedmetadata = resolve;
        });
      }
      
      // 等待一小段时间确保视频稳定
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      console.log('开始初始化姿态检测器...');
      await initDetector();
      this.detectorReady = true;
      console.log('姿态检测器初始化成功');
      this.hideLoading();
      
      // 添加测试模式
      this.addTestMode();
    } catch (error) {
      console.error('姿态检测器初始化失败:', error);
      this.showError('AI模型初始化失败: ' + error.message);
    }
  }
  
  addTestMode() {
    // 创建调试面板
    const debugPanel = document.createElement('div');
    debugPanel.style.position = 'absolute';
    debugPanel.style.top = '10px';
    debugPanel.style.left = '10px';
    debugPanel.style.zIndex = '10000';
    debugPanel.style.backgroundColor = 'rgba(0,0,0,0.8)';
    debugPanel.style.color = 'white';
    debugPanel.style.padding = '10px';
    debugPanel.style.borderRadius = '5px';
    debugPanel.style.fontSize = '12px';
    debugPanel.style.fontFamily = 'monospace';
    
    // 状态信息
    const statusInfo = document.createElement('div');
    statusInfo.id = 'debug-status';
    statusInfo.innerHTML = `
      <div>视频状态: <span id="video-status">检查中...</span></div>
      <div>检测器状态: <span id="detector-status">检查中...</span></div>
      <div>游戏状态: <span id="game-status">检查中...</span></div>
      <div>动作计数: 蹲下:<span id="squat-count">0</span> 跳跃:<span id="jump-count">0</span> 挥臂:<span id="swing-count">0</span></div>
    `;
    
    // 测试按钮
    const testButton = document.createElement('button');
    testButton.textContent = '测试姿态检测';
    testButton.style.marginTop = '10px';
    testButton.style.padding = '5px 10px';
    testButton.style.backgroundColor = '#007bff';
    testButton.style.color = 'white';
    testButton.style.border = 'none';
    testButton.style.borderRadius = '3px';
    testButton.style.cursor = 'pointer';
    
    testButton.onclick = () => {
      console.log('手动触发姿态检测测试');
      this.processFrame();
    };
    
    // 添加测试骨架按钮
    const testSkeletonButton = document.createElement('button');
    testSkeletonButton.textContent = '测试骨架显示';
    testSkeletonButton.style.marginTop = '5px';
    testSkeletonButton.style.padding = '5px 10px';
    testSkeletonButton.style.backgroundColor = '#28a745';
    testSkeletonButton.style.color = 'white';
    testSkeletonButton.style.border = 'none';
    testSkeletonButton.style.borderRadius = '3px';
    testSkeletonButton.style.cursor = 'pointer';
    testSkeletonButton.style.display = 'block';
    
    testSkeletonButton.onclick = () => {
      console.log('显示测试骨架');
      if (this.gameScene && this.gameScene.poseVisualizer) {
        this.gameScene.poseVisualizer.drawTestSkeleton();
      }
    };
    
    debugPanel.appendChild(testSkeletonButton);
    
    debugPanel.appendChild(statusInfo);
    debugPanel.appendChild(testButton);
    document.body.appendChild(debugPanel);
    
    // 定期更新状态
    setInterval(() => {
      this.updateDebugInfo();
    }, 1000);
  }
  
  updateDebugInfo() {
    const videoStatus = document.getElementById('video-status');
    const detectorStatus = document.getElementById('detector-status');
    const gameStatus = document.getElementById('game-status');
    const squatCount = document.getElementById('squat-count');
    const jumpCount = document.getElementById('jump-count');
    const swingCount = document.getElementById('swing-count');
    
    if (videoStatus) {
      if (this.video) {
        videoStatus.textContent = `就绪 (${this.video.readyState})`;
        videoStatus.style.color = this.video.readyState >= 2 ? '#00ff00' : '#ffaa00';
      } else {
        videoStatus.textContent = '未初始化';
        videoStatus.style.color = '#ff0000';
      }
    }
    
    if (detectorStatus) {
      detectorStatus.textContent = this.detectorReady ? '就绪' : '未就绪';
      detectorStatus.style.color = this.detectorReady ? '#00ff00' : '#ff0000';
    }
    
    if (gameStatus) {
      gameStatus.textContent = this.isInitialized ? '就绪' : '未就绪';
      gameStatus.style.color = this.isInitialized ? '#00ff00' : '#ff0000';
    }
    
    if (squatCount) squatCount.textContent = this.squatCount;
    if (jumpCount) jumpCount.textContent = this.jumpCount;
    if (swingCount) swingCount.textContent = this.swingCount;
  }
  
  async setupCamera() {
    try {
      this.video = document.createElement("video");
      this.video.width = GAME_CONFIG.pose.inputResolution.width;
      this.video.height = GAME_CONFIG.pose.inputResolution.height;
      this.video.autoplay = true;
      this.video.playsInline = true;
      this.video.muted = true; // 添加静音避免自动播放限制

      // 将视频添加到页面以便调试
      this.video.style.position = 'absolute';
      this.video.style.top = '10px';
      this.video.style.right = '10px';
      this.video.style.width = '200px';
      this.video.style.height = '150px';
      this.video.style.border = '2px solid #fff';
      this.video.style.zIndex = '9999';
      document.body.appendChild(this.video);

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
            console.log('视频尺寸:', this.video.videoWidth, 'x', this.video.videoHeight);
            console.log('视频状态:', this.video.readyState);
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
    if (!this.detectorReady || !this.video) {
      console.log('检测器未就绪或视频不存在');
      return;
    }
    
    // 检查视频是否准备好
    if (this.video.readyState < 2) {
      console.log('视频未准备好，状态:', this.video.readyState);
      return;
    }
    
    try {
      const pose = await estimatePose(this.video, this.prevWrist);
      if (pose) {
        const { wrist, hip, ankle, actions, keypoints } = pose;
        
        // 添加调试信息
        if (keypoints && keypoints.length > 0) {
          console.log('检测到姿态，关键点数量:', keypoints.length);
        }

        // 蹲下检测
        if (hip && hip.y > GAME_CONFIG.actions.squat.hipThreshold && this.squatState === "stand") {
          this.squatState = "squat";
          console.log('开始蹲下');
        }
        if (hip && hip.y < GAME_CONFIG.actions.squat.resetThreshold && this.squatState === "squat") {
          this.squatCount++;
          this.squatState = "stand";
          console.log('蹲下完成，计数:', this.squatCount);
        }

        // 跳跃检测
        if (ankle && ankle.y < GAME_CONFIG.actions.jump.ankleThreshold && this.jumpState === "ground") {
          this.jumpState = "air";
          console.log('开始跳跃');
        }
        if (ankle && ankle.y > GAME_CONFIG.actions.jump.resetThreshold && this.jumpState === "air") {
          this.jumpCount++;
          this.jumpState = "ground";
          console.log('跳跃完成，计数:', this.jumpCount);
        }

        // 挥臂检测
        if (actions.swing) {
          this.swingCount++;
          console.log('挥臂检测，计数:', this.swingCount);
        }

        // 更新游戏场景
        if (this.gameScene && this.isInitialized) {
          this.gameScene.updateSwordPath(wrist);
          this.gameScene.updateStats({ 
            squat: this.squatCount, 
            jump: this.jumpCount, 
            swing: this.swingCount 
          });
          
          // 更新姿态可视化
          this.gameScene.updatePose(pose);
          
          // 更新动作状态
          this.gameScene.updateActions(actions);
          
          // 更新性能信息
          const performance = getPerformanceMetrics();
          this.updatePerformanceInfo(performance);
        }

        this.prevWrist = wrist;
      } else {
        console.log('未检测到姿态');
      }
    } catch (error) {
      console.error('帧处理失败:', error);
      // 如果是检测器错误，尝试重新初始化
      if (error.message && error.message.includes('yMin')) {
        console.warn('检测到检测器错误，尝试重新初始化...');
        try {
          await this.initDetector();
        } catch (reinitError) {
          console.error('重新初始化失败:', reinitError);
        }
      }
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
