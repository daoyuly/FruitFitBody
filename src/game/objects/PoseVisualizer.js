import Phaser from 'phaser';

export class PoseVisualizer extends Phaser.GameObjects.Graphics {
  constructor(scene) {
    super(scene);
    this.scene = scene;
    
    // 姿态关键点连接关系 - 更完整的骨架，类似图像效果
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
      
      // 左臂
      ['left_shoulder', 'left_elbow'],
      ['left_elbow', 'left_wrist'],
      
      // 右臂
      ['right_shoulder', 'right_elbow'],
      ['right_elbow', 'right_wrist'],
      
      // 左腿
      ['left_hip', 'left_knee'],
      ['left_knee', 'left_ankle'],
      
      // 右腿
      ['right_hip', 'right_knee'],
      ['right_knee', 'right_ankle']
    ];
    
    // 关键点颜色映射 - 统一使用黄橙色，类似图像中的效果
    this.keypointColors = {
      // 所有关键点使用黄橙色
      nose: 0xffa500,
      left_eye: 0xffa500,
      right_eye: 0xffa500,
      left_ear: 0xffa500,
      right_ear: 0xffa500,
      
      left_shoulder: 0xffa500,
      left_elbow: 0xffa500,
      left_wrist: 0xffa500,
      right_shoulder: 0xffa500,
      right_elbow: 0xffa500,
      right_wrist: 0xffa500,
      
      left_hip: 0xffa500,
      right_hip: 0xffa500,
      
      left_knee: 0xffa500,
      left_ankle: 0xffa500,
      right_knee: 0xffa500,
      right_ankle: 0xffa500
    };
    
    // 动作状态颜色
    this.actionColors = {
      squat: 0xff6600,    // 橙色
      jump: 0x00ff66,     // 青绿色
      swing: 0xff0066     // 粉红色
    };
    
    this.currentPose = null;
    this.currentActions = {};
    this.visible = true; // 默认可见
    
    scene.add.existing(this);
  }
  
  updatePose(pose) {
    this.currentPose = pose;
    console.log('更新姿态可视化:', pose);
    this.draw();
  }
  
  updateActions(actions) {
    this.currentActions = actions;
    this.draw();
  }
  
  draw() {
    this.clear();
    
    if (!this.currentPose) {
      return;
    }
    
    const { keypoints } = this.currentPose;
    if (!keypoints || keypoints.length === 0) {
      return;
    }
    
    // 创建关键点映射，降低置信度阈值以显示更多关键点
    const keypointMap = {};
    keypoints.forEach(kp => {
      if (kp.name && kp.score > 0.2) { // 降低置信度阈值
        keypointMap[kp.name] = {
          x: kp.x,
          y: kp.y,
          score: kp.score
        };
      }
    });
    
    // 绘制骨架连接线 - 使用白色粗线，类似图像效果
    this.lineStyle(5, 0xffffff, 0.95);
    this.skeletonConnections.forEach(([start, end]) => {
      if (keypointMap[start] && keypointMap[end]) {
        this.beginPath();
        this.moveTo(keypointMap[start].x, keypointMap[start].y);
        this.lineTo(keypointMap[end].x, keypointMap[end].y);
        this.strokePath();
      }
    });
    
    // 绘制关键点 - 黄橙色圆点，类似图像效果
    Object.keys(keypointMap).forEach(keypointName => {
      const kp = keypointMap[keypointName];
      const color = 0xffa500; // 统一使用黄橙色
      
      // 根据置信度调整大小和透明度
      const size = Math.max(6, kp.score * 12);
      const alpha = Math.max(0.8, kp.score * 1.2);
      
      // 绘制实心圆点
      this.fillStyle(color, alpha);
      this.fillCircle(kp.x, kp.y, size);
      
      // 绘制白色外圈，增强对比度
      this.lineStyle(2, 0xffffff, 0.9);
      this.strokeCircle(kp.x, kp.y, size);
    });
    
    // 绘制动作指示器
    this.drawActionIndicators(keypointMap);
  }
  
  drawActionIndicators(keypointMap) {
    const actionIndicators = [];
    
    // 蹲下指示器
    if (this.currentActions.squat && keypointMap.left_hip && keypointMap.right_hip) {
      const hipY = (keypointMap.left_hip.y + keypointMap.right_hip.y) / 2;
      actionIndicators.push({
        x: keypointMap.left_hip.x,
        y: hipY - 30,
        text: '蹲下',
        color: this.actionColors.squat
      });
    }
    
    // 跳跃指示器
    if (this.currentActions.jump && keypointMap.left_ankle && keypointMap.right_ankle) {
      const ankleY = (keypointMap.left_ankle.y + keypointMap.right_ankle.y) / 2;
      actionIndicators.push({
        x: keypointMap.left_ankle.x,
        y: ankleY - 30,
        text: '跳跃',
        color: this.actionColors.jump
      });
    }
    
    // 挥臂指示器
    if (this.currentActions.swing && keypointMap.right_wrist) {
      actionIndicators.push({
        x: keypointMap.right_wrist.x,
        y: keypointMap.right_wrist.y - 30,
        text: '挥臂',
        color: this.actionColors.swing
      });
    }
    
    // 绘制动作指示器
    actionIndicators.forEach(indicator => {
      // 绘制背景圆圈
      this.fillStyle(indicator.color, 0.3);
      this.fillCircle(indicator.x, indicator.y, 20);
      
      // 绘制边框
      this.lineStyle(2, indicator.color, 0.8);
      this.strokeCircle(indicator.x, indicator.y, 20);
    });
  }
  
  show() {
    this.visible = true;
    this.setAlpha(1);
    console.log('姿态可视化已显示');
  }
  
  hide() {
    this.visible = false;
    this.setAlpha(0);
    console.log('姿态可视化已隐藏');
  }
  
  toggle() {
    this.visible = !this.visible;
    this.setAlpha(this.visible ? 1 : 0);
    console.log('姿态可视化切换:', this.visible ? '显示' : '隐藏');
  }
  
  // 添加测试方法
  drawTestSkeleton() {
    this.clear();
    
    // 绘制测试骨架
    const testKeypoints = {
      'nose': { x: 400, y: 100, score: 0.9 },
      'left_eye': { x: 380, y: 90, score: 0.9 },
      'right_eye': { x: 420, y: 90, score: 0.9 },
      'left_ear': { x: 360, y: 100, score: 0.8 },
      'right_ear': { x: 440, y: 100, score: 0.8 },
      'left_shoulder': { x: 350, y: 200, score: 0.9 },
      'right_shoulder': { x: 450, y: 200, score: 0.9 },
      'left_elbow': { x: 300, y: 300, score: 0.8 },
      'right_elbow': { x: 500, y: 300, score: 0.8 },
      'left_wrist': { x: 250, y: 400, score: 0.7 },
      'right_wrist': { x: 550, y: 400, score: 0.7 },
      'left_hip': { x: 380, y: 400, score: 0.9 },
      'right_hip': { x: 420, y: 400, score: 0.9 },
      'left_knee': { x: 370, y: 550, score: 0.8 },
      'right_knee': { x: 430, y: 550, score: 0.8 },
      'left_ankle': { x: 360, y: 700, score: 0.7 },
      'right_ankle': { x: 440, y: 700, score: 0.7 }
    };
    
    // 绘制连接线
    this.lineStyle(5, 0xffffff, 0.95);
    this.skeletonConnections.forEach(([start, end]) => {
      if (testKeypoints[start] && testKeypoints[end]) {
        this.beginPath();
        this.moveTo(testKeypoints[start].x, testKeypoints[start].y);
        this.lineTo(testKeypoints[end].x, testKeypoints[end].y);
        this.strokePath();
      }
    });
    
    // 绘制关键点
    Object.keys(testKeypoints).forEach(keypointName => {
      const kp = testKeypoints[keypointName];
      const size = Math.max(6, kp.score * 12);
      const alpha = Math.max(0.8, kp.score * 1.2);
      
      this.fillStyle(0xffa500, alpha);
      this.fillCircle(kp.x, kp.y, size);
      
      this.lineStyle(2, 0xffffff, 0.9);
      this.strokeCircle(kp.x, kp.y, size);
    });
    
    console.log('测试骨架已绘制');
  }
}
