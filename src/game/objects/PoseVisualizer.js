import Phaser from 'phaser';

export class PoseVisualizer extends Phaser.GameObjects.Graphics {
  constructor(scene) {
    super(scene);
    this.scene = scene;

    // 姿态关键点连接关系
    this.skeletonConnections = [
      ['nose', 'left_eye'],
      ['nose', 'right_eye'],
      ['left_eye', 'left_ear'],
      ['right_eye', 'right_ear'],
      ['left_ear', 'left_shoulder'],
      ['right_ear', 'right_shoulder'],

      ['left_shoulder', 'right_shoulder'],
      ['left_shoulder', 'left_hip'],
      ['right_shoulder', 'right_hip'],
      ['left_hip', 'right_hip'],

      ['left_shoulder', 'left_elbow'],
      ['left_elbow', 'left_wrist'],
      ['right_shoulder', 'right_elbow'],
      ['right_elbow', 'right_wrist'],

      ['left_hip', 'left_knee'],
      ['left_knee', 'left_ankle'],
      ['left_ankle', 'left_heel'],
      ['left_heel', 'left_foot_index'],
      ['right_hip', 'right_knee'],
      ['right_knee', 'right_ankle'],
      ['right_ankle', 'right_heel'],
      ['right_heel', 'right_foot_index']
    ];

    // 动作状态颜色
    this.actionColors = {
      squat: 0xff6600,
      jump: 0x00ff66,
      swing: 0xff0066
    };

    this.currentPose = null;
    this.currentActions = {};

    scene.add.existing(this);
  }

  updatePose(pose) {
    this.currentPose = pose;
    this.draw();
  }

  // 动作状态只保存，绘制由紧随其后的 updatePose 完成
  updateActions(actions) {
    this.currentActions = actions || {};
  }

  draw() {
    this.clear();

    if (!this.visible || !this.currentPose) {
      return;
    }

    const { keypoints } = this.currentPose;
    if (!keypoints || keypoints.length === 0) {
      return;
    }

    const keypointMap = {};
    keypoints.forEach((kp) => {
      if (kp.name && kp.score > 0.2) {
        keypointMap[kp.name] = {
          x: kp.x,
          y: kp.y,
          score: kp.score
        };
      }
    });

    // 骨架连接线
    this.lineStyle(5, 0xffffff, 0.95);
    this.skeletonConnections.forEach(([start, end]) => {
      if (keypointMap[start] && keypointMap[end]) {
        this.beginPath();
        this.moveTo(keypointMap[start].x, keypointMap[start].y);
        this.lineTo(keypointMap[end].x, keypointMap[end].y);
        this.strokePath();
      }
    });

    // 关键点
    Object.keys(keypointMap).forEach((keypointName) => {
      const kp = keypointMap[keypointName];
      const size = Math.max(6, kp.score * 12);
      const alpha = Math.max(0.8, kp.score * 1.2);

      this.fillStyle(0xffa500, alpha);
      this.fillCircle(kp.x, kp.y, size);

      this.lineStyle(2, 0xffffff, 0.9);
      this.strokeCircle(kp.x, kp.y, size);
    });

    this.drawActionIndicators(keypointMap);
  }

  drawActionIndicators(keypointMap) {
    const actionIndicators = [];

    if (this.currentActions.squat && keypointMap.left_hip && keypointMap.right_hip) {
      const hipY = (keypointMap.left_hip.y + keypointMap.right_hip.y) / 2;
      actionIndicators.push({
        x: keypointMap.left_hip.x,
        y: hipY - 30,
        color: this.actionColors.squat
      });
    }

    if (this.currentActions.jump && keypointMap.left_ankle && keypointMap.right_ankle) {
      const ankleY = (keypointMap.left_ankle.y + keypointMap.right_ankle.y) / 2;
      actionIndicators.push({
        x: keypointMap.left_ankle.x,
        y: ankleY - 30,
        color: this.actionColors.jump
      });
    }

    if (this.currentActions.swing) {
      const side = this.currentActions.swingSide;
      const wrist = (side && keypointMap[`${side}_wrist`])
        || keypointMap.right_wrist
        || keypointMap.left_wrist;
      if (wrist) {
        actionIndicators.push({
          x: wrist.x,
          y: wrist.y - 30,
          color: this.actionColors.swing
        });
      }
    }

    actionIndicators.forEach((indicator) => {
      this.fillStyle(indicator.color, 0.3);
      this.fillCircle(indicator.x, indicator.y, 20);

      this.lineStyle(2, indicator.color, 0.8);
      this.strokeCircle(indicator.x, indicator.y, 20);
    });
  }

  show() {
    this.setVisible(true);
    this.draw();
  }

  hide() {
    this.setVisible(false);
    this.clear();
  }

  toggle() {
    this.setVisible(!this.visible);
    if (this.visible) {
      this.draw();
    } else {
      this.clear();
    }
    return this.visible;
  }

  // 调试用：绘制静态测试骨架
  drawTestSkeleton() {
    this.currentPose = null;
    this.clear();

    const testKeypoints = {
      nose: { x: 400, y: 100, score: 0.9 },
      left_eye: { x: 380, y: 90, score: 0.9 },
      right_eye: { x: 420, y: 90, score: 0.9 },
      left_ear: { x: 360, y: 100, score: 0.8 },
      right_ear: { x: 440, y: 100, score: 0.8 },
      left_shoulder: { x: 350, y: 200, score: 0.9 },
      right_shoulder: { x: 450, y: 200, score: 0.9 },
      left_elbow: { x: 300, y: 300, score: 0.8 },
      right_elbow: { x: 500, y: 300, score: 0.8 },
      left_wrist: { x: 250, y: 400, score: 0.7 },
      right_wrist: { x: 550, y: 400, score: 0.7 },
      left_hip: { x: 380, y: 400, score: 0.9 },
      right_hip: { x: 420, y: 400, score: 0.9 },
      left_knee: { x: 370, y: 550, score: 0.8 },
      right_knee: { x: 430, y: 550, score: 0.8 },
      left_ankle: { x: 360, y: 700, score: 0.7 },
      right_ankle: { x: 440, y: 700, score: 0.7 }
    };

    this.lineStyle(5, 0xffffff, 0.95);
    this.skeletonConnections.forEach(([start, end]) => {
      if (testKeypoints[start] && testKeypoints[end]) {
        this.beginPath();
        this.moveTo(testKeypoints[start].x, testKeypoints[start].y);
        this.lineTo(testKeypoints[end].x, testKeypoints[end].y);
        this.strokePath();
      }
    });

    Object.keys(testKeypoints).forEach((keypointName) => {
      const kp = testKeypoints[keypointName];
      const size = Math.max(6, kp.score * 12);
      const alpha = Math.max(0.8, kp.score * 1.2);
      this.fillStyle(0xffa500, alpha);
      this.fillCircle(kp.x, kp.y, size);
      this.lineStyle(2, 0xffffff, 0.9);
      this.strokeCircle(kp.x, kp.y, size);
    });
  }
}
