// 音效管理器：使用 Web Audio API 程序化合成短音效，不依赖音频资源文件
const TONES = {
  slice: { frequency: 880, duration: 0.12, type: 'triangle', volume: 0.35 },
  score: { frequency: 1320, duration: 0.18, type: 'sine', volume: 0.25 }
};

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterVolume = 0.7;
    this.sfxVolume = 0.5;
    this.musicVolume = 0.3;
    this.isMuted = false;
  }

  getContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      try {
        this.ctx = new AudioCtx();
      } catch (error) {
        console.warn('无法创建 AudioContext:', error);
        return null;
      }
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  play(name) {
    if (this.isMuted) {return;}
    const tone = TONES[name];
    if (!tone) {return;}

    const ctx = this.getContext();
    if (!ctx) {return;}
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = tone.type;
      oscillator.frequency.setValueAtTime(tone.frequency, now);

      const peak = Math.max(0.0001, tone.volume * this.sfxVolume * this.masterVolume);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.duration);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + tone.duration + 0.02);
      oscillator.onended = () => {
        try {
          gain.disconnect();
        } catch (error) {
          // 节点已断开，忽略
        }
      };
    } catch (error) {
      console.warn('音效播放失败:', error);
    }
  }

  setMasterVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }

  setSFXVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }
}

// 全局复用同一个 AudioContext
export const audioManager = new AudioManager();
