import Phaser from 'phaser';

export class ActionIndicator extends Phaser.GameObjects.Container {
  constructor(scene, x, y) {
    super(scene, x, y);
    this.scene = scene;
    
    // 动作配置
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
    
    // 创建UI元素
    this.createUI();
    
    scene.add.existing(this);
  }
  
  createUI() {
    // 背景
    this.background = this.scene.add.graphics();
    this.background.fillStyle(0x000000, 0.7);
    this.background.fillRoundedRect(-10, -10, 200, 120, 10);
    this.background.lineStyle(2, 0xffffff, 0.8);
    this.background.strokeRoundedRect(-10, -10, 200, 120, 10);
    this.add(this.background);
    
    // 标题
    this.title = this.scene.add.text(0, -80, '动作识别', {
      fontSize: '16px',
      fill: '#ffffff',
      stroke: '#000000',
      strokeThickness: 1
    }).setOrigin(0.5);
    this.add(this.title);
    
    // 创建动作显示项
    this.actionItems = {};
    const actionNames = Object.keys(this.actions);
    
    actionNames.forEach((actionKey, index) => {
      const action = this.actions[actionKey];
      const y = -40 + index * 30;
      
      // 动作图标
      const icon = this.scene.add.text(-80, y, action.icon, {
        fontSize: '20px'
      }).setOrigin(0.5);
      this.add(icon);
      
      // 动作名称
      const name = this.scene.add.text(-50, y, action.name, {
        fontSize: '14px',
        fill: '#ffffff'
      }).setOrigin(0, 0.5);
      this.add(name);
      
      // 计数
      const count = this.scene.add.text(60, y, '0', {
        fontSize: '16px',
        fill: '#ffff00',
        stroke: '#000000',
        strokeThickness: 1
      }).setOrigin(0.5);
      this.add(count);
      
      // 状态指示器
      const status = this.scene.add.circle(80, y, 5, action.color);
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
    Object.keys(actionData).forEach(actionKey => {
      if (this.actionItems[actionKey]) {
        const item = this.actionItems[actionKey];
        const newCount = actionData[actionKey];
        const oldCount = this.actions[actionKey].count;
        
        // 更新计数
        this.actions[actionKey].count = newCount;
        item.count.setText(newCount.toString());
        
        // 如果计数增加，显示动画效果
        if (newCount > oldCount) {
          this.showActionAnimation(actionKey, item);
        }
      }
    });
  }
  
  showActionAnimation(actionKey, item) {
    // 计数增加动画
    this.scene.tweens.add({
      targets: item.count,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 200,
      yoyo: true,
      ease: 'Power2'
    });
    
    // 状态指示器闪烁
    this.scene.tweens.add({
      targets: item.status,
      alpha: 1,
      duration: 200,
      yoyo: true,
      ease: 'Power2'
    });
    
    // 显示动作提示
    this.showActionPrompt(actionKey);
  }
  
  showActionPrompt(actionKey) {
    const action = this.actions[actionKey];
    const prompt = this.scene.add.text(0, -100, `${action.icon} ${action.name} +1`, {
      fontSize: '18px',
      fill: `#${action.color.toString(16).padStart(6, '0')}`,
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);
    
    this.add(prompt);
    
    // 动画效果
    this.scene.tweens.add({
      targets: prompt,
      y: -120,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => prompt.destroy()
    });
  }
  
  setActionActive(actionKey, isActive) {
    if (this.actionItems[actionKey]) {
      this.actions[actionKey].isActive = isActive;
      const item = this.actionItems[actionKey];
      
      if (isActive) {
        // 激活状态 - 高亮显示
        this.scene.tweens.add({
          targets: item.status,
          alpha: 1,
          scaleX: 1.2,
          scaleY: 1.2,
          duration: 300,
          ease: 'Power2'
        });
      } else {
        // 非激活状态 - 恢复正常
        this.scene.tweens.add({
          targets: item.status,
          alpha: 0.3,
          scaleX: 1,
          scaleY: 1,
          duration: 300,
          ease: 'Power2'
        });
      }
    }
  }
  
  reset() {
    Object.keys(this.actions).forEach(actionKey => {
      this.actions[actionKey].count = 0;
      if (this.actionItems[actionKey]) {
        this.actionItems[actionKey].count.setText('0');
        this.setActionActive(actionKey, false);
      }
    });
  }
}
