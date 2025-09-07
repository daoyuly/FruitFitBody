# 概要

在浏览器端用摄像头实现全身动作驱动的“切水果”游戏。客户端本地推理，低延迟、高反馈；兼顾娱乐与有氧/力量训练效果。目标设备：现代笔记本与手机浏览器（降级支持）。([TensorFlow][1], [npm][2])

# 目标与成功指标

* 延迟：输入到视觉反馈 < 120 ms。
* 帧率：模型推理 >= 20 FPS（多数桌面/手机在 WebGPU/WebGL 下可达 30+ FPS）。([TensorFlow][1])
* 动作识别：挥臂/切线触发准确率 >= 90%（典型室内光照）。
* 用户留存：7 天次日活 >= 20%（商业目标）。

# MVP 功能（最小可交付）

1. 摄像头接入 + 一键校准引导。
2. MoveNet Lightning（浏览器 tfjs）实时关键点检测用于刀线映射与切割触发。([TensorFlow][1])
3. Phaser 3 的 Fruit-Ninja 基底改造（鼠标/触摸替换为身体驱动刀线）。推荐参考开源克隆。([GitHub][3])
4. 基本训练模式：蹲/跳/挥臂计数与每局动作评分。
5. 性能回退策略：WebGPU -> WebGL -> WASM。([npm][2], [TensorFlow][4])

# 技术栈（首选与备选）

* 前端框架：原生 ESModules + Phaser 3。([GitHub][5])
* 模型推理：TensorFlow\.js（tfjs） + @tensorflow/tfjs-backend-webgpu（优先）/webgl/wasm 回退。([npm][2], [TensorFlow][4])
* 姿态模型：MoveNet（Lightning 用于低延迟，Thunder 用于高精度设备）。([TensorFlow][1])
* 精细手部或全身扩展：MediaPipe Pose/Holistic（需要手指/面部/更高码位时）。([Google AI for Developers][6])
* 并发架构：WebWorker 运行模型推理；主线程渲染 Phaser；SharedArrayBuffer 或 postMessage 同步简单状态。
* 后端（可选）：Node.js + Postgres 做账号、排行榜、分析。敏感影像默认不上传。

# 动作检测与游戏映射（实现要点）

* 采样与预处理：640×480 视频帧，按需降采样并做归一化。
* 刀线映射：用手腕坐标的短时轨迹（差分）计算刀线位置、方向与速度。当速度超过阈值并且轨迹与果实碰撞盒相交即触发切割。多帧滑动窗口做去噪。([TensorFlow][1])
* 全身动作判定：用髋/膝/踝高度与角度检测蹲、跳、弯腰等；单独短时序分类器（轻量 MLP / 1D-CNN）在关键点序列上运行以识别组合动作并给训练分数。
* 低性能设备策略：切换到 Lightning，降低模型输入分辨率，降低渲染特效。([TensorFlow][1])

# 架构图（文字版）

浏览器 Camera -> Preprocess -> WebWorker(tfjs MoveNet / MediaPipe) -> Postprocess (刀线/动作判定) -> 主线程 (Phaser 渲染 + 音效 + UI) -> 本地存储/后端同步（仅元数据）。

# 性能优化清单

1. 使用 WebGPU 后端优先（若可用）。([npm][2])
2. 在 WebWorker 里做模型推理避免阻塞主线程。
3. 限制模型输入分辨率。
4. 动作判定做稀疏更新（例如 30 Hz 推理，60 Hz 渲染），用插值平滑刀线。
5. 只在需要时并行运行 MediaPipe Hands（否则禁用以节省资源）。([Google AI for Developers][6])

# 隐私与合规

* 默认本地推理与本地数据存储。
* 若上传仅发送极简元数据：动作计数、分数、时长。视频或关键点流仅在用户显式同意下上传并加密传输。
* 明确告知摄像头权限与数据用途。

# 商业化路径（优先级）

1. 免费基础+订阅高级训练课程（推荐、进度追踪、教练录像解读）。
2. 皮肤/特效内购。
3. B2B 授权 SDK（健身房、学校、康复机构）。

# 风险与缓解（速览）

* 识别失败因光照/遮挡：实时提示并提供重新校准。
* 不同浏览器/设备的 WebGPU 支持不一致：实现完整后备路径并在首屏检测设备能力。([npm][2], [TensorFlow][4])

# 开发里程碑（迭代式）

**第0周（准备）**

* 建仓库，选择 Phaser Fruit-Ninja 克隆作为基底。([GitHub][3])
* 确认 tfjs 与 webgpu 包版本。([npm][2])

**第1周（原型）**

* 集成摄像头+MoveNet Lightning（在 WebWorker 中）。([TensorFlow][1])
* 将刀线数据通过 postMessage 传回主线程并在 Phaser 中画出“虚拟刀线”。

**第2周（游戏逻辑）**

* 用刀线判定果实切割，添加特效与得分。
* 性能调优（WebGPU/WebGL 回退、分辨率切换）。([npm][2], [TensorFlow][4])

**第3周（训练模式）**

* 增加动作计数、评分、局后统计。
* 做 10-20 人内部测试并记录失败用例。

# 可交付物（MVP）

* README + 可运行原型（静态页面），包含摄像头权限、MoveNet 集成、Phaser 游戏改造。
* 性能检测页（显示 backend、FPS、推理时延）。
* 简单后台（可选）用于排行榜与账号。

# 关键参考（立即可用）

* MoveNet 官方与 TF Hub 说明。([TensorFlow][1])
* TensorFlow\.js 平台与 WebGPU backend 包。([npm][2], [TensorFlow][4])
* MediaPipe Holistic / JS 文档。([Google AI for Developers][6], [mediapipe.readthedocs.io][7])
* Phaser Fruit-Ninja 克隆示例。([GitHub][3])

[1]: https://www.tensorflow.org/hub/tutorials/movenet?utm_source=chatgpt.com "MoveNet: Ultra fast and accurate pose detection model."
[2]: https://www.npmjs.com/package/%40tensorflow/tfjs-backend-webgpu?utm_source=chatgpt.com "tensorflow/tfjs-backend-webgpu"
[3]: https://github.com/c-miles/samurai-slice?utm_source=chatgpt.com "c-miles/samurai-slice: A fruit ninja clone made with Phaser 3"
[4]: https://www.tensorflow.org/js/guide/platform_environment?utm_source=chatgpt.com "Platform and environment | TensorFlow.js"
[5]: https://github.com/asafmor/phaser-fruit-ninja?utm_source=chatgpt.com "A fruit ninja clone using Phaser.js games engine"
[6]: https://ai.google.dev/edge/mediapipe/solutions/vision/holistic_landmarker?utm_source=chatgpt.com "Holistic landmarks detection task guide | Google AI Edge"
[7]: https://mediapipe.readthedocs.io/en/latest/getting_started/javascript.html?utm_source=chatgpt.com "Ready-to-use JavaScript Solutions - MediaPipe"
