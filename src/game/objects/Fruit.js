import Phaser from 'phaser';

export class Fruit extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, fruitType = 'apple') {
    super(scene, x, y, fruitType);
    
    this.scene = scene;
    this.fruitType = fruitType;
    this.points = this.getPoints();
    
    // 添加到场景和物理世界
    scene.add.existing(this);
    scene.physics.add.existing(this);
    
    // 设置物理属性
    this.setBounce(0.6);
    this.setCollideWorldBounds(true);
    this.setVelocity(
      Phaser.Math.Between(-100, 100),
      Phaser.Math.Between(-400, -300)
    );
    
    // 设置随机旋转
    this.setAngularVelocity(Phaser.Math.Between(-200, 200));
    
    // 设置生命周期
    this.lifeTime = 5000; // 5秒后自动销毁
    this.startTime = Date.now();
    
    // 添加粒子效果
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
    // 创建拖尾效果
    this.trail = this.scene.add.particles(this.x, this.y, 'sparkle', {
      speed: { min: 20, max: 40 },
      scale: { start: 0.3, end: 0 },
      lifespan: 300,
      quantity: 1,
      frequency: 50
    });
    
    this.trail.startFollow(this);
  }
  
  update() {
    // 检查生命周期
    if (Date.now() - this.startTime > this.lifeTime) {
      this.destroy();
    }
    
    // 如果掉出屏幕底部，销毁
    if (this.y > this.scene.cameras.main.height + 100) {
      this.destroy();
    }
  }
  
  onCut() {
    // 被切割时的效果
    this.scene.sound.play('slice', { volume: 0.5 });
    
    // 创建切割粒子效果
    this.createSliceEffect();
    
    // 创建水果切片
    this.createFruitSlices();
    
    // 显示得分
    this.showScore();
    
    // 延迟销毁以显示动画
    this.scene.time.delayedCall(1000, () => {
      this.destroy();
    });
  }
  
  createSliceEffect() {
    // 主要切割粒子效果
    this.scene.add.particles(this.x, this.y, 'sparkle', {
      speed: { min: 50, max: 150 },
      scale: { start: 0.8, end: 0 },
      lifespan: 800,
      quantity: 15,
      tint: [0xff4444, 0xff8800, 0xffff00, 0x00ff00],
      emitZone: { type: 'edge', source: new Phaser.Geom.Circle(0, 0, 30), quantity: 15 }
    });
    
    // 果汁飞溅效果
    this.scene.add.particles(this.x, this.y, 'sparkle', {
      speed: { min: 30, max: 80 },
      scale: { start: 0.3, end: 0 },
      lifespan: 600,
      quantity: 8,
      tint: this.getFruitColor(),
      alpha: { start: 0.8, end: 0 },
      emitZone: { type: 'edge', source: new Phaser.Geom.Circle(0, 0, 20), quantity: 8 }
    });
    
    // 闪光效果
    this.createFlashEffect();
  }
  
  createFruitSlices() {
    // 创建两个水果切片
    const slice1 = this.scene.add.image(this.x - 15, this.y, this.fruitType);
    const slice2 = this.scene.add.image(this.x + 15, this.y, this.fruitType);
    
    // 设置切片属性
    [slice1, slice2].forEach((slice, index) => {
      slice.setScale(0.5);
      slice.setTint(this.getFruitColor());
      slice.setAlpha(0.8);
      
      // 切片飞散动画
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
  
  createFlashEffect() {
    // 创建闪光圆圈
    const flash = this.scene.add.circle(this.x, this.y, 0, 0xffffff, 0.8);
    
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
  
  showScore() {
    const scoreText = this.scene.add.text(this.x, this.y, `+${this.points}`, {
      fontSize: '24px',
      fill: '#ffff00',
      stroke: '#000000',
      strokeThickness: 2
    });
    
    scoreText.setOrigin(0.5);
    
    // 动画效果
    this.scene.tweens.add({
      targets: scoreText,
      y: this.y - 50,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => scoreText.destroy()
    });
  }
  
  destroy() {
    if (this.trail) {
      this.trail.destroy();
    }
    super.destroy();
  }
}
