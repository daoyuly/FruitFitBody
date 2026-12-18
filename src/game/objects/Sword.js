import Phaser from 'phaser';
import { GAME_CONFIG } from '../../config.js';

export class Sword extends Phaser.GameObjects.Graphics {
  constructor(scene) {
    super(scene);

    this.path = [];
    this.maxPathLength = GAME_CONFIG.sword.maxPathLength;
    this.maxPointAge = GAME_CONFIG.sword.maxPointAge;
    this.lineWidth = GAME_CONFIG.sword.lineWidth;
    this.color = GAME_CONFIG.sword.color;
    this.fastColor = GAME_CONFIG.sword.fastColor;
    this.minSpeed = GAME_CONFIG.sword.minSpeed;

    scene.add.existing(this);
  }

  updatePath(wristPosition, timestamp = performance.now()) {
    this.prune(timestamp);

    if (!wristPosition) {return;}

    const last = this.path[this.path.length - 1];
    if (last && last.x === wristPosition.x && last.y === wristPosition.y) {
      // 位置未变化时不重复添加点
      return;
    }

    this.path.push({
      x: wristPosition.x,
      y: wristPosition.y,
      time: timestamp
    });

    while (this.path.length > this.maxPathLength) {
      this.path.shift();
    }
  }

  prune(now = performance.now()) {
    while (this.path.length > 0 && now - this.path[0].time > this.maxPointAge) {
      this.path.shift();
    }
  }

  getSegmentSpeed(a, b) {
    const dt = (b.time - a.time) / 1000;
    if (dt <= 0) {return 0;}
    return Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) / dt;
  }

  draw() {
    this.prune();
    this.clear();

    if (this.path.length < 2) {return;}

    let lastColor = this.color;
    for (let i = 1; i < this.path.length; i++) {
      const a = this.path[i - 1];
      const b = this.path[i];
      const speed = this.getSegmentSpeed(a, b);
      lastColor = speed >= this.minSpeed ? this.fastColor : this.color;

      this.lineStyle(this.lineWidth, lastColor, 0.85);
      this.beginPath();
      this.moveTo(a.x, a.y);
      this.lineTo(b.x, b.y);
      this.strokePath();
    }

    const tip = this.path[this.path.length - 1];
    this.fillStyle(lastColor, 0.85);
    this.fillCircle(tip.x, tip.y, 6);
  }

  checkCollision(fruit) {
    this.prune();
    if (this.path.length < 2) {return false;}

    const bounds = fruit.getBounds();

    for (let i = 1; i < this.path.length; i++) {
      const a = this.path[i - 1];
      const b = this.path[i];

      // 只有足够快的刀线才能切割，慢速/静止轨迹不触发
      if (this.getSegmentSpeed(a, b) < this.minSpeed) {continue;}

      const line = new Phaser.Geom.Line(a.x, a.y, b.x, b.y);
      if (Phaser.Geom.Intersects.LineToRectangle(line, bounds)) {
        return true;
      }
    }

    return false;
  }

  clearPath() {
    this.path = [];
    this.clear();
  }
}
