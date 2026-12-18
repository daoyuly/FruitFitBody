import Phaser from 'phaser';
import { Fruit } from '../objects/Fruit.js';
import { Sword } from '../objects/Sword.js';
import { PoseVisualizer } from '../objects/PoseVisualizer.js';
import { ActionIndicator } from '../objects/ActionIndicator.js';
import { FruitGenerator } from '../../utils/fruitGenerator.js';
import { audioManager } from '../../utils/audio.js';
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
    this.scoreText = null;
    this.statsText = null;
    this.timerText = null;
    this.stateText = null;
    this.hintText = null;
    this.gameState = 'playing';
    this.showPoseVisualization = true;
    this.remainingTime = GAME_CONFIG.roundDuration;
    this.displayedSecond = null;
    this.onResetActions = null;
    this.audio = audioManager;
  }

  create() {
    // 场景可能通过 restart 重新创建，这里重置所有局内状态
    this.score = 0;
    this.stats = { squat: 0, jump: 0, swing: 0 };
    this.gameState = 'playing';
    this.showPoseVisualization = true;
    this.remainingTime = GAME_CONFIG.roundDuration;
    this.displayedSecond = null;

    this.physics.resume();

    this.createTextures();

    // 普通显示组 + runChildUpdate：水果在构造函数里自行创建物理体。
    // 不使用 PhysicsGroup 是为了避免其默认值（速度、反弹等）覆盖水果自身的发射参数。
    this.fruits = this.add.group({ runChildUpdate: true });

    this.sword = new Sword(this);

    this.poseVisualizer = new PoseVisualizer(this);
    this.poseVisualizer.setDepth(1000);

    this.actionIndicator = new ActionIndicator(this, 20, 100);
    this.actionIndicator.setDepth(1001);

    this.createUI();
    this.startFruitSpawning();
    this.setupControls();
    this.setHint('');

    // 通知主线程重置动作计数与检测基线
    if (this.onResetActions) {
      this.onResetActions();
    }

    this.hideLoading();
  }

  createTextures() {
    // 粒子纹理同步生成，避免 addBase64 的异步竞态
    if (!this.textures.exists('sparkle')) {
      this.textures.addCanvas('sparkle', FruitGenerator.createSparkleCanvas(16));
    }

    const fruitCanvases = FruitGenerator.createAllFruitCanvases(64);
    Object.keys(fruitCanvases).forEach((fruitType) => {
      if (!this.textures.exists(fruitType)) {
        this.textures.addCanvas(fruitType, fruitCanvases[fruitType]);
      }
    });
  }

  createUI() {
    this.scoreText = this.add.text(20, 20, '得分: 0', {
      fontSize: '24px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    });

    this.statsText = this.add.text(20, 54, '', {
      fontSize: '16px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 1
    });

    this.timerText = this.add.text(GAME_CONFIG.width / 2, 20, '', {
      fontSize: '24px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    this.stateText = this.add.text(GAME_CONFIG.width / 2, GAME_CONFIG.height / 2, '', {
      fontSize: '28px',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 3,
      align: 'center',
      lineSpacing: 8
    }).setOrigin(0.5).setDepth(1002).setVisible(false);

    this.hintText = this.add.text(GAME_CONFIG.width / 2, GAME_CONFIG.height - 24, '', {
      fontSize: '18px',
      fill: '#ffd166',
      stroke: '#000000',
      strokeThickness: 3,
      align: 'center',
      wordWrap: { width: 700 }
    }).setOrigin(0.5).setDepth(1002);

    this.updateStatsDisplay();
    this.updateTimerDisplay();
  }

  startFruitSpawning() {
    this.fruitSpawnTimer = this.time.addEvent({
      delay: GAME_CONFIG.fruit.spawnInterval,
      callback: this.spawnFruit,
      callbackScope: this,
      loop: true
    });

    // 开局先快速投放几个水果，避免等待过久看不到水果
    const { initialBurst, initialDelay } = GAME_CONFIG.fruit;
    for (let i = 0; i < initialBurst; i++) {
      this.time.delayedCall(initialDelay + i * 180, () => {
        if (this.gameState === 'playing') {
          this.spawnFruit();
        }
      });
    }
  }

  spawnFruit() {
    if (this.gameState !== 'playing') {return;}

    const fruitType = Phaser.Utils.Array.GetRandom(GAME_CONFIG.fruit.fruits);
    const x = Phaser.Math.Between(100, GAME_CONFIG.width - 100);
    const y = GAME_CONFIG.height + 50;

    const fruit = new Fruit(this, x, y, fruitType);
    this.fruits.add(fruit);
  }

  update(time, delta) {
    if (this.gameState !== 'playing') {return;}

    this.sword.draw();
    this.checkSlicing();
    this.updateStatsDisplay();
    this.updateTimer(delta);
  }

  updateTimer(delta) {
    this.remainingTime = Math.max(0, this.remainingTime - delta / 1000);
    this.updateTimerDisplay();

    if (this.remainingTime <= 0) {
      this.gameOver();
    }
  }

  updateTimerDisplay() {
    const second = Math.ceil(this.remainingTime);
    if (second === this.displayedSecond) {return;}
    this.displayedSecond = second;
    if (this.timerText) {
      this.timerText.setText(`时间: ${second}`);
    }
  }

  checkSlicing() {
    if (!this.sword || this.sword.path.length < 2) {return;}

    this.fruits.children.entries.forEach((fruit) => {
      if (fruit && fruit.active && !fruit.sliced && this.sword.checkCollision(fruit)) {
        this.sliceFruit(fruit);
      }
    });
  }

  sliceFruit(fruit) {
    if (!fruit || !fruit.active || fruit.sliced) {return;}

    this.score += fruit.points;
    this.scoreText.setText(`得分: ${this.score}`);
    fruit.onCut();
  }

  updateStatsDisplay() {
    if (!this.statsText) {return;}
    this.statsText.setText(
      `蹲下: ${this.stats.squat}   跳跃: ${this.stats.jump}   挥臂: ${this.stats.swing}`
    );
  }

  updateStats(newStats) {
    this.stats = { ...this.stats, ...newStats };
    if (this.actionIndicator) {
      this.actionIndicator.updateActions(this.stats);
    }
  }

  updatePose(pose) {
    if (this.poseVisualizer) {
      this.poseVisualizer.updatePose(pose);
    }
  }

  updateActions(actions) {
    if (this.poseVisualizer) {
      this.poseVisualizer.updateActions(actions);
    }

    if (this.actionIndicator && actions) {
      ['squat', 'jump', 'swing'].forEach((actionKey) => {
        this.actionIndicator.setActionActive(actionKey, Boolean(actions[actionKey]));
      });
    }
  }

  updateSwordPath(wristPosition) {
    if (this.sword) {
      this.sword.updatePath(wristPosition);
    }
  }

  setHint(message) {
    if (!this.hintText) {return;}
    this.hintText.setText(this.gameState === 'playing' ? (message || '') : '');
  }

  hideLoading() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
      loadingElement.classList.add('hidden');
    }
  }

  pauseGame() {
    if (this.gameState !== 'playing') {return;}

    this.gameState = 'paused';
    this.physics.pause();
    if (this.sword) {
      this.sword.clearPath();
    }
    this.stateText.setText('游戏暂停\n\n按空格继续');
    this.stateText.setVisible(true);
    this.setHint('');
  }

  resumeGame() {
    if (this.gameState !== 'paused') {return;}

    this.gameState = 'playing';
    this.physics.resume();
    this.stateText.setVisible(false);
  }

  gameOver() {
    if (this.gameState === 'game_over') {return;}

    this.gameState = 'game_over';
    this.physics.pause();
    if (this.sword) {
      this.sword.clearPath();
    }
    if (this.fruitSpawnTimer) {
      this.fruitSpawnTimer.paused = true;
    }

    const history = this.saveScore();
    const best = history.reduce((max, game) => Math.max(max, Number(game.score) || 0), 0);

    this.stateText.setText([
      '游戏结束',
      '',
      `得分: ${this.score}`,
      `蹲下: ${this.stats.squat}   跳跃: ${this.stats.jump}   挥臂: ${this.stats.swing}`,
      `最高分: ${best}`,
      '',
      '按 R 或点击屏幕重新开始'
    ].join('\n'));
    this.stateText.setVisible(true);
    this.setHint('');
  }

  restartGame() {
    if (this.gameState !== 'game_over') {return;}
    this.scene.restart();
  }

  setupControls() {
    if (!this.input.keyboard) {return;}

    // 按 P 键切换姿态可视化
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

    // 按 R 键重置动作计数；游戏结束后重新开始
    this.input.keyboard.on('keydown-R', () => {
      this.audio.unlock();
      if (this.gameState === 'game_over') {
        this.restartGame();
        return;
      }

      this.stats = { squat: 0, jump: 0, swing: 0 };
      if (this.actionIndicator) {
        this.actionIndicator.reset();
      }
      this.updateStatsDisplay();
      if (this.onResetActions) {
        this.onResetActions();
      }
    });

    // 空格键暂停/继续
    this.input.keyboard.on('keydown-SPACE', () => {
      if (this.gameState === 'playing') {
        this.pauseGame();
      } else if (this.gameState === 'paused') {
        this.resumeGame();
      }
    });

    // 点击解锁音频；游戏结束后点击重新开始
    this.input.on('pointerdown', () => {
      this.audio.unlock();
      if (this.gameState === 'game_over') {
        this.restartGame();
      }
    });
  }

  saveScore() {
    let savedGames = [];
    try {
      const raw = localStorage.getItem('fruitfit_games');
      savedGames = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(savedGames)) {
        savedGames = [];
      }
    } catch (error) {
      console.warn('读取历史成绩失败，已重置:', error);
      savedGames = [];
    }

    savedGames.push({
      score: this.score,
      stats: { ...this.stats },
      duration: GAME_CONFIG.roundDuration,
      timestamp: Date.now()
    });

    // 只保留最近 10 局
    if (savedGames.length > 10) {
      savedGames = savedGames.slice(-10);
    }

    try {
      localStorage.setItem('fruitfit_games', JSON.stringify(savedGames));
    } catch (error) {
      console.warn('保存历史成绩失败:', error);
    }

    return savedGames;
  }
}
