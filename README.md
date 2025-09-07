# 工程级 README (草案)

本 README 面向开发者，包含依赖清单、安装步骤、运行说明、开发规范与架构说明。可直接作为仓库初始文档。

---

## 项目名称

**FruitFit** – 浏览器端全身动作切水果健身游戏

---

## 功能概述

* 摄像头捕捉 → MoveNet (TensorFlow\.js) → 动作检测
* 刀线映射到 Phaser 游戏（Fruit Ninja 克隆改造）
* WebGPU 优先，WebGL/WASM 回退
* MVP:

  * 切水果主玩法
  * 简单训练模式（蹲/跳/挥臂计数）
  * 分数与历史统计

---

## 技术栈

* **游戏引擎**: Phaser 3
* **机器学习**: TensorFlow\.js

  * `@tensorflow-models/pose-detection` (MoveNet Lightning/Thunder)
  * `@tensorflow/tfjs`, `@tensorflow/tfjs-backend-webgpu`, `@tensorflow/tfjs-backend-webgl`, `@tensorflow/tfjs-backend-wasm`
* **动作扩展 (可选)**: MediaPipe Holistic / Hands
* **打包**: Vite / Parcel (快速开发)
* **并行处理**: WebWorker 运行推理

---

## 环境要求

* Node.js >= 18
* 浏览器: Chrome 113+, Edge 113+, Safari 17+ (支持 WebGPU 或至少 WebGL)
* 摄像头 (推荐 720p)

---

## 依赖清单

**核心依赖**

```json
{
  "dependencies": {
    "phaser": "^3.70.0",
    "@tensorflow/tfjs": "^4.16.0",
    "@tensorflow/tfjs-backend-webgpu": "^4.16.0",
    "@tensorflow/tfjs-backend-webgl": "^4.16.0",
    "@tensorflow/tfjs-backend-wasm": "^4.16.0",
    "@tensorflow-models/pose-detection": "^3.0.0"
  },
  "devDependencies": {
    "vite": "^5.0.0"
  }
}
```

---

## 安装与运行

```bash
# 克隆仓库
git clone https://github.com/your-org/fruitfit.git
cd fruitfit

# 安装依赖
npm install

# 开发模式运行
npm run dev

# 构建生产包
npm run build
```

---

## NPM 脚本

在 `package.json` 中添加：

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview"
}
```

---

## 文件结构

```
fruitfit/
├─ public/              # 静态文件 (index.html, icons)
├─ src/
│  ├─ game/             # Phaser 游戏逻辑
│  │  ├─ scenes/        # 游戏场景
│  │  └─ objects/       # 游戏对象
│  ├─ ml/               # 动作检测相关
│  │  ├─ detector.js    # MoveNet 封装
│  │  └─ worker.js      # WebWorker 推理
│  ├─ utils/            # 工具函数
│  ├─ main.js           # 入口文件
│  └─ config.js         # 配置
├─ package.json
└─ vite.config.js
```

---

## 开发规范

* **性能优先**: 推理必须在 WebWorker 中运行
* **可扩展性**: 刀线逻辑模块化，可替换输入源（鼠标、VR 控制器、姿态模型）
* **隐私保护**: 视频流默认不上传，元数据最小化

---

## 开发里程碑

* **阶段 1 (原型)**

  * 集成 MoveNet Lightning (tfjs)
  * 替换 Phaser Fruit Ninja 克隆输入 → 手腕轨迹 → 刀线
* **阶段 2 (训练模式)**

  * 加入蹲/跳/挥臂计数
  * 简单分数与历史保存 (localStorage)
* **阶段 3 (优化)**

  * WebGPU 优先，WebGL/WASM 回退
  * UI 美化 + 音效/粒子特效

---

## 未来扩展

* 多人在线模式（WebRTC）
* 手指识别技能 (MediaPipe Hands)
* 订阅课程与商业化接口

