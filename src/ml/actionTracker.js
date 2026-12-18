import { GAME_CONFIG } from '../config.js';

function ema(previous, next, alpha) {
  if (previous === null || previous === undefined) {return next;}
  return previous + (next - previous) * alpha;
}

/**
 * 基于 MediaPipe Pose 关键点统计蹲、跳、挥臂动作。
 *
 * - 下蹲：优先用世界坐标的膝关节角度，髋部下沉作为备用判据
 * - 跳跃：用脚踝/髋部相对站立基线的上升量（按躯干长度归一化）
 * - 挥臂：用手腕速度（按躯干长度归一化）加冷却时间
 * - 轨迹与阈值自动校准，并给出“全身入镜”的实时提示
 */
export class ActionTracker {
  constructor(
    config = GAME_CONFIG.actions,
    frameHeight = GAME_CONFIG.height,
    confidenceThreshold = GAME_CONFIG.pose.confidenceThreshold
  ) {
    this.config = config;
    this.frameHeight = frameHeight;
    this.confidenceThreshold = confidenceThreshold;
    this.torsoFallbackPx = frameHeight * config.torsoFallbackRatio;
    this.reset();
  }

  reset() {
    this.squatState = 'stand';
    this.squatCount = 0;
    this.squatEnterFrames = 0;
    this.squatExitFrames = 0;
    this.baselineHipPx = null;

    this.jumpState = 'ground';
    this.jumpCount = 0;
    this.jumpEnterFrames = 0;
    this.jumpExitFrames = 0;
    this.baselineAnklePx = null;
    this.baselineHipJumpPx = null;

    this.swingCount = 0;
    this.swingPulseUntil = 0;
    this.swingCooldownUntil = 0;
    this.swingSide = null;
    this.prevWrists = { left: null, right: null };
    this.filteredWrists = { left: null, right: null };
    this.wristSpeeds = { left: 0, right: 0 };

    this.torsoPx = null;
    this.hipYPx = null;
    this.ankleYPx = null;
    this.kneeAngleAvg = null;

    this.lastTimestamp = 0;
    this.lowBodyFrames = 0;
    this.hint = '';
  }

  update(pose, timestamp = performance.now()) {
    const keypoints = pose && Array.isArray(pose.keypoints) ? pose.keypoints : null;

    if (!keypoints) {
      this.prevWrists.left = null;
      this.prevWrists.right = null;
      this.filteredWrists.left = null;
      this.filteredWrists.right = null;
      this.wristSpeeds.left = 0;
      this.wristSpeeds.right = 0;
      this.squatEnterFrames = 0;
      this.squatExitFrames = 0;
      this.jumpEnterFrames = 0;
      this.jumpExitFrames = 0;
      this.lowBodyFrames = 0;
      this.kneeAngleAvg = null;
      this.lastTimestamp = timestamp;
      this.hint = '未检测到人，请站到画面中并保持全身入镜';
      return this.buildResult(timestamp);
    }

    const worldKeypoints = pose.worldKeypoints && pose.worldKeypoints.length > 0
      ? pose.worldKeypoints
      : [];

    this.updateBodyModel(keypoints);
    this.updateSquat(keypoints, worldKeypoints);
    this.updateJump();
    this.updateSwing(keypoints, timestamp);
    this.updateHints(keypoints);
    this.lastTimestamp = timestamp;

    return this.buildResult(timestamp);
  }

  buildResult(now) {
    const swinging = now < this.swingPulseUntil;
    return {
      squatCount: this.squatCount,
      jumpCount: this.jumpCount,
      swingCount: this.swingCount,
      actions: {
        squat: this.squatState === 'squat',
        jump: this.jumpState === 'air',
        swing: swinging,
        swingSide: swinging ? this.swingSide : null
      },
      wristSpeeds: { ...this.wristSpeeds },
      hint: this.hint
    };
  }

  findKeypoint(keypoints, name) {
    const kp = keypoints.find((item) => item.name === name);
    return kp && kp.score >= this.confidenceThreshold ? kp : null;
  }

  getMidpoint(keypoints, firstName, secondName) {
    const first = this.findKeypoint(keypoints, firstName);
    const second = this.findKeypoint(keypoints, secondName);
    if (first && second) {
      return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
    }
    return first || second || null;
  }

  getAverageY(keypoints, names) {
    const points = names
      .map((name) => this.findKeypoint(keypoints, name))
      .filter(Boolean);
    if (points.length === 0) {return null;}
    return points.reduce((sum, kp) => sum + kp.y, 0) / points.length;
  }

  getLowestY(keypoints, names) {
    const points = names
      .map((name) => this.findKeypoint(keypoints, name))
      .filter(Boolean);
    if (points.length === 0) {return null;}
    return Math.max(...points.map((kp) => kp.y));
  }

  getTorsoScale() {
    return this.torsoPx || this.torsoFallbackPx;
  }

  updateBodyModel(keypoints) {
    const shoulders = this.getMidpoint(keypoints, 'left_shoulder', 'right_shoulder');
    const hips = this.getMidpoint(keypoints, 'left_hip', 'right_hip');

    if (shoulders && hips) {
      const torso = Math.hypot(shoulders.x - hips.x, shoulders.y - hips.y);
      if (torso > 5) {
        this.torsoPx = ema(this.torsoPx, torso, 0.1);
      }
    }

    const hipY = this.getAverageY(keypoints, ['left_hip', 'right_hip']);
    if (hipY !== null) {
      this.hipYPx = ema(this.hipYPx, hipY, 0.5);
    }

    const ankleY = this.getLowestY(keypoints, ['left_ankle', 'right_ankle']);
    if (ankleY !== null) {
      this.ankleYPx = ema(this.ankleYPx, ankleY, 0.6);
    }
  }

  angleDegrees(a, b, c) {
    const abx = a.x - b.x;
    const aby = a.y - b.y;
    const abz = (a.z || 0) - (b.z || 0);
    const cbx = c.x - b.x;
    const cby = c.y - b.y;
    const cbz = (c.z || 0) - (b.z || 0);

    const dot = abx * cbx + aby * cby + abz * cbz;
    const magA = Math.sqrt(abx * abx + aby * aby + abz * abz);
    const magC = Math.sqrt(cbx * cbx + cby * cby + cbz * cbz);

    if (magA === 0 || magC === 0) {return 180;}

    const cosine = Math.max(-1, Math.min(1, dot / (magA * magC)));
    return (Math.acos(cosine) * 180) / Math.PI;
  }

  getKneeAngle(keypoints) {
    const angles = [];
    ['left', 'right'].forEach((side) => {
      const hip = this.findKeypoint(keypoints, `${side}_hip`);
      const knee = this.findKeypoint(keypoints, `${side}_knee`);
      const ankle = this.findKeypoint(keypoints, `${side}_ankle`);
      if (hip && knee && ankle) {
        angles.push(this.angleDegrees(hip, knee, ankle));
      }
    });

    if (angles.length === 0) {return null;}
    return angles.reduce((sum, angle) => sum + angle, 0) / angles.length;
  }

  updateSquat(keypoints, worldKeypoints) {
    const cfg = this.config.squat;
    const scale = this.getTorsoScale();

    const worldAngle = this.getKneeAngle(worldKeypoints);
    const imageAngle = worldAngle === null ? this.getKneeAngle(keypoints) : null;
    const kneeAngle = worldAngle !== null ? worldAngle : imageAngle;
    if (kneeAngle !== null) {
      this.kneeAngleAvg = ema(this.kneeAngleAvg, kneeAngle, 0.5);
    } else {
      this.kneeAngleAvg = null;
    }

    const hipDrop = this.hipYPx !== null && this.baselineHipPx !== null
      ? this.hipYPx - this.baselineHipPx
      : null;

    if (this.hipYPx !== null) {
      if (this.baselineHipPx === null) {
        this.baselineHipPx = this.hipYPx;
      } else if (
        this.squatState === 'stand'
        && (hipDrop === null || hipDrop < cfg.hipDropRatio * scale * 0.4)
      ) {
        this.baselineHipPx = ema(this.baselineHipPx, this.hipYPx, 0.03);
      }
    }

    let enterSignal = null;
    let exitSignal = null;

    if (this.kneeAngleAvg !== null) {
      enterSignal = this.kneeAngleAvg < cfg.kneeAngleEnter;
      exitSignal = this.kneeAngleAvg > cfg.kneeAngleExit;
    }

    if (hipDrop !== null) {
      const dropTrigger = hipDrop > cfg.hipDropRatio * scale;
      const dropRecovered = hipDrop < cfg.hipRecoverRatio * scale;
      enterSignal = enterSignal === null ? dropTrigger : (enterSignal || dropTrigger);
      exitSignal = exitSignal === null ? dropRecovered : (exitSignal && dropRecovered);
    }

    if (enterSignal === null || exitSignal === null) {
      this.squatEnterFrames = 0;
      this.squatExitFrames = 0;
      return;
    }

    if (this.squatState === 'stand') {
      if (enterSignal) {
        this.squatEnterFrames++;
        if (this.squatEnterFrames >= cfg.confirmFrames) {
          this.squatState = 'squat';
          this.squatEnterFrames = 0;
          this.squatExitFrames = 0;
        }
      } else {
        this.squatEnterFrames = 0;
      }
    } else if (exitSignal) {
      this.squatExitFrames++;
      if (this.squatExitFrames >= cfg.confirmFrames) {
        this.squatState = 'stand';
        this.squatCount++;
        this.squatEnterFrames = 0;
        this.squatExitFrames = 0;
      }
    } else {
      this.squatExitFrames = 0;
    }
  }

  updateJump() {
    const cfg = this.config.jump;
    const scale = this.getTorsoScale();

    // 站立时缓慢校准基线；空中时冻结
    if (this.jumpState === 'ground') {
      if (this.ankleYPx !== null) {
        if (this.baselineAnklePx === null) {
          this.baselineAnklePx = this.ankleYPx;
        } else {
          const ankleRise = this.baselineAnklePx - this.ankleYPx;
          if (ankleRise < cfg.riseRatio * scale * 0.4) {
            this.baselineAnklePx = ema(this.baselineAnklePx, this.ankleYPx, 0.03);
          }
        }
      }
      if (this.hipYPx !== null && this.squatState === 'stand') {
        if (this.baselineHipJumpPx === null) {
          this.baselineHipJumpPx = this.hipYPx;
        } else {
          const hipRise = this.baselineHipJumpPx - this.hipYPx;
          if (hipRise < cfg.riseRatio * scale * 0.4) {
            this.baselineHipJumpPx = ema(this.baselineHipJumpPx, this.hipYPx, 0.03);
          }
        }
      }
    }

    const rises = [];
    if (this.ankleYPx !== null && this.baselineAnklePx !== null) {
      rises.push(this.baselineAnklePx - this.ankleYPx);
    }
    if (this.hipYPx !== null && this.baselineHipJumpPx !== null) {
      rises.push(this.baselineHipJumpPx - this.hipYPx);
    }

    if (rises.length === 0) {
      this.jumpEnterFrames = 0;
      this.jumpExitFrames = 0;
      return;
    }

    const rise = Math.max(...rises);

    if (this.jumpState === 'ground') {
      if (rise > cfg.riseRatio * scale) {
        this.jumpEnterFrames++;
        if (this.jumpEnterFrames >= cfg.confirmFrames) {
          this.jumpState = 'air';
          this.jumpEnterFrames = 0;
          this.jumpExitFrames = 0;
        }
      } else {
        this.jumpEnterFrames = 0;
      }
    } else if (rise < cfg.landRatio * scale) {
      this.jumpExitFrames++;
      if (this.jumpExitFrames >= cfg.confirmFrames) {
        this.jumpState = 'ground';
        this.jumpCount++;
        this.jumpEnterFrames = 0;
        this.jumpExitFrames = 0;
      }
    } else {
      this.jumpExitFrames = 0;
    }
  }

  updateSwing(keypoints, now) {
    const cfg = this.config.swing;
    const scale = this.getTorsoScale();
    const dt = (now - this.lastTimestamp) / 1000;

    ['left', 'right'].forEach((side) => {
      const kp = this.findKeypoint(keypoints, `${side}_wrist`);
      if (!kp) {
        this.prevWrists[side] = null;
        this.filteredWrists[side] = null;
        this.wristSpeeds[side] = 0;
        return;
      }

      const previousFiltered = this.filteredWrists[side];
      const filtered = previousFiltered
        ? {
          x: ema(previousFiltered.x, kp.x, 0.6),
          y: ema(previousFiltered.y, kp.y, 0.6)
        }
        : { x: kp.x, y: kp.y };
      this.filteredWrists[side] = filtered;

      const previous = this.prevWrists[side];
      let speed = 0;
      if (previous && dt > 0 && dt <= 0.2) {
        const distance = Math.hypot(filtered.x - previous.x, filtered.y - previous.y);
        speed = distance / dt / scale;
      }
      this.wristSpeeds[side] = speed;

      if (speed >= cfg.speedThreshold && now >= this.swingCooldownUntil) {
        this.swingCount++;
        this.swingSide = side;
        this.swingCooldownUntil = now + cfg.cooldownMs;
        this.swingPulseUntil = now + cfg.pulseMs;
      }

      this.prevWrists[side] = { x: filtered.x, y: filtered.y };
    });
  }

  updateHints(keypoints) {
    const lowerBodyNames = ['left_knee', 'right_knee', 'left_ankle', 'right_ankle'];
    const visibleLowerBody = lowerBodyNames.filter((name) => this.findKeypoint(keypoints, name));

    if (visibleLowerBody.length < 2) {
      this.lowBodyFrames++;
    } else {
      this.lowBodyFrames = 0;
    }

    if (this.lowBodyFrames >= this.config.hintFrames) {
      this.hint = '请后退一些，让膝盖和脚踝进入画面';
    } else {
      this.hint = '';
    }
  }
}
