// js/themes.js — 4 大大螢幕互動主題 60fps Canvas 渲染引擎（防調皮鬼視覺回饋）

export class StageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 960;
    this.h = 540;
    this.dpr = 1;
    this.time = 0;

    // Stars & fireflies
    this.stars = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: 0.8 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.2
    }));

    this.fireflies = Array.from({ length: 18 }, () => ({
      x: 0.12 + Math.random() * 0.76,
      y: 0.22 + Math.random() * 0.52,
      vx: (Math.random() - 0.5) * 0.03,
      vy: (Math.random() - 0.5) * 0.025,
      r: 2.2 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2
    }));

    // Zzz floating particles
    this.zzzs = [];
    this._zzzTimer = 0;

    // Celebration confetti
    this.confetti = [];

    // Bouncy balls physics array
    this.balls = [];
    this._initBalls();

    // Rocket launch offset during celebration
    this.rocketLift = 0;
  }

  _initBalls() {
    const palette = [
      '#5eead4', '#38bdf8', '#a78bfa', '#f472b6',
      '#fbbf24', '#34d399', '#60a5fa', '#fb7185'
    ];
    this.balls = Array.from({ length: 28 }, (_, i) => ({
      x: 0.08 + (i % 14) * 0.065 + (Math.random() - 0.5) * 0.02,
      y: 0.78 + Math.random() * 0.15,
      vx: (Math.random() - 0.5) * 0.14,
      vy: 0,
      r: 18 + Math.random() * 14,
      color: palette[i % palette.length],
      emoji: ['🫧', '⭐', '🎵', '🍀', '💎', '🌸'][i % 6]
    }));
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  triggerCelebration(theme = 'dino') {
    this.confetti = Array.from({ length: 70 }, () => ({
      x: this.w * (0.35 + Math.random() * 0.3),
      y: this.h * 0.5,
      vx: (Math.random() - 0.5) * 420,
      vy: -220 - Math.random() * 340,
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 9,
      color: ['#fde047', '#5eead4', '#f472b6', '#38bdf8', '#a78bfa', '#fb923c'][Math.floor(Math.random() * 6)],
      life: 1.0
    }));
    this.rocketLift = theme === 'rocket' ? 0.01 : 0;
  }

  render(dt, state) {
    this.time += dt;
    if (this.rocketLift > 0) {
      this.rocketLift += dt * 1.4;
      if (this.rocketLift > 1.8) this.rocketLift = 0;
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.w, this.h);

    if (state.theme === 'dino') {
      this._renderDino(ctx, dt, state);
    } else if (state.theme === 'balls') {
      this._renderBalls(ctx, dt, state);
    } else if (state.theme === 'rocket') {
      this._renderRocket(ctx, dt, state);
    } else {
      this._renderTraffic(ctx, dt, state);
    }

    // Subtle calibration scanning ring overlay
    if (state.calibrating) {
      this._renderCalibrationOverlay(ctx, state);
    }

    // Celebration confetti on top
    if (this.confetti.length > 0) {
      this._updateAndDrawConfetti(ctx, dt);
    }

    // Subtle calm red vignette when actively draining (never flashy/entertaining!)
    if (state.draining && state.running) {
      const pulse = 0.14 + Math.sin(this.time * 4) * 0.04;
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse + 0.32})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, this.w - 10, this.h - 10);
    }

    ctx.restore();
  }

  _updateAndDrawConfetti(ctx, dt) {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 520 * dt;
      c.rot += c.vrot * dt;
      c.life -= dt * 0.42;
      if (c.life <= 0) {
        this.confetti.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.max(0, c.life);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.65);
      ctx.restore();
    }
  }

  _renderCalibrationOverlay(ctx, state) {
    const cx = this.w / 2;
    const cy = this.h / 2;
    const pct = Math.min(1, state.calibProgress || 0);
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 32, 0.72)';
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 74, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px system-ui, "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎯 偵測環境底噪中…', cx, cy - 8);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 15px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText('請全班保持平常安靜 3 秒（自動濾除冷氣電扇聲）', cx, cy + 22);
    ctx.restore();
  }

  // =========================================================
  // THEME 1: 🐉 別吵醒恐龍蛋 (Anti-Troll Cozy Sleeping Dino)
  // =========================================================
  _renderDino(ctx, dt, state) {
    const { w, h } = this;
    const isQuiet = state.zone === 'quiet';
    const isWarn = state.zone === 'warn';
    const isLoud = state.zone === 'loud';
    const prog = state.progress; // 0..1

    // Sky gradient: warm magical starry indigo when quiet -> dull muted slate when loud (anti-troll!)
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isLoud) {
      sky.addColorStop(0, '#1e1b26');
      sky.addColorStop(1, '#2a222b');
    } else if (isWarn) {
      sky.addColorStop(0, '#131a33');
      sky.addColorStop(1, '#24233d');
    } else {
      sky.addColorStop(0, '#0b1126');
      sky.addColorStop(0.65, '#152042');
      sky.addColorStop(1, '#1c294f');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stars (dim when loud)
    const starAlphaBase = isLoud ? 0.2 : 0.85;
    for (const s of this.stars) {
      const tw = 0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase);
      ctx.fillStyle = `rgba(248, 250, 252, ${starAlphaBase * (0.35 + 0.65 * tw)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft glowing crescent moon (top right)
    const moonX = w * 0.84;
    const moonY = h * 0.22;
    const moonR = Math.min(w, h) * 0.065;
    if (!isLoud) {
      const mGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3);
      mGlow.addColorStop(0, 'rgba(254, 240, 138, 0.26)');
      mGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = mGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isLoud ? '#64748b' : '#fef08a';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isLoud ? '#1e1b26' : '#0f1730';
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.36, moonY - moonR * 0.16, moonR * 0.88, 0, Math.PI * 2);
    ctx.fill();

    // Gentle fireflies (only glow brightly when quiet; fade/scatter when loud)
    for (const f of this.fireflies) {
      f.x += f.vx * dt * (isLoud ? 2.5 : 1);
      f.y += f.vy * dt * (isLoud ? 2.5 : 1);
      if (f.x < 0.08 || f.x > 0.92) f.vx *= -1;
      if (f.y < 0.18 || f.y > 0.72) f.vy *= -1;
      const glow = 0.4 + 0.6 * Math.sin(this.time * 2.8 + f.phase);
      const alpha = isLoud ? 0.08 : (isWarn ? 0.3 : 0.85 * glow);
      const fx = f.x * w;
      const fy = f.y * h;
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, f.r * 5);
      g.addColorStop(0, `rgba(253, 224, 71, ${alpha})`);
      g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, f.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft hills silhouette at bottom
    ctx.fillStyle = isLoud ? '#1c1924' : '#121b36';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h * 0.96, w * 0.45, h * 0.22, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.78, h * 0.98, w * 0.48, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Center scale reference
    const scale = Math.min(w / 720, h / 430, 1.38);
    const cx = w * 0.5;
    const nestY = h * 0.74;

    ctx.save();
    ctx.translate(cx, nestY);
    ctx.scale(scale, scale);

    // Warm nest shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 48, 205, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nest back rim
    ctx.fillStyle = '#5c3d28';
    ctx.beginPath();
    ctx.ellipse(0, 8, 185, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2517';
    ctx.beginPath();
    ctx.ellipse(0, 12, 165, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // === GLOWING MYSTICAL EGG (right side of nest) ===
    const eggX = 76;
    const eggY = -28;
    const eggWobble = isWarn ? Math.sin(this.time * 18) * 2.5 : (isQuiet && prog > 0.75 ? Math.sin(this.time * 5) * 1.8 : 0);

    // Egg magical aura proportional to progress (dims when loud!)
    const auraStrength = isLoud ? 0.08 : (0.18 + prog * 0.55);
    const auraR = 68 + prog * 55;
    const eGlow = ctx.createRadialGradient(eggX, eggY, 10, eggX, eggY, auraR);
    eGlow.addColorStop(0, `rgba(253, 224, 71, ${auraStrength})`);
    eGlow.addColorStop(0.55, `rgba(94, 234, 212, ${auraStrength * 0.45})`);
    eGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = eGlow;
    ctx.beginPath();
    ctx.arc(eggX, eggY, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(eggX, eggY);
    ctx.rotate((eggWobble * Math.PI) / 180);

    // Egg body
    const eggGrad = ctx.createRadialGradient(-14, -24, 8, 0, 0, 62);
    if (isLoud) {
      eggGrad.addColorStop(0, '#94a3b8');
      eggGrad.addColorStop(1, '#475569');
    } else {
      eggGrad.addColorStop(0, '#fef9c3');
      eggGrad.addColorStop(0.55, '#fbbf24');
      eggGrad.addColorStop(1, '#d97706');
    }
    ctx.fillStyle = eggGrad;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.bezierCurveTo(38, -54, 48, 4, 40, 32);
    ctx.bezierCurveTo(32, 50, -32, 50, -40, 32);
    ctx.bezierCurveTo(-48, 4, -38, -54, 0, -56);
    ctx.fill();

    // Star spots on egg
    ctx.fillStyle = isLoud ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.62)';
    const spots = [[-16, -18, 7], [15, -8, 9], [-6, 14, 6], [18, 18, 5]];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Progressive golden hatch cracks as progress rises (seals/fades when loud!)
    if (prog >= 0.3 && !isLoud) {
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-12, 6);
      if (prog >= 0.62) {
        ctx.lineTo(6, 12);
        ctx.lineTo(16, 2);
      }
      if (prog >= 0.85) {
        ctx.lineTo(26, 8);
        ctx.moveTo(-6, -4);
        ctx.lineTo(10, -22);
      }
      ctx.stroke();
    }
    ctx.restore();

    // === SLEEPING BABY TURQUOISE DINO (left/center of nest) ===
    const breath = isLoud ? 0 : Math.sin(this.time * 2.2) * 3.2;
    const dinoX = -56;
    const dinoY = -12 + breath;

    ctx.save();
    ctx.translate(dinoX, dinoY);

    // Tail curled gently
    ctx.fillStyle = isLoud ? '#4d7c7a' : '#5eead4';
    ctx.beginPath();
    ctx.ellipse(-66, 22, 34, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Dino back spikes
    const spikeColor = isLoud ? '#3b6362' : '#2dd4bf';
    ctx.fillStyle = spikeColor;
    for (const [sx, sy, sr] of [[-52, -4, 10], [-32, -16, 12], [-10, -18, 11]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body
    const bodyGrad = ctx.createRadialGradient(-20, -10, 10, -10, 10, 72);
    bodyGrad.addColorStop(0, isLoud ? '#6ea6a3' : '#99f6e4');
    bodyGrad.addColorStop(1, isLoud ? '#3d6b69' : '#2dd4bf');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-18, 16, 58, 36, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Head
    const headBob = isLoud ? 4 : Math.sin(this.time * 2.2 - 0.5) * 2.5;
    ctx.save();
    ctx.translate(22, -26 + headBob);

    // Head spikes
    ctx.fillStyle = spikeColor;
    ctx.beginPath();
    ctx.arc(-28, -28, 10, 0, Math.PI * 2);
    ctx.arc(-10, -38, 11, 0, Math.PI * 2);
    ctx.fill();

    // Head circle
    const headGrad = ctx.createRadialGradient(-8, -14, 6, 0, 0, 50);
    headGrad.addColorStop(0, isLoud ? '#7cb0ad' : '#ccfbf1');
    headGrad.addColorStop(1, isLoud ? '#457573' : '#2dd4bf');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 38, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Cheek blush (soft pink when sleeping peacefully, absent when annoyed/tired)
    if (!isLoud) {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-18, 12, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(24, 12, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Facial expressions — CRITICAL anti-troll design!
    ctx.strokeStyle = '#134e4a';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    if (isQuiet) {
      // Peaceful happy closed sleeping eyes (curved U)
      ctx.beginPath();
      ctx.arc(-10, 2, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, 2, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // Tiny cozy smile
      ctx.beginPath();
      ctx.arc(4, 14, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (isWarn) {
      // Half-squinting slightly disturbed eyes
      ctx.beginPath();
      ctx.moveTo(-18, 1); ctx.lineTo(-2, 4);
      ctx.moveTo(8, 4); ctx.lineTo(24, 1);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4, 16, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // LOUD: Disappointed / covering ears tiredly (NOT funny fire!)
      ctx.beginPath();
      // > < tight shut annoyed eyes
      ctx.moveTo(-18, -3); ctx.lineTo(-7, 3); ctx.lineTo(-18, 9);
      ctx.moveTo(22, -3); ctx.lineTo(11, 3); ctx.lineTo(22, 9);
      ctx.stroke();
      // Wavy sad frown
      ctx.beginPath();
      ctx.arc(3, 21, 7, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();

      // Cozy leaf paws pulled up over ears!
      ctx.fillStyle = '#4d7c7a';
      ctx.beginPath();
      ctx.ellipse(-34, 2, 13, 16, -0.35, 0, Math.PI * 2);
      ctx.ellipse(36, 2, 13, 16, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Front cozy paw resting on nest when quiet/warn
    if (!isLoud) {
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.ellipse(24, 26, 22, 13, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Nest woven front lip (overlaps lower dino & egg cleanly)
    const nestGrad = ctx.createLinearGradient(0, 6, 0, 68);
    nestGrad.addColorStop(0, '#8c5a37');
    nestGrad.addColorStop(1, '#4a2e1b');
    ctx.fillStyle = nestGrad;
    ctx.beginPath();
    ctx.ellipse(0, 32, 190, 42, 0, 0, Math.PI);
    ctx.quadraticCurveTo(0, 56, -190, 32);
    ctx.fill();

    // Woven twig strokes
    ctx.strokeStyle = 'rgba(217, 160, 102, 0.45)';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 42 - 38, 22 + Math.abs(i) * 3);
      ctx.quadraticCurveTo(i * 42, 46, i * 42 + 44, 24 + Math.abs(i) * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Floating Zzz particles only when quiet!
    this._zzzTimer += dt;
    if (isQuiet && this._zzzTimer >= 0.85) {
      this._zzzTimer = 0;
      this.zzzs.push({
        x: cx - 22 * scale + (Math.random() - 0.5) * 18,
        y: nestY - 82 * scale,
        vy: -32,
        vx: 10 + Math.random() * 14,
        size: 16 + Math.random() * 10,
        life: 1.0
      });
    }
    for (let i = this.zzzs.length - 1; i >= 0; i--) {
      const z = this.zzzs[i];
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      z.life -= dt * (isLoud ? 2.5 : 0.36);
      if (z.life <= 0) {
        this.zzzs.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, z.life);
      ctx.fillStyle = '#fef08a';
      ctx.font = `700 ${Math.round(z.size)}px system-ui, sans-serif`;
      ctx.fillText('Z', z.x, z.y);
      ctx.restore();
    }

    // Bottom subtle status caption on canvas (readable from back of classroom)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(16, Math.round(w * 0.022))}px system-ui, "Noto Sans TC", sans-serif`;
    if (isLoud) {
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('小恐龍摀住耳朵睡不著了… 請全班小聲一點，能量正在倒扣', cx, h * 0.93);
    } else if (isWarn) {
      ctx.fillStyle = '#fde68a';
      ctx.fillText('噓～ 恐龍蛋有點晃動，再小聲一點就能繼續充能！', cx, h * 0.93);
    } else {
      ctx.fillStyle = 'rgba(167, 243, 208, 0.92)';
      ctx.fillText('✨ 好安靜！恐龍蛋正在吸收魔法能量…', cx, h * 0.93);
    }
    ctx.restore();
  }

  // =========================================================
  // THEME 2: 🫧 魔法彈跳球 (Classic Classroom Bouncy Balls)
  // =========================================================
  _renderBalls(ctx, dt, state) {
    const { w, h } = this;
    const isLoud = state.zone === 'loud';
    const isWarn = state.zone === 'warn';
    const redLineY = h * 0.37;
    const floorY = h * 0.92;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, isLoud ? '#221426' : '#0c152e');
    bg.addColorStop(1, isLoud ? '#2b1b29' : '#13254a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle zone bands
    ctx.fillStyle = isLoud ? 'rgba(239, 68, 68, 0.14)' : 'rgba(239, 68, 68, 0.05)';
    ctx.fillRect(0, 0, w, redLineY);

    // Glowing Red Threshold Line
    ctx.save();
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = isLoud ? 'rgba(248, 113, 113, 0.95)' : (isWarn ? 'rgba(251, 191, 36, 0.8)' : 'rgba(248, 113, 113, 0.45)');
    ctx.lineWidth = isLoud ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(0, redLineY);
    ctx.lineTo(w, redLineY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isLoud ? '#fca5a5' : 'rgba(248, 113, 113, 0.8)';
    ctx.font = '700 13px system-ui, "Noto Sans TC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('▲ 警戒紅線（彈超過紅線＝進度倒扣）', w - 18, redLineY - 10);
    ctx.restore();

    // Acoustic impulse proportional to volume above ambient floor
    const excess = Math.max(0, state.db - state.ambientFloorDb);
    const loudSpan = Math.max(10, state.loudDb - state.ambientFloorDb);
    const intensity = Math.min(1.6, excess / loudSpan); // 0 = quiet, 1 = loud threshold

    const gravity = 820;
    const minDim = Math.min(w, h);
    const radiusScale = Math.max(0.65, Math.min(1.15, minDim / 520));

    for (const b of this.balls) {
      let px = b.x * w;
      let py = b.y * h;
      const r = b.r * radiusScale;

      // Apply gravity
      b.vy += gravity * dt;

      // Acoustic bounce impulse when near floor or loud
      if (py >= floorY - r - 6) {
        if (intensity > 0.18) {
          // Higher volume kicks balls higher; crossing intensity >= 0.95 kicks over redLineY!
          const targetH = Math.min(h * 0.82, intensity * (floorY - redLineY + h * 0.14) * (0.75 + Math.random() * 0.45));
          const jumpV = -Math.sqrt(2 * gravity * Math.max(10, targetH));
          if (b.vy > -40) {
            b.vy = jumpV;
            b.vx += (Math.random() - 0.5) * 140 * intensity;
          }
        } else {
          // Calm gentle breathing bob at floor
          b.vy = -Math.abs(b.vy) * 0.35;
          b.vx *= 0.96;
        }
      } else if (intensity > 0.92 && Math.random() < dt * 3.5) {
        b.vy -= 210 * intensity;
      }

      px += b.vx * dt;
      py += b.vy * dt;

      // Walls
      if (px < r + 8) { px = r + 8; b.vx = Math.abs(b.vx) * 0.8; }
      if (px > w - r - 8) { px = w - r - 8; b.vx = -Math.abs(b.vx) * 0.8; }
      if (py < r + 58) { py = r + 58; b.vy = Math.abs(b.vy) * 0.6; }
      if (py > floorY - r) {
        py = floorY - r;
        b.vy = -Math.abs(b.vy) * 0.55;
        if (Math.abs(b.vy) < 18) b.vy = 0;
      }

      b.vx *= Math.pow(0.88, dt * 6);
      b.x = px / w;
      b.y = py / h;

      // Draw glossy sphere (turns muted coral if above red line)
      const overRed = py - r < redLineY;
      ctx.save();
      const grad = ctx.createRadialGradient(px - r * 0.32, py - r * 0.32, r * 0.1, px, py, r);
      if (overRed) {
        grad.addColorStop(0, '#fecaca');
        grad.addColorStop(0.6, '#f87171');
        grad.addColorStop(1, '#991b1b');
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, b.color);
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      // Cute subtle highlight
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(px - r * 0.3, py - r * 0.34, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floor glow bar representing class progress
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, floorY, w, h - floorY);
    const barGrad = ctx.createLinearGradient(0, 0, w, 0);
    barGrad.addColorStop(0, '#2dd4bf');
    barGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = isLoud ? '#ef4444' : barGrad;
    ctx.fillRect(0, floorY, w * state.progress, 6);
  }

  // =========================================================
  // THEME 3: 🚀 太空站充能 (PE Lineup / Cooldown Rocket Charge)
  // =========================================================
  _renderRocket(ctx, dt, state) {
    const { w, h } = this;
    const isQuiet = state.zone === 'quiet';
    const isLoud = state.zone === 'loud';
    const prog = state.progress;

    // Deep space backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070b18');
    bg.addColorStop(1, isLoud ? '#1f1622' : '#101d3b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Moving starfield
    for (const s of this.stars) {
      const sy = ((s.y + this.time * (this.rocketLift > 0 ? 0.35 : 0.015)) % 1) * h;
      ctx.fillStyle = `rgba(226, 232, 240, ${0.35 + 0.5 * Math.sin(this.time * 2 + s.phase)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const scale = Math.min(w / 700, h / 430, 1.32);
    const cx = w * 0.5;
    const padY = h * 0.84;

    ctx.save();
    ctx.translate(cx, padY);
    ctx.scale(scale, scale);

    // Launchpad platform
    ctx.fillStyle = '#334155';
    ctx.fillRect(-150, 0, 300, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-185, 16, 370, 22);

    // Left & Right Energy Pylons
    for (const dir of [-1, 1]) {
      const px = dir * 135;
      ctx.fillStyle = '#475569';
      ctx.fillRect(px - 12, -130, 24, 130);
      ctx.fillStyle = isLoud ? '#7f1d1d' : (isQuiet ? '#2dd4bf' : '#fbbf24');
      ctx.beginPath();
      ctx.arc(px, -134, 14, 0, Math.PI * 2);
      ctx.fill();

      // Charging energy beam (only steady & gorgeous when quiet!)
      if (isQuiet) {
        ctx.save();
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.72)';
        ctx.lineWidth = 4 + Math.sin(this.time * 8) * 1.5;
        ctx.beginPath();
        ctx.moveTo(px, -134);
        ctx.quadraticCurveTo(dir * 65, -134 + Math.sin(this.time * 6) * 12, dir * 34, -108);
        ctx.stroke();
        ctx.restore();
      } else if (isLoud && Math.sin(this.time * 24) > 0.3) {
        // Broken dull red interference line
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(px, -134);
        ctx.lineTo(dir * 75, -120);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Rocket vertical position (lifts during celebration!)
    const liftPx = this.rocketLift > 0 ? Math.pow(this.rocketLift, 2.2) * 260 : 0;
    const idleFloat = isQuiet ? Math.sin(this.time * 2.5) * 2.5 : 0;
    ctx.save();
    ctx.translate(0, -liftPx + idleFloat);

    // Subtle charge halo behind rocket
    if (!isLoud) {
      const halo = ctx.createRadialGradient(0, -110, 12, 0, -110, 95 + prog * 45);
      halo.addColorStop(0, `rgba(56, 189, 248, ${0.15 + prog * 0.35})`);
      halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -110, 95 + prog * 45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thruster glow (big fire ONLY on 100% launch celebration!)
    if (this.rocketLift > 0) {
      const flameH = 65 + Math.random() * 35;
      const fg = ctx.createLinearGradient(0, -18, 0, flameH);
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.5, '#fb923c');
      fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-22, -18);
      ctx.lineTo(22, -18);
      ctx.lineTo(0, flameH);
      ctx.closePath();
      ctx.fill();
    }

    // Fins
    ctx.fillStyle = isLoud ? '#64748b' : '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(-36, -64); ctx.lineTo(-64, -14); ctx.lineTo(-34, -22); ctx.closePath();
    ctx.moveTo(36, -64); ctx.lineTo(64, -14); ctx.lineTo(34, -22); ctx.closePath();
    ctx.fill();

    // Rocket body
    const bodyG = ctx.createLinearGradient(-40, 0, 40, 0);
    bodyG.addColorStop(0, '#cbd5e1');
    bodyG.addColorStop(0.5, '#f8fafc');
    bodyG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.moveTo(0, -210);
    ctx.bezierCurveTo(38, -165, 42, -90, 34, -20);
    ctx.lineTo(-34, -20);
    ctx.bezierCurveTo(-42, -90, -38, -165, 0, -210);
    ctx.fill();

    // Nose cone
    ctx.fillStyle = isLoud ? '#64748b' : '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -210);
    ctx.bezierCurveTo(22, -184, 28, -164, 30, -152);
    ctx.lineTo(-30, -152);
    ctx.bezierCurveTo(-28, -164, -22, -184, 0, -210);
    ctx.fill();

    // Cockpit window
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -120, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isLoud ? '#ef4444' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -120, 13, 0, Math.PI * 2);
    ctx.fill();

    // 5-segment Battery Meter inside Rocket Body
    const segCount = 5;
    for (let i = 0; i < segCount; i++) {
      const filled = prog >= (i + 0.5) / segCount;
      const sy = -42 - i * 12;
      ctx.fillStyle = filled ? (isLoud ? '#ef4444' : '#2dd4bf') : 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(-18, sy, 36, 8);
    }

    ctx.restore();
    ctx.restore();

    // Bottom caption
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(15, Math.round(w * 0.021))}px system-ui, "Noto Sans TC", sans-serif`;
    ctx.fillStyle = isLoud ? '#fca5a5' : (isQuiet ? '#7dd3fc' : '#fde68a');
    ctx.fillText(
      isLoud
        ? '⚠️ 訊號干擾！教室太吵導致火箭能源倒扣中'
        : (isQuiet ? `🚀 穩定充能中：${Math.round(prog * 100)}%（滿格自動點火升空！）` : '📡 音量偏高，充能暫停中…'),
      cx,
      h * 0.94
    );
    ctx.restore();
  }

  // =========================================================
  // THEME 4: 🚦 極簡分貝紅綠燈 (Mature Upper-Grade Studio Meter)
  // =========================================================
  _renderTraffic(ctx, dt, state) {
    const { w, h } = this;
    const isQuiet = state.zone === 'quiet';
    const isWarn = state.zone === 'warn';
    const isLoud = state.zone === 'loud';

    // Sleek dark slate studio backdrop
    ctx.fillStyle = '#0c1222';
    ctx.fillRect(0, 0, w, h);

    const compact = w < 640;
    const lightX = compact ? w * 0.24 : w * 0.24;
    const lightY = h * 0.54;
    const boxW = compact ? 74 : 104;
    const boxH = compact ? 196 : 264;

    // Traffic light housing
    ctx.save();
    ctx.fillStyle = '#162038';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    this._roundRect(ctx, lightX - boxW / 2, lightY - boxH / 2, boxW, boxH, 24);
    ctx.fill();
    ctx.stroke();

    const lensR = compact ? 22 : 30;
    const gap = compact ? 58 : 78;
    const lenses = [
      { y: lightY - gap, active: isLoud,  on: '#ef4444', off: '#3b151c', glow: 'rgba(239, 68, 68, 0.55)' },
      { y: lightY,       active: isWarn,  on: '#f59e0b', off: '#3a2b10', glow: 'rgba(245, 158, 11, 0.55)' },
      { y: lightY + gap, active: isQuiet, on: '#10b981', off: '#0d3326', glow: 'rgba(16, 185, 129, 0.55)' }
    ];

    for (const l of lenses) {
      if (l.active) {
        const g = ctx.createRadialGradient(lightX, l.y, lensR * 0.3, lightX, l.y, lensR * 2.1);
        g.addColorStop(0, l.glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lightX, l.y, lensR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = l.active ? l.on : l.off;
      ctx.beginPath();
      ctx.arc(lightX, l.y, lensR, 0, Math.PI * 2);
      ctx.fill();
      // Subtle specular ring
      ctx.strokeStyle = l.active ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // Right panel: Scientific Live dB Readout + Scrolling Waveform Graph
    const panelX = compact ? w * 0.44 : w * 0.38;
    const panelW = w - panelX - (compact ? 18 : 38);
    const panelTop = h * 0.25;
    const panelH = h * 0.62;

    ctx.save();
    ctx.fillStyle = 'rgba(22, 32, 56, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, panelX, panelTop, panelW, panelH, 18);
    ctx.fill();
    ctx.stroke();

    // Big crisp tabular dB number
    const statusColor = isLoud ? '#f87171' : (isWarn ? '#fbbf24' : '#34d399');
    ctx.fillStyle = statusColor;
    ctx.font = `800 ${compact ? 38 : 54}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(state.db)} dB`, panelX + 22, panelTop + (compact ? 50 : 68));

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 ${compact ? 12 : 14}px system-ui, "Noto Sans TC", sans-serif`;
    ctx.fillText(
      `底噪基準 ${state.ambientFloorDb} dB ｜ 警戒紅線 ${Math.round(state.loudDb)} dB`,
      panelX + 22,
      panelTop + (compact ? 72 : 94)
    );

    // Live Scrolling Waveform Chart
    const chartX = panelX + 18;
    const chartY = panelTop + (compact ? 88 : 114);
    const chartW = panelW - 36;
    const chartH = panelH - (compact ? 106 : 136);

    const minDb = 24;
    const maxDb = 95;
    const dbToY = (v) => chartY + chartH - ((Math.max(minDb, Math.min(maxDb, v)) - minDb) / (maxDb - minDb)) * chartH;

    // Threshold bands inside chart
    const loudY = dbToY(state.loudDb);
    const warnY = dbToY(state.warnDb);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    ctx.fillRect(chartX, chartY, chartW, Math.max(0, loudY - chartY));
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(chartX, loudY, chartW, Math.max(0, warnY - loudY));
    ctx.fillStyle = 'rgba(16, 185, 129, 0.07)';
    ctx.fillRect(chartX, warnY, chartW, Math.max(0, chartY + chartH - warnY));

    // Red dashed limit line
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(chartX, loudY);
    ctx.lineTo(chartX + chartW, loudY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Waveform polyline
    const hist = state.history || [];
    if (hist.length > 1) {
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const hx = chartX + (i / (hist.length - 1)) * chartW;
        const hy = dbToY(hist[i]);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.strokeStyle = statusColor;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Area fill under curve
      ctx.lineTo(chartX + chartW, chartY + chartH);
      ctx.lineTo(chartX, chartY + chartH);
      ctx.closePath();
      const fillG = ctx.createLinearGradient(0, chartY, 0, chartY + chartH);
      fillG.addColorStop(0, isLoud ? 'rgba(239,68,68,0.28)' : (isWarn ? 'rgba(245,158,11,0.22)' : 'rgba(16,185,129,0.26)'));
      fillG.addColorStop(1, 'rgba(16,185,129,0)');
      ctx.fillStyle = fillG;
      ctx.fill();
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
