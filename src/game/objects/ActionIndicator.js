import Phaser from 'phaser';

export class ActionIndicator extends Phaser.GameObjects.Container {
  constructor(scene, x, y) {
    super(scene, x, y);
    this.scene = scene;

    this.actions = {
      squat: {
        name: '蹲下',
        icon: '🏃',
        color: 0xff6600,
        count: 0,
        isActive: false
      },
      jump: {
        name: '跳跃',
        icon: '🦘',
        color: 0x00ff66,
        count: 0,
        isActive: false
      },
      swing: {
        name: '挥臂',
        icon: '✋',
        color: 0xff0066,
        count: 0,
        isActive: false
      }
    };

    this.createUI();
    scene.add.existing(this);
  }

  createUI() {
    // 背景：本地坐标 -10..210 x -10..130
    this.background = this.scene.add.graphics();
    this.background.fillStyle(0x000000, 0.7);
    this.background.fillRoundedRect(-10, -10, 220, 140, 10);
    this.background.lineStyle(2, 0xffffff, 0.8);
    this.background.strokeRoundedRect(-10, -10, 220, 140, 10);
    this.add(this.background);

    this.title = this.scene.add.text(100, 8, '动作识别', {
      fontSize: '16px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 1
    }).setOrigin(0.5);
    this.add(this.title);

    this.actionItems = {};
    const actionNames = Object.keys(this.actions);

    actionNames.forEach((actionKey, index) => {
      const action = this.actions[actionKey];
      const y = 48 + index * 30;

      const icon = this.scene.add.text(12, y, action.icon, {
        fontSize: '20px'
      }).setOrigin(0.5);
      this.add(icon);

      const name = this.scene.add.text(35, y, action.name, {
        fontSize: '14px',
        fill: '#ffffff'
      }).setOrigin(0, 0.5);
      this.add(name);

      const count = this.scene.add.text(160, y, '0', {
        fontSize: '16px',
        fill: '#ffff00',
        stroke: '#000000',
        strokeThickness: 1
      }).setOrigin(0.5);
      this.add(count);

      const status = this.scene.add.circle(188, y, 5, action.color);
      status.setAlpha(0.3);
      this.add(status);

      this.actionItems[actionKey] = {
        icon,
        name,
        count,
        status,
        action
      };
    });
  }

  updateActions(actionData) {
    Object.keys(actionData || {}).forEach((actionKey) => {
      const item = this.actionItems[actionKey];
      const newCount = actionData[actionKey];
      if (!item || typeof newCount !== 'number') {return;}

      const oldCount = this.actions[actionKey].count;
      this.actions[actionKey].count = newCount;
      if (newCount !== oldCount) {
        item.count.setText(String(newCount));
      }
      if (newCount > oldCount) {
        this.showActionAnimation(actionKey, item);
      }
    });
  }

  showActionAnimation(actionKey, item) {
    this.scene.tweens.killTweensOf(item.count);
    this.scene.tweens.add({
      targets: item.count,
      scaleX: 1.4,
      scaleY: 1.4,
      duration: 180,
      yoyo: true,
      ease: 'Power2'
    });

    this.showActionPrompt(actionKey);
  }

  showActionPrompt(actionKey) {
    const action = this.actions[actionKey];
    const prompt = this.scene.add.text(100, 145, `${action.icon} ${action.name} +1`, {
      fontSize: '18px',
      fill: `#${action.color.toString(16).padStart(6, '0')}`,
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    this.add(prompt);

    this.scene.tweens.add({
      targets: prompt,
      y: 115,
      alpha: 0,
      duration: 900,
      ease: 'Power2',
      onComplete: () => prompt.destroy()
    });
  }

  setActionActive(actionKey, isActive) {
    const item = this.actionItems[actionKey];
    if (!item) {return;}

    const action = this.actions[actionKey];
    if (action.isActive === isActive) {return;}
    action.isActive = isActive;

    this.scene.tweens.killTweensOf(item.status);
    this.scene.tweens.add({
      targets: item.status,
      alpha: isActive ? 1 : 0.3,
      scaleX: isActive ? 1.2 : 1,
      scaleY: isActive ? 1.2 : 1,
      duration: 200,
      ease: 'Power2'
    });
  }

  reset() {
    Object.keys(this.actions).forEach((actionKey) => {
      this.actions[actionKey].count = 0;
      const item = this.actionItems[actionKey];
      if (item) {
        item.count.setText('0');
        this.scene.tweens.killTweensOf(item.count);
        item.count.setScale(1);
        this.setActionActive(actionKey, false);
      }
    });
  }
}
