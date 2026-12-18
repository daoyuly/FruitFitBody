import Phaser from 'phaser';
import { GAME_CONFIG } from '../../config.js';

export class Fruit extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, fruitType = 'apple') {
    super(scene, x, y, fruitType);

    this.fruitType = fruitType;
    this.points = this.getPoints();
    this.sliced = false;

    // 添加到场景和物理世界
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // 设置物理属性（不参与世界边界反弹，由 update 负责离屏回收）
    this.setBounce(GAME_CONFIG.fruit.bounce);
    this.setCollideWorldBounds(false);
    this.setVelocity(
      Phaser.Math.Between(...GAME_CONFIG.fruit.velocityRange.x),
      Phaser.Math.Between(...GAME_CONFIG.fruit.velocityRange.y)
    );
    this.setAngularVelocity(Phaser.Math.Between(-200, 200));

    // 生命周期
    this.lifeTime = GAME_CONFIG.fruit.lifeTime;
    this.age = 0;

    this.createTrail();
  }

  getPoints() {
    const pointsMap = {
      apple: 10,
      orange: 15,
      banana: 20,
      grape: 25,
      watermelon: 30
    };
    return pointsMap[this.fruitType] || 10;
  }

  createTrail() {
    this.trail = this.scene.add.particles(this.x, this.y, 'sparkle', {
      speed: { min: 20, max: 40 },
      scale: { start: 0.3, end: 0 },
      alpha: { start: 0.6, end: 0 },
      lifespan: 300,
      quantity: 1,
      frequency: 50,
      blendMode: 'ADD'
    });
    this.trail.startFollow(this);
  }

  update(time, delta) {
    if (!this.active || this.sliced || !this.scene) {return;}

    // 使用游戏帧时间累计存活时长，避免低帧率时被真实时间过早回收
    this.age += delta || 0;
    if (this.age > this.lifeTime) {
      this.destroy();
      return;
    }
    if (this.y > this.scene.cameras.main.height + 100) {
      this.destroy();
    }
  }

  onCut() {
    if (this.sliced) {return;}

    this.sliced = true;
    if (this.body) {
      this.body.enable = false;
    }
    if (this.trail) {
      this.trail.destroy();
      this.trail = null;
    }

    // 播放切片音效（安全降级，不依赖 Phaser 音频缓存）
    if (this.scene.audio) {
      this.scene.audio.play('slice');
    }

    const cutX = this.x;
    const cutY = this.y;

    this.createSliceEffect(cutX, cutY);
    this.createFruitSlices(cutX, cutY);
    this.showScore(cutX, cutY);

    // 隐藏原水果，保留切片动画；稍后销毁自身
    this.setVisible(false);
    this.scene.time.delayedCall(800, () => {
      if (this.scene) {
        this.destroy();
      }
    });
  }

  createSliceEffect(x, y) {
    // 彩色爆发粒子：一次性发射后销毁发射器
    const burst = this.scene.add.particles(0, 0, 'sparkle', {
      speed: { min: 50, max: 150 },
      scale: { start: 0.8, end: 0 },
      lifespan: 800,
      tint: [0xff4444, 0xff8800, 0xffff00, 0x00ff00],
      blendMode: 'ADD',
      emitting: false
    });
    burst.explode(15, x, y);
    this.scene.time.delayedCall(900, () => burst.destroy());

    // 果汁飞溅
    const juice = this.scene.add.particles(0, 0, 'sparkle', {
      speed: { min: 30, max: 80 },
      scale: { start: 0.3, end: 0 },
      lifespan: 600,
      tint: this.getFruitColor(),
      alpha: { start: 0.8, end: 0 },
      blendMode: 'ADD',
      emitting: false
    });
    juice.explode(8, x, y);
    this.scene.time.delayedCall(700, () => juice.destroy());

    this.createFlashEffect(x, y);
  }

  createFruitSlices(x, y) {
    const slice1 = this.scene.add.image(x - 15, y, this.fruitType);
    const slice2 = this.scene.add.image(x + 15, y, this.fruitType);

    [slice1, slice2].forEach((slice, index) => {
      slice.setScale(0.5);
      slice.setTint(this.getFruitColor());
      slice.setAlpha(0.8);

      const angle = index === 0 ? -45 : 45;
      const velocity = 200;
      const vx = Math.cos(Phaser.Math.DegToRad(angle)) * velocity;
      const vy = Math.sin(Phaser.Math.DegToRad(angle)) * velocity;

      this.scene.tweens.add({
        targets: slice,
        x: slice.x + vx * 0.5,
        y: slice.y + vy * 0.5,
        rotation: Phaser.Math.DegToRad(angle * 2),
        alpha: 0,
        scale: 0.2,
        duration: 800,
        ease: 'Power2',
        onComplete: () => slice.destroy()
      });
    });
  }

  createFlashEffect(x, y) {
    const flash = this.scene.add.circle(x, y, 1, 0xffffff, 0.8);

    this.scene.tweens.add({
      targets: flash,
      radius: 50,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => flash.destroy()
    });
  }

  getFruitColor() {
    const colorMap = {
      apple: 0xff4444,
      orange: 0xff8800,
      banana: 0xffff00,
      grape: 0x8800ff,
      watermelon: 0x00ff00
    };
    return colorMap[this.fruitType] || 0xff4444;
  }

  showScore(x, y) {
    const scoreText = this.scene.add.text(x, y, `+${this.points}`, {
      fontSize: '24px',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    this.scene.tweens.add({
      targets: scoreText,
      y: y - 50,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => scoreText.destroy()
    });
  }

  destroy(fromScene) {
    if (this.trail) {
      this.trail.destroy();
      this.trail = null;
    }
    super.destroy(fromScene);
  }
}
