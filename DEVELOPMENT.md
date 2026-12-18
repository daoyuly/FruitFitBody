# FruitFit 开发指南

## 环境要求

- Node.js >= 18.0.0
- 现代浏览器（支持 WebAssembly 和 WebGL2；Chrome / Edge 推荐）
- 摄像头设备

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
# 方式一：直接启动
npm run dev

# 方式二：使用开发脚本（推荐）
npm run dev:setup
```

### 3. 访问应用

开发服务器启动后，会自动打开浏览器访问 `http://localhost:5173`

## 开发脚本

| 命令 | 描述 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run dev:debug` | 启动调试模式开发服务器 |
| `npm run dev:setup` | 使用开发脚本启动（检查环境） |
| `npm run build` | 构建生产版本 |
| `npm run build:analyze` | 构建并分析包大小 |
| `npm run preview` | 预览生产构建 |
| `npm run clean` | 清理构建目录 |

## 项目结构

```
FruitFitBody/
├── public/
│   ├── mediapipe/wasm/      # MediaPipe WASM 运行时
│   └── models/              # Pose Landmarker 模型
├── src/
│   ├── main.js              # 应用入口
│   ├── config.js            # 游戏配置
│   ├── config.dev.js        # 开发环境配置
│   ├── game/                # 游戏逻辑
│   │   ├── objects/         # 游戏对象
│   │   └── scenes/          # 游戏场景
│   ├── ml/                  # 机器学习模块
│   │   ├── detector.js      # 姿态检测
│   │   └── actionTracker.js # 动作计数
│   └── utils/               # 工具函数
├── index.html               # HTML入口
├── vite.config.js           # Vite配置
└── package.json             # 项目配置
```

## 开发特性

### 热模块替换 (HMR)
- 支持JavaScript、CSS热重载
- 游戏场景和对象修改后自动刷新
- 配置文件修改需要手动刷新

### 代码分割
- Phaser游戏引擎独立打包
- MediaPipe Tasks Vision 独立打包
- 模型与 WASM 作为静态资源本地发布

### 性能优化
- 开发环境启用source map
- 生产环境自动压缩和优化
- 姿态推理支持 GPU（WebGL2）与 CPU 回退，可通过 `?delegate=cpu` 强制 CPU

## 调试技巧

### 1. 浏览器开发者工具
- 使用Console查看日志
- 使用Network监控资源加载
- 使用Performance分析帧率

### 2. 摄像头权限
- 确保浏览器允许摄像头访问
- 在HTTPS环境下测试（生产环境要求）

### 3. 性能监控
- 开发环境显示FPS和延迟信息
- 可在右上角查看性能指标

## 常见问题

### Q: 摄像头无法访问
A: 确保在HTTPS环境下运行，或使用localhost

### Q: 游戏卡顿
A: 尝试关闭其他占用 GPU 的标签页；如果 GPU 推理仍然很慢，可在地址后加 `?delegate=cpu` 切换到 CPU 推理

### Q: 构建失败
A: 检查Node.js版本，确保>=18.0.0

## 技术栈

- **构建工具**: Vite 4.5
- **游戏引擎**: Phaser 3.70
- **AI模型**: MediaPipe Pose Landmarker（full）
- **推理后端**: GPU（WebGL2）优先，CPU（WASM）回退
- **开发语言**: ES6+ Modules

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交更改
4. 发起Pull Request

## 许可证

MIT License
