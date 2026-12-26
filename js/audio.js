// js/audio.js — 瀏覽器麥克風即時分貝引擎、3秒環境底噪校準、離線模擬模式與輕柔提示音

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.stream = null;
    this.source = null;
    this.timeData = null;

    this.micActive = false;
    this.micError = '';
    this.simMode = true; // starts in simulation/standby until user enables mic or uses slider
    this.simDb = 34;

    this.rawDb = 34;
    this.smoothDb = 34;
    this.peakDb = 34;
    this.history = new Array(90).fill(34);
    this._histAcc = 0;

    // 3-second ambient floor calibration state
    this.calibrating = false;
    this.calibTimer = 0;
    this.calibDuration = 3.0;
    this.calibSamples = [];
    this.onCalibDone = null;

    this.lastWarnChimeTime = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async startMic() {
    this.micError = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.micError = '此瀏覽器不支援麥克風存取，已自動切換為手動模擬模式。';
      this.simMode = true;
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      const ctx = this._ensureContext();
      this.stream = stream;
      this.source = ctx.createMediaStreamSource(stream);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.65;
      this.source.connect(this.analyser);
      this.timeData = new Float32Array(this.analyser.fftSize);
      this.micActive = true;
      this.simMode = false;
      return true;
    } catch (err) {
      this.micActive = false;
      this.simMode = true;
      if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        this.micError = '未允許麥克風權限，可先用下方「模擬音量拉桿」測試，或於網址列開啟麥克風。';
      } else {
        this.micError = '找不到麥克風裝置，已自動切換為「模擬音量拉桿」方便測試與教學演示。';
      }
      return false;
    }
  }

  stopMic() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.source) {
      try { this.source.disconnect(); } catch {}
      this.source = null;
    }
    this.analyser = null;
    this.micActive = false;
  }

  setSimDb(val) {
    this.simDb = Math.max(25, Math.min(95, Number(val) || 34));
    if (!this.micActive) {
      this.simMode = true;
    }
  }

  startCalibration(callback) {
    this.calibrating = true;
    this.calibTimer = 0;
    this.calibSamples = [];
    this.onCalibDone = callback;
  }

  update(dt, sensitivity = 50) {
    // Sensitivity shifts effective perceived dB slightly (-12 dB to +12 dB)
    const sensOffset = (sensitivity - 50) * 0.28;

    if (this.micActive && this.analyser && this.timeData) {
      this.analyser.getFloatTimeDomainData(this.timeData);
      let sumSq = 0;
      for (let i = 0; i < this.timeData.length; i++) {
        const s = this.timeData[i];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / this.timeData.length);
      // Map RMS (~0.001 silent room .. ~0.45 shouting) to intuitive classroom dB scale (~28..95 dB)
      const dbfs = 20 * Math.log10(Math.max(rms, 0.00018)); // -75..0
      const mapped = Math.max(26, Math.min(96, (dbfs + 76) * 1.05 + 18));
      this.rawDb = mapped;
    } else {
      // Gentle realistic room micro-flutter in simulation mode
      const jitter = Math.sin(performance.now() * 0.0045) * 0.9 + (Math.random() - 0.5) * 0.8;
      this.rawDb = Math.max(25, Math.min(95, this.simDb + jitter));
    }

    const effectiveDb = Math.max(25, Math.min(98, this.rawDb + sensOffset));

    // Asymmetric smoothing: quick rise so loud bursts register promptly, smooth release
    const alpha = effectiveDb > this.smoothDb ? Math.min(1, dt * 11) : Math.min(1, dt * 4.5);
    this.smoothDb += (effectiveDb - this.smoothDb) * alpha;
    this.peakDb = Math.max(this.smoothDb, this.peakDb - dt * 12);

    // Record history every ~0.1s for Traffic Light waveform
    this._histAcc += dt;
    if (this._histAcc >= 0.1) {
      this._histAcc = 0;
      this.history.push(this.smoothDb);
      if (this.history.length > 90) this.history.shift();
    }

    // Handle 3-second ambient noise floor calibration (measures rawDb without sensitivity bias)
    if (this.calibrating) {
      this.calibTimer += dt;
      this.calibSamples.push(this.rawDb);
      if (this.calibTimer >= this.calibDuration) {
        this.calibrating = false;
        const sorted = [...this.calibSamples].sort((a, b) => a - b);
        // Use 70th percentile so steady AC/fan hum is cleanly absorbed as baseline
        const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.7));
        const floor = Math.round(sorted[idx] || 34);
        const clampedFloor = Math.max(28, Math.min(68, floor));
        if (this.onCalibDone) this.onCalibDone(clampedFloor);
      }
    }

    return this.smoothDb;
  }

  // Gentle music-box celebration chime when class reaches 100%
  playCelebrateChime(muted = false) {
    if (muted) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.0001, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.7);
    });
  }

  // Subtle, calm two-tone descending woodblock reminder (never funny or loud!)
  playSoftWarn(muted = false) {
    if (muted) return;
    const t = performance.now();
    if (t - this.lastWarnChimeTime < 3500) return;
    this.lastWarnChimeTime = t;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 330].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.24);
    });
  }
}
