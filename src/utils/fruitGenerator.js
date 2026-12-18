// 水果与粒子图片生成器 - 使用 Canvas 程序化生成，避免异步加载竞态
const FRUIT_COLORS = {
  apple: { main: '#ff4444', highlight: '#ff6666', shadow: '#cc0000' },
  orange: { main: '#ff8800', highlight: '#ffaa00', shadow: '#cc6600' },
  banana: { main: '#ffff00', highlight: '#ffff88', shadow: '#cccc00' },
  grape: { main: '#8800ff', highlight: '#aa44ff', shadow: '#6600cc' },
  watermelon: { main: '#00aa00', highlight: '#44cc44', shadow: '#006600' }
};

export class FruitGenerator {
  static fruits = ['apple', 'orange', 'banana', 'grape', 'watermelon'];

  static drawFruit(ctx, type, size) {
    const color = FRUIT_COLORS[type] || FRUIT_COLORS.apple;
    const radius = size / 2 - 4;

    // 绘制水果主体
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);

    const gradient = ctx.createRadialGradient(
      size / 3, size / 3, 0,
      size / 2, size / 2, size / 2
    );
    gradient.addColorStop(0, color.highlight);
    gradient.addColorStop(0.7, color.main);
    gradient.addColorStop(1, color.shadow);
    ctx.fillStyle = gradient;
    ctx.fill();

    // 高光
    ctx.beginPath();
    ctx.arc(size / 2 - 8, size / 2 - 8, size / 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();

    // 叶子（苹果）
    if (type === 'apple') {
      ctx.fillStyle = '#00aa00';
      ctx.beginPath();
      ctx.ellipse(size / 2, 8, 6, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  static createFruitCanvas(type = 'apple', size = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    this.drawFruit(ctx, type, size);
    return canvas;
  }

  static createAllFruitCanvases(size = 64) {
    const canvases = {};
    this.fruits.forEach((fruit) => {
      canvases[fruit] = this.createFruitCanvas(fruit, size);
    });
    return canvases;
  }

  // 粒子/拖尾使用的小光点纹理
  static createSparkleCanvas(size = 16) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const radius = size / 2;
    const gradient = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  static generateFruitImage(type = 'apple', size = 64) {
    return this.createFruitCanvas(type, size).toDataURL();
  }

  static generateAllFruits() {
    const images = {};
    this.fruits.forEach((fruit) => {
      images[fruit] = this.generateFruitImage(fruit, 64);
    });
    return images;
  }
}
