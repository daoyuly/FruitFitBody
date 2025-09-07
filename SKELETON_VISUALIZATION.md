# 骨架图显示优化

## 目标效果

根据用户提供的图像，优化骨架图显示效果，使其呈现：
- 黄橙色的关键点（关节）
- 白色的连接线（骨骼）
- 清晰的身体轮廓
- 类似专业姿态估计软件的视觉效果

## 优化内容

### 1. 颜色方案优化

**关键点颜色**:
```javascript
// 统一使用黄橙色 (#ffa500)，类似图像效果
this.keypointColors = {
  nose: 0xffa500,
  left_eye: 0xffa500,
  right_eye: 0xffa500,
  // ... 所有关键点使用相同颜色
};
```

**连接线颜色**:
```javascript
// 使用白色粗线，增强对比度
this.lineStyle(5, 0xffffff, 0.95);
```

### 2. 骨架连接优化

**更完整的骨架结构**:
```javascript
this.skeletonConnections = [
  // 头部和颈部
  ['nose', 'left_eye'],
  ['nose', 'right_eye'],
  ['left_eye', 'left_ear'],
  ['right_eye', 'right_ear'],
  ['left_ear', 'left_shoulder'],
  ['right_ear', 'right_shoulder'],
  
  // 躯干 - 形成矩形框架
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  
  // 手臂和腿部连接
  // ...
];
```

### 3. 视觉效果增强

**关键点绘制**:
- 根据置信度调整大小：`size = Math.max(6, kp.score * 12)`
- 根据置信度调整透明度：`alpha = Math.max(0.8, kp.score * 1.2)`
- 添加白色外圈增强对比度

**连接线绘制**:
- 使用5像素粗线
- 高透明度 (0.95) 确保清晰可见
- 白色线条与背景形成良好对比

### 4. 调试功能

**测试骨架显示**:
```javascript
drawTestSkeleton() {
  // 绘制预设的测试骨架
  // 用于验证显示效果
}
```

**调试按钮**:
- "测试骨架显示" - 显示预设骨架
- "测试姿态检测" - 手动触发检测

## 技术实现

### 1. 绘制流程

```javascript
draw() {
  this.clear();
  
  // 1. 创建关键点映射
  const keypointMap = {};
  keypoints.forEach(kp => {
    if (kp.name && kp.score > 0.2) {
      keypointMap[kp.name] = {
        x: kp.x, y: kp.y, score: kp.score
      };
    }
  });
  
  // 2. 绘制连接线
  this.lineStyle(5, 0xffffff, 0.95);
  this.skeletonConnections.forEach(([start, end]) => {
    if (keypointMap[start] && keypointMap[end]) {
      this.beginPath();
      this.moveTo(keypointMap[start].x, keypointMap[start].y);
      this.lineTo(keypointMap[end].x, keypointMap[end].y);
      this.strokePath();
    }
  });
  
  // 3. 绘制关键点
  Object.keys(keypointMap).forEach(keypointName => {
    const kp = keypointMap[keypointName];
    const size = Math.max(6, kp.score * 12);
    const alpha = Math.max(0.8, kp.score * 1.2);
    
    this.fillStyle(0xffa500, alpha);
    this.fillCircle(kp.x, kp.y, size);
    
    this.lineStyle(2, 0xffffff, 0.9);
    this.strokeCircle(kp.x, kp.y, size);
  });
}
```

### 2. 性能优化

**置信度阈值调整**:
- 降低到0.2以显示更多关键点
- 保持较高的可见性阈值

**绘制优化**:
- 减少不必要的重绘
- 优化线条和圆形的绘制顺序

### 3. 调试功能

**实时状态监控**:
- 视频状态显示
- 检测器状态显示
- 动作计数实时更新

**测试功能**:
- 手动触发姿态检测
- 显示测试骨架
- 控制台详细日志

## 使用方法

### 1. 启动游戏
```bash
npm run dev
```

### 2. 访问游戏
http://localhost:5173

### 3. 测试骨架显示
1. 点击左上角"测试骨架显示"按钮
2. 查看游戏区域是否显示黄橙色骨架
3. 验证骨架连接是否正确

### 4. 实时姿态检测
1. 允许摄像头权限
2. 确保右上角显示摄像头画面
3. 在摄像头前做动作
4. 观察骨架图实时跟随

## 视觉效果对比

### 优化前
- 多种颜色关键点
- 较细的连接线
- 简单的骨架结构

### 优化后
- 统一的黄橙色关键点
- 粗白色连接线
- 完整的身体骨架
- 类似专业软件的视觉效果

## 技术特点

### 1. 高对比度
- 白色线条在深色背景上清晰可见
- 黄橙色关键点突出显示

### 2. 动态调整
- 根据置信度调整关键点大小
- 根据置信度调整透明度

### 3. 完整骨架
- 包含头部、躯干、四肢
- 形成完整的身体轮廓

### 4. 实时更新
- 跟随摄像头检测结果
- 流畅的动画效果

## 故障排除

### 1. 骨架不显示
- 检查调试面板状态
- 点击"测试骨架显示"按钮
- 查看控制台错误信息

### 2. 骨架不准确
- 确保光线充足
- 调整身体位置
- 检查摄像头角度

### 3. 性能问题
- 降低检测频率
- 调整置信度阈值
- 检查设备性能

## 完成状态

✅ 颜色方案优化
✅ 骨架连接优化
✅ 视觉效果增强
✅ 调试功能添加
✅ 测试功能实现

现在骨架图显示效果已经优化，应该能够呈现类似图像中的专业视觉效果！🎯
