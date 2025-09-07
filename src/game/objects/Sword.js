import Phaser from 'phaser';

export class Sword extends Phaser.GameObjects.Graphics {
  constructor(scene) {
    super(scene);
    this.scene = scene;
    this.path = [];
    this.maxPathLength = 10;
    this.lineWidth = 4;
    this.color = 0xff0000;
    this.speedThreshold = 20;
    
    scene.add.existing(this);
  }
  
  updatePath(wristPosition) {
    if (!wristPosition) return;
    
    // 添加新点到路径
    this.path.push({
      x: wristPosition.x,
      y: wristPosition.y,
      time: Date.now()
    });
    
    // 限制路径长度
    if (this.path.length > this.maxPathLength) {
      this.path.shift();
    }
    
    // 计算速度
    if (this.path.length >= 2) {
      const last = this.path[this.path.length - 1];
      const prev = this.path[this.path.length - 2];
      const dx = last.x - prev.x;
      const dy = last.y - prev.y;
      const speed = Math.sqrt(dx * dx + dy * dy);
      
      // 根据速度调整颜色
      if (speed > this.speedThreshold) {
        this.color = 0x00ff00; // 绿色 - 快速移动
      } else {
        this.color = 0xff0000; // 红色 - 慢速移动
      }
    }
  }
  
  draw() {
    this.clear();
    
    if (this.path.length < 2) return;
    
    // 绘制刀线
    this.lineStyle(this.lineWidth, this.color, 0.8);
    this.beginPath();
    this.moveTo(this.path[0].x, this.path[0].y);
    
    for (let i = 1; i < this.path.length; i++) {
      this.lineTo(this.path[i].x, this.path[i].y);
    }
    
    this.strokePath();
    
    // 绘制刀尖
    if (this.path.length > 0) {
      const tip = this.path[this.path.length - 1];
      this.fillStyle(this.color, 0.8);
      this.fillCircle(tip.x, tip.y, 6);
    }
  }
  
  getCollisionLine() {
    if (this.path.length < 2) return null;
    
    const start = this.path[0];
    const end = this.path[this.path.length - 1];
    
    return new Phaser.Geom.Line(start.x, start.y, end.x, end.y);
  }
  
  checkCollision(fruit) {
    const line = this.getCollisionLine();
    if (!line) return false;
    
    // 检查水果是否与刀线相交
    const fruitBounds = fruit.getBounds();
    const distance = Phaser.Geom.Line.GetShortestDistance(line, fruitBounds);
    
    return distance < this.speedThreshold;
  }
  
  clearPath() {
    this.path = [];
    this.clear();
  }
}
