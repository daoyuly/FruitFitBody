// 音频管理器
export class AudioManager {
  constructor(scene) {
    this.scene = scene;
    this.sounds = new Map();
    this.masterVolume = 0.7;
    this.sfxVolume = 0.5;
    this.musicVolume = 0.3;
    this.isMuted = false;
    
    this.init();
  }
  
  init() {
    // 创建简单的音效（使用Web Audio API）
    this.createSFX();
  }
  
  createSFX() {
    // 创建切割音效
    this.sounds.set('slice', this.createTone(800, 0.1, 'sine'));
    
    // 创建得分音效
    this.sounds.set('score', this.createTone(1200, 0.2, 'sine'));
    
    // 创建背景音乐（简单的循环音调）
    this.sounds.set('bgm', this.createBGM());
  }
  
  createTone(frequency, duration, type = 'sine') {
    return {
      play: () => {
        if (this.isMuted) return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(this.sfxVolume * this.masterVolume, audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
      }
    };
  }
  
  createBGM() {
    return {
      play: () => {
        if (this.isMuted) return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(220, audioContext.currentTime);
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(this.musicVolume * this.masterVolume, audioContext.currentTime + 1);
        
        oscillator.start(audioContext.currentTime);
        
        // 简单的背景音乐循环
        setTimeout(() => {
          oscillator.stop();
          if (!this.isMuted) {
            this.sounds.get('bgm').play();
          }
        }, 4000);
      }
    };
  }
  
  play(soundName) {
    const sound = this.sounds.get(soundName);
    if (sound) {
      sound.play();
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
  
  stopAll() {
    // 停止所有音效
    this.sounds.clear();
  }
}
