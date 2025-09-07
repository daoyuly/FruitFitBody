// 水果图片生成器 - 使用Canvas生成简单的水果图片
export class FruitGenerator {
  static generateFruitImage(type = 'apple', size = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // 根据类型生成不同颜色的水果
    const colors = {
      apple: { main: '#ff4444', highlight: '#ff6666', shadow: '#cc0000' },
      orange: { main: '#ff8800', highlight: '#ffaa00', shadow: '#cc6600' },
      banana: { main: '#ffff00', highlight: '#ffff88', shadow: '#cccc00' },
      grape: { main: '#8800ff', highlight: '#aa44ff', shadow: '#6600cc' },
      watermelon: { main: '#00aa00', highlight: '#44cc44', shadow: '#006600' }
    };
    
    const color = colors[type] || colors.apple;
    
    // 绘制水果主体
    ctx.beginPath();
    ctx.arc(size/2, size/2, size/2 - 4, 0, Math.PI * 2);
    
    // 渐变填充
    const gradient = ctx.createRadialGradient(size/3, size/3, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, color.highlight);
    gradient.addColorStop(0.7, color.main);
    gradient.addColorStop(1, color.shadow);
    
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // 添加高光
    ctx.beginPath();
    ctx.arc(size/2 - 8, size/2 - 8, size/6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();
    
    // 添加叶子（苹果）
    if (type === 'apple') {
      ctx.fillStyle = '#00aa00';
      ctx.beginPath();
      ctx.ellipse(size/2, 8, 6, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    
    return canvas.toDataURL();
  }
  
  static generateAllFruits() {
    const fruits = ['apple', 'orange', 'banana', 'grape', 'watermelon'];
    const images = {};
    
    fruits.forEach(fruit => {
      images[fruit] = this.generateFruitImage(fruit, 64);
    });
    
    return images;
  }
}
