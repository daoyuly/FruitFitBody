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
    this.scene.add.particles(this.x, this.y, 'sparkle', {
      speed: { min: 50, max: 100 },
      scale: { start: 0.5, end: 0 },
      lifespan: 500,
      quantity: 10,
      tint: [0xff4444, 0xff8800, 0xffff00]
    });
    
    // 显示得分
    this.showScore();
    
    // 销毁
    this.destroy();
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
