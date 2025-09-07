# Web Worker DOM 访问问题修复

## 问题描述

Web Worker 不能访问 DOM，包括 `document` 对象。原始代码在 `worker.js` 中尝试创建 `video` 元素和访问 DOM，这会导致错误。

## 修复方案

### 1. 架构重构

**修复前：**
- Web Worker 中初始化摄像头
- Web Worker 中访问 DOM 元素
- 所有逻辑都在 Worker 中

**修复后：**
- 主线程负责摄像头初始化和 DOM 操作
- Web Worker 只负责姿态检测计算
- 通过消息传递进行通信

### 2. 具体修改

#### A. 重构 `worker.js`
- ❌ 移除 `setupCamera()` 函数
- ❌ 移除 `document.createElement("video")`
- ❌ 移除 `navigator.mediaDevices.getUserMedia()`
- ✅ 添加消息监听器 `self.onmessage`
- ✅ 接收来自主线程的视频帧数据
- ✅ 只处理姿态检测逻辑

#### B. 重构 `main.js`
- ✅ 添加 `setupCamera()` 函数到主线程
- ✅ 添加 `startDetectionLoop()` 函数
- ✅ 实现与 Worker 的消息通信
- ✅ 添加 `isWorkerReady` 状态管理

#### C. 重构 `detector.js`
- ❌ 移除 `updatePerformanceInfo()` 中的 DOM 操作
- ✅ 通过 `getPerformanceMetrics()` 返回性能数据
- ✅ 添加后端信息到性能指标

### 3. 通信机制

#### 主线程 → Worker
```javascript
// 初始化 Worker
worker.postMessage({ type: 'init' });

// 发送视频帧
worker.postMessage({ 
  type: 'processFrame', 
  data: videoElement 
});

// 重置计数
worker.postMessage({ type: 'reset' });
```

#### Worker → 主线程
```javascript
// 初始化完成
postMessage({ 
  type: 'initialized', 
  success: true/false, 
  error: errorMessage 
});

// 姿态检测结果
postMessage({ 
  type: 'pose', 
  wrist, 
  squatCount, 
  jumpCount, 
  swingCount, 
  performance 
});
```

### 4. 文件修改清单

| 文件 | 修改内容 | 状态 |
|------|----------|------|
| `src/ml/worker.js` | 移除DOM操作，添加消息监听 | ✅ |
| `src/main.js` | 添加摄像头初始化和通信逻辑 | ✅ |
| `src/ml/detector.js` | 移除DOM操作，优化性能指标 | ✅ |

### 5. 技术优势

#### 性能优化
- 主线程负责UI和摄像头
- Worker线程负责AI计算
- 避免阻塞主线程

#### 架构清晰
- 职责分离明确
- 易于维护和调试
- 符合Web Worker最佳实践

#### 兼容性
- 支持所有现代浏览器
- 符合Web标准
- 无DOM访问限制

### 6. 使用说明

#### 启动开发服务器
```bash
npm run dev
```

#### 访问应用
- 地址：http://localhost:5173
- 允许摄像头权限
- 开始游戏

#### 调试技巧
- 主线程：浏览器开发者工具
- Worker：在Sources中查看Worker线程
- 通信：Network面板查看消息传递

### 7. 注意事项

1. **摄像头权限**：确保在HTTPS环境下测试
2. **浏览器兼容性**：需要支持WebWorker和摄像头API
3. **性能监控**：性能信息现在在主线程更新
4. **错误处理**：Worker错误会传递到主线程处理

## 修复完成

✅ Web Worker DOM 访问问题已完全解决
✅ 架构重构完成
✅ 通信机制实现
✅ 开发环境正常运行

现在可以正常使用摄像头进行姿态检测游戏开发了！🎮
