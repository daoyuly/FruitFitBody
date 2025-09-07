import Phaser from 'phaser';
import { Fruit } from '../objects/Fruit.js';
import { Sword } from '../objects/Sword.js';
import { PoseVisualizer } from '../objects/PoseVisualizer.js';
import { ActionIndicator } from '../objects/ActionIndicator.js';
import { GAME_CONFIG } from '../../config.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    
    this.fruits = null;
    this.sword = null;
    this.poseVisualizer = null;
    this.actionIndicator = null;
    this.score = 0;
    this.stats = { squat: 0, jump: 0, swing: 0 };
    this.fruitSpawnTimer = null;
    this.statsText = null;
    this.scoreText = null;
    this.gameState = 'playing';
    this.showPoseVisualization = true;
  }
  
  async preload() {
    // 创建水果图片
    await this.createFruitImages();
  }
  
  async createFruitImages() {
    const { FruitGenerator } = await import('../../utils/fruitGenerator.js');
    const fruitImages = FruitGenerator.generateAllFruits();
    
    // 将生成的图片添加到Phaser缓存
    Object.keys(fruitImages).forEach(fruitType => {
      this.textures.addBase64(fruitType, fruitImages[fruitType]);
    });
  }
  
  create() {
    // 创建物理组
    this.fruits = this.physics.add.group();
    
    // 创建刀线
    this.sword = new Sword(this);
    
    // 创建姿态可视化
    this.poseVisualizer = new PoseVisualizer(this);
    this.poseVisualizer.setDepth(1000); // 确保在最上层
    this.poseVisualizer.setScale(1); // 确保缩放正确
    this.poseVisualizer.setAlpha(1); // 确保透明度正确
    
    // 创建动作指示器
    this.actionIndicator = new ActionIndicator(this, 20, 100);
    this.actionIndicator.setDepth(1001);
    
    // 创建UI文本
    this.createUI();
    
    // 开始水果生成
    this.startFruitSpawning();
    
    // 设置物理碰撞
    this.setupPhysics();
    
    // 设置键盘控制
    this.setupControls();
    
    // 隐藏加载界面
    this.hideLoading();
  }
  
  createUI() {
    // 得分显示
    this.scoreText = this.add.text(20, 20, '得分: 0', {
      fontSize: '24px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    });
    
    // 动作统计
    this.statsText = this.add.text(20, 60, '', {
      fontSize: '18px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 1
    });
    
    // 游戏状态
    this.stateText = this.add.text(400, 20, '', {
      fontSize: '20px',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);
  }
  
  startFruitSpawning() {
    this.fruitSpawnTimer = this.time.addEvent({
      delay: GAME_CONFIG.fruit.spawnInterval,
      callback: this.spawnFruit,
      callbackScope: this,
      loop: true
    });
  }
  
  spawnFruit() {
    if (this.gameState !== 'playing') return;
    
    const fruitType = Phaser.Utils.Array.GetRandom(GAME_CONFIG.fruit.fruits);
    const x = Phaser.Math.Between(100, GAME_CONFIG.width - 100);
    const y = GAME_CONFIG.height + 50;
    
    const fruit = new Fruit(this, x, y, fruitType);
    this.fruits.add(fruit);
  }
  
  setupPhysics() {
    // 水果与边界碰撞
    this.physics.world.on('worldbounds', (event) => {
      if (event.body.gameObject instanceof Fruit) {
        event.body.gameObject.destroy();
      }
    });
  }
  
  update() {
    if (this.gameState !== 'playing') return;
    
    // 更新刀线绘制
    this.sword.draw();
    
    // 检查切割碰撞
    this.checkSlicing();
    
    // 更新统计显示
    this.updateStatsDisplay();
  }
  
  checkSlicing() {
    if (this.sword.path.length < 2) return;
    
    this.fruits.children.entries.forEach(fruit => {
      if (fruit && fruit.active && this.sword.checkCollision(fruit)) {
        this.sliceFruit(fruit);
      }
    });
  }
  
  sliceFruit(fruit) {
    // 增加得分
    this.score += fruit.points;
    this.scoreText.setText(`得分: ${this.score}`);
    
    // 播放切割效果
    fruit.onCut();
    
    // 增加挥臂计数
    this.stats.swing++;
  }
  
  updateStatsDisplay() {
    this.statsText.setText(
      `蹲下: ${this.stats.squat}   跳跃: ${this.stats.jump}   挥臂: ${this.stats.swing}`
    );
  }
  
  updateStats(newStats) {
    this.stats = { ...this.stats, ...newStats };
    
    // 更新动作指示器
    if (this.actionIndicator) {
      this.actionIndicator.updateActions(this.stats);
    }
  }
  
  updatePose(pose) {
    if (this.poseVisualizer && this.showPoseVisualization) {
      this.poseVisualizer.updatePose(pose);
    }
  }
  
  updateActions(actions) {
    if (this.poseVisualizer) {
      this.poseVisualizer.updateActions(actions);
    }
    
    // 更新动作指示器的激活状态
    if (this.actionIndicator) {
      Object.keys(actions).forEach(actionKey => {
        this.actionIndicator.setActionActive(actionKey, actions[actionKey]);
      });
    }
  }
  
  updateSwordPath(wristPosition) {
    if (this.sword) {
      this.sword.updatePath(wristPosition);
    }
  }
  
  hideLoading() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
      loadingElement.classList.add('hidden');
    }
  }
  
  pauseGame() {
    this.gameState = 'paused';
    this.physics.pause();
    this.stateText.setText('游戏暂停');
    this.stateText.setVisible(true);
  }
  
  resumeGame() {
    this.gameState = 'playing';
    this.physics.resume();
    this.stateText.setVisible(false);
  }
  
  gameOver() {
    this.gameState = 'game_over';
    this.physics.pause();
    this.stateText.setText('游戏结束');
    this.stateText.setVisible(true);
    
    // 保存分数到本地存储
    this.saveScore();
  }
  
  setupControls() {
    // 按P键切换姿态可视化
    this.input.keyboard.on('keydown-P', () => {
      this.showPoseVisualization = !this.showPoseVisualization;
      if (this.poseVisualizer) {
        if (this.showPoseVisualization) {
          this.poseVisualizer.show();
        } else {
          this.poseVisualizer.hide();
        }
      }
    });
    
    // 按R键重置动作计数
    this.input.keyboard.on('keydown-R', () => {
      this.stats = { squat: 0, jump: 0, swing: 0 };
      if (this.actionIndicator) {
        this.actionIndicator.reset();
      }
      this.updateStatsDisplay();
    });
    
    // 按空格键暂停/继续
    this.input.keyboard.on('keydown-SPACE', () => {
      if (this.gameState === 'playing') {
        this.pauseGame();
      } else if (this.gameState === 'paused') {
        this.resumeGame();
      }
    });
  }
  
  saveScore() {
    const gameData = {
      score: this.score,
      stats: this.stats,
      timestamp: Date.now()
    };
    
    const savedGames = JSON.parse(localStorage.getItem('fruitfit_games') || '[]');
    savedGames.push(gameData);
    
    // 只保留最近10局
    if (savedGames.length > 10) {
      savedGames.splice(0, savedGames.length - 10);
    }
    
    localStorage.setItem('fruitfit_games', JSON.stringify(savedGames));
  }
}
