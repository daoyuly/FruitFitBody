# 姿态检测错误修复

## 问题描述

```
detector.js:101 姿态估计失败: TypeError: Cannot read properties of null (reading 'yMin')
```

这个错误通常发生在以下情况：
1. 视频元素未完全准备好
2. TensorFlow.js 模型未正确初始化
3. 姿态检测器在视频数据无效时被调用

## 修复方案

### 1. 视频准备检查

**修复前：**
```javascript
export async function estimatePose(video, prevWrist) {
  if (!detector) return null;
  const poses = await detector.estimatePoses(video);
  // ...
}
```

**修复后：**
```javascript
export async function estimatePose(video, prevWrist) {
  if (!detector) return null;
  
  // 检查视频元素是否准备好
  if (!video || video.readyState < 2) {
    return null;
  }
  
  const poses = await detector.estimatePoses(video);
  // ...
}
```

### 2. 数据验证增强

**添加空值检查：**
```javascript
if (poses && poses.length > 0) {
  const pose = poses[0];
  if (!pose || !pose.keypoints) {
    return null;
  }
  // ...
}
```

### 3. 错误恢复机制

**自动重新初始化：**
```javascript
catch (error) {
  console.error('姿态估计失败:', error);
  // 如果是模型相关错误，尝试重新初始化
  if (error.message && error.message.includes('yMin')) {
    console.warn('检测到模型错误，尝试重新初始化...');
    try {
      await initDetector();
    } catch (reinitError) {
      console.error('重新初始化失败:', reinitError);
    }
  }
}
```

### 4. 初始化改进

**确保 TensorFlow.js 就绪：**
```javascript
export async function initDetector() {
  try {
    // 确保TensorFlow.js已加载
    if (typeof tf === 'undefined') {
      throw new Error('TensorFlow.js 未加载');
    }
    
    // 等待TensorFlow.js完全就绪
    await tf.ready();
    
    // 创建检测器
    detector = await posedetection.createDetector(/*...*/);
  } catch (error) {
    console.error('检测器初始化失败:', error);
    detector = null;
    throw error;
  }
}
```

### 5. 主线程延迟初始化

**等待视频稳定：**
```javascript
async initDetector() {
  try {
    // 等待视频完全加载
    if (this.video && this.video.readyState < 2) {
      await new Promise((resolve) => {
        this.video.onloadedmetadata = resolve;
      });
    }
    
    // 等待一小段时间确保视频稳定
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await initDetector();
    // ...
  }
}
```

## 技术细节

### 视频状态检查

| readyState | 状态 | 描述 |
|------------|------|------|
| 0 | HAVE_NOTHING | 没有关于媒体资源的信息 |
| 1 | HAVE_METADATA | 已获取元数据 |
| 2 | HAVE_CURRENT_DATA | 当前播放位置有数据 |
| 3 | HAVE_FUTURE_DATA | 有足够数据开始播放 |
| 4 | HAVE_ENOUGH_DATA | 有足够数据播放到结束 |

### 错误处理策略

1. **预防性检查**: 在调用前检查所有必要条件
2. **优雅降级**: 错误时返回 null 而不是崩溃
3. **自动恢复**: 检测到特定错误时尝试重新初始化
4. **用户反馈**: 显示有意义的错误信息

### 性能优化

1. **减少无效调用**: 只在视频准备好时进行检测
2. **错误隔离**: 单个帧的错误不影响整体流程
3. **资源管理**: 正确清理和重新初始化资源

## 测试建议

### 1. 正常流程测试
- 摄像头权限正常授予
- 视频正常加载和播放
- 姿态检测正常工作

### 2. 错误场景测试
- 摄像头权限被拒绝
- 网络连接不稳定
- 设备性能不足

### 3. 边界条件测试
- 视频分辨率变化
- 浏览器标签页切换
- 设备旋转

## 监控指标

### 1. 错误率监控
```javascript
let errorCount = 0;
let totalFrames = 0;

// 在 estimatePose 中
totalFrames++;
if (error) {
  errorCount++;
  console.log(`错误率: ${(errorCount/totalFrames*100).toFixed(2)}%`);
}
```

### 2. 性能监控
```javascript
const startTime = performance.now();
// ... 检测逻辑
const endTime = performance.now();
console.log(`检测耗时: ${endTime - startTime}ms`);
```

## 修复完成

✅ 视频准备状态检查
✅ 数据验证增强
✅ 错误恢复机制
✅ 初始化改进
✅ 延迟初始化机制

现在姿态检测应该更加稳定和可靠了！🎯
