// js/app.js — 教室安靜魔法牆主控制器（防調皮鬼倒扣機制＋底噪校準＋跨班圖鑑＋全螢幕大牆）

import { ClassroomStore, PRESETS, DRAIN_MODES, CREATURES } from './store.js';
import { SoundEngine } from './audio.js';
import { StageRenderer } from './themes.js';

const store = new ClassroomStore();
const sound = new SoundEngine();
const canvas = document.getElementById('stage-canvas');
const renderer = new StageRenderer(canvas);

// DOM References
const el = {
  classSelect: document.getElementById('class-select'),
  starCount: document.getElementById('star-count'),
  dexProgress: document.getElementById('dex-progress'),
  btnDex: document.getElementById('btn-dex'),
  btnMute: document.getElementById('btn-mute'),
  btnFullscreen: document.getElementById('btn-fullscreen'),

  statusPill: document.getElementById('status-pill'),
  statusText: document.getElementById('status-text'),
  dbReadout: document.getElementById('db-readout'),
  progressLabel: document.getElementById('progress-label'),
  timerLabel: document.getElementById('timer-label'),
  progressFill: document.getElementById('progress-fill'),
  rewardChip: document.getElementById('reward-chip'),
  rewardText: document.getElementById('reward-text'),

  btnFsPause: document.getElementById('btn-fs-pause'),
  btnFsCalib: document.getElementById('btn-fs-calib'),
  btnFsExit: document.getElementById('btn-fs-exit'),

  micNotice: document.getElementById('mic-notice'),
  btnMic: document.getElementById('btn-mic'),
  btnToggleRun: document.getElementById('btn-toggle-run'),
  btnCalib: document.getElementById('btn-calib'),
  floorReadout: document.getElementById('floor-readout'),
  btnReset: document.getElementById('btn-reset'),
  sensSlider: document.getElementById('sens-slider'),
  sensVal: document.getElementById('sens-val'),

  simBar: document.getElementById('sim-bar'),
  simSlider: document.getElementById('sim-slider'),
  simVal: document.getElementById('sim-val'),

  hatchModal: document.getElementById('hatch-modal'),
  btnCloseHatch: document.getElementById('btn-close-hatch'),
  hatchAvatar: document.getElementById('hatch-avatar'),
  hatchRarity: document.getElementById('hatch-rarity'),
  hatchName: document.getElementById('hatch-name'),
  hatchLore: document.getElementById('hatch-lore'),
  hatchReward: document.getElementById('hatch-reward'),
  btnHatchAgain: document.getElementById('btn-hatch-again'),
  btnHatchDex: document.getElementById('btn-hatch-dex'),

  dexModal: document.getElementById('dex-modal'),
  btnCloseDex: document.getElementById('btn-close-dex'),
  statStars: document.getElementById('stat-stars'),
  statHatches: document.getElementById('stat-hatches'),
  statMinutes: document.getElementById('stat-minutes'),
  dexGrid: document.getElementById('dex-grid'),
  rewardsInput: document.getElementById('rewards-input'),
  btnSaveRewards: document.getElementById('btn-save-rewards'),
  newClassInput: document.getElementById('new-class-input'),
  btnAddClass: document.getElementById('btn-add-class'),
  btnDelClass: document.getElementById('btn-del-class')
};

// Runtime Session State
const appState = {
  running: false,
  progress: 0,       // 0..1
  streakSec: 0,      // continuous quiet streak seconds
  roundQuietSec: 0,  // total quiet seconds earned this round
  loudGraceTimer: 0, // 0.45s grace period so dropping a pencil won't punish instantly!
  zone: 'quiet',     // 'quiet' | 'warn' | 'loud'
  draining: false,
  lastFrameTime: performance.now(),
  quietSaveAcc: 0
};

function formatTime(totalSec) {
  const s = Math.max(0, Math.ceil(totalSec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function showNotice(msg) {
  if (!msg) {
    el.micNotice.hidden = true;
    return;
  }
  el.micNotice.textContent = msg;
  el.micNotice.hidden = false;
}

function getThresholds() {
  const s = store.data.settings;
  const preset = PRESETS[s.preset] || PRESETS.study;
  const floor = s.ambientFloorDb || 34;
  return {
    floor,
    warnDb: floor + preset.warnOffset,
    loudDb: floor + preset.loudOffset,
    preset
  };
}

function syncHeaderUI() {
  const cls = store.getActiveClass();
  const s = store.data.settings;

  // Populate class select
  el.classSelect.innerHTML = store.data.classes
    .map((c) => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${c.name}</option>`)
    .join('');

  el.starCount.textContent = cls.stars || 0;
  const unlockedCount = Object.keys(cls.dex || {}).length;
  el.dexProgress.textContent = `${unlockedCount}/${CREATURES.length}`;
  el.rewardText.textContent = store.getCurrentReward();

  el.btnMute.textContent = s.muted ? '🔇 靜音中' : '🔊 音效開';
  el.floorReadout.textContent = s.ambientFloorDb;
  el.sensSlider.value = s.sensitivity;
  el.sensVal.textContent = s.sensitivity;

  // Sync active tabs
  document.querySelectorAll('#theme-tabs .pill-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === s.theme);
  });
  document.querySelectorAll('#preset-tabs .pill-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === s.preset);
  });
  document.querySelectorAll('#duration-tabs .pill-tab').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.sec) === Number(s.durationSec));
  });
  document.querySelectorAll('#drain-tabs .pill-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.drain === s.drainMode);
  });

  syncRunButtons();
}

function syncRunButtons() {
  el.btnMic.textContent = sound.micActive ? '🛑 關閉麥克風' : '🎙️ 開啟麥克風並開始';
  el.btnToggleRun.textContent = appState.running ? '⏸️ 暫停充能' : '▶️ 開始充能';
  el.btnFsPause.textContent = appState.running ? '⏸️ 暫停' : '▶️ 繼續';
}

function resetRound(keepRunning = false) {
  appState.progress = 0;
  appState.streakSec = 0;
  appState.roundQuietSec = 0;
  appState.loudGraceTimer = 0;
  appState.draining = false;
  if (!keepRunning) appState.running = false;
  syncRunButtons();
}

function openHatchModal(result) {
  const { creature, isNew, reward } = result;
  el.hatchAvatar.textContent = creature.emoji;
  el.hatchAvatar.style.background = `radial-gradient(circle at 30% 30%, ${creature.color}44, ${creature.bg})`;
  el.hatchRarity.textContent = isNew
    ? `✨ 全新神獸解鎖・${creature.rarity}`
    : `⭐ 再次相遇・${creature.rarity}（榮譽星 +1）`;
  el.hatchName.textContent = creature.name;
  el.hatchLore.textContent = creature.lore;
  el.hatchReward.textContent = reward;
  el.hatchModal.hidden = false;
}

function renderDexModal() {
  const cls = store.getActiveClass();
  el.statStars.textContent = cls.stars || 0;
  el.statHatches.textContent = cls.hatches || 0;
  const mins = Math.floor((cls.totalQuietSeconds || 0) / 60);
  const secs = (cls.totalQuietSeconds || 0) % 60;
  el.statMinutes.textContent = mins > 0 ? `${mins}分${secs}秒` : `${secs}秒`;

  el.dexGrid.innerHTML = CREATURES.map((c) => {
    const count = (cls.dex && cls.dex[c.id]) || 0;
    const unlocked = count > 0;
    return `
      <div class="dex-item ${unlocked ? '' : 'locked'}" title="${unlocked ? c.lore : '安靜充能滿 100% 即可孵化解鎖！'}">
        <div class="dex-emoji">${unlocked ? c.emoji : '🥚'}</div>
        <div class="dex-name">${unlocked ? c.name : '？？？'}</div>
        <div class="dex-meta">${unlocked ? `${c.rarity}・已孵化 ${count} 次` : `${c.rarity}・尚未發現`}</div>
      </div>
    `;
  }).join('');

  el.rewardsInput.value = store.data.rewards.join('\n');
}

// =========================================================
// Event Listeners
// =========================================================
el.classSelect.addEventListener('change', (e) => {
  store.setActiveClass(e.target.value);
  resetRound(false);
  syncHeaderUI();
});

el.btnMute.addEventListener('click', () => {
  store.updateSetting('muted', !store.data.settings.muted);
  syncHeaderUI();
});

el.rewardChip.addEventListener('click', () => {
  store.cycleReward();
  syncHeaderUI();
});

el.btnMic.addEventListener('click', async () => {
  if (sound.micActive) {
    sound.stopMic();
    appState.running = false;
    showNotice('已關閉麥克風，可隨時再次開啟或使用下方模擬拉桿。');
    syncRunButtons();
    return;
  }
  const ok = await sound.startMic();
  if (ok) {
    showNotice('');
    appState.running = true;
  } else {
    showNotice(sound.micError);
    appState.running = true; // Still start in simulation mode so teacher can test immediately!
  }
  syncRunButtons();
});

el.btnToggleRun.addEventListener('click', () => {
  appState.running = !appState.running;
  syncRunButtons();
});

el.btnFsPause.addEventListener('click', () => {
  appState.running = !appState.running;
  syncRunButtons();
});

function triggerCalibration() {
  showNotice('');
  sound.startCalibration((newFloor) => {
    store.updateSetting('ambientFloorDb', newFloor);
    syncHeaderUI();
    showNotice(`✅ 底噪校準完成！已將目前教室背景音 ${newFloor} dB 設為安靜基準，自動濾除冷氣電扇聲。`);
    setTimeout(() => {
      if (el.micNotice.textContent.startsWith('✅ 底噪校準完成')) showNotice('');
    }, 5000);
  });
}

el.btnCalib.addEventListener('click', triggerCalibration);
el.btnFsCalib.addEventListener('click', triggerCalibration);

el.btnReset.addEventListener('click', () => {
  resetRound(appState.running);
});

el.sensSlider.addEventListener('input', (e) => {
  const v = Number(e.target.value);
  store.updateSetting('sensitivity', v);
  el.sensVal.textContent = v;
});

document.querySelectorAll('#theme-tabs .pill-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    store.updateSetting('theme', btn.dataset.theme);
    syncHeaderUI();
  });
});

document.querySelectorAll('#preset-tabs .pill-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.preset;
    store.updateSetting('preset', id);
    if (PRESETS[id] && PRESETS[id].defaultMuted) {
      store.updateSetting('muted', true);
    }
    syncHeaderUI();
  });
});

document.querySelectorAll('#duration-tabs .pill-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const sec = Number(btn.dataset.sec);
    store.updateSetting('durationSec', sec);
    resetRound(appState.running);
    syncHeaderUI();
  });
});

document.querySelectorAll('#drain-tabs .pill-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    store.updateSetting('drainMode', btn.dataset.drain);
    syncHeaderUI();
  });
});

// Simulation slider & quick test buttons
el.simSlider.addEventListener('input', (e) => {
  const v = Number(e.target.value);
  if (sound.micActive) sound.stopMic();
  sound.setSimDb(v);
  el.simVal.textContent = `${v} dB`;
  syncRunButtons();
});

document.querySelectorAll('[data-sim-db]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const v = Number(btn.dataset.simDb);
    if (sound.micActive) sound.stopMic();
    sound.setSimDb(v);
    el.simSlider.value = v;
    el.simVal.textContent = `${v} dB`;
    if (!appState.running) appState.running = true;
    syncRunButtons();
  });
});

// Fullscreen toggle (CSS full-wall + native Fullscreen API when supported)
function toggleFullscreen(forceOff = false) {
  const goingFull = forceOff ? false : !document.body.classList.contains('is-fullscreen');
  document.body.classList.toggle('is-fullscreen', goingFull);
  if (goingFull && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else if (!goingFull && document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
  setTimeout(() => renderer.resize(), 60);
}

el.btnFullscreen.addEventListener('click', () => toggleFullscreen(false));
el.btnFsExit.addEventListener('click', () => toggleFullscreen(true));
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    document.body.classList.remove('is-fullscreen');
    setTimeout(() => renderer.resize(), 60);
  }
});

// Modals
el.btnCloseHatch.addEventListener('click', () => {
  el.hatchModal.hidden = true;
  resetRound(false);
});

el.btnHatchAgain.addEventListener('click', () => {
  el.hatchModal.hidden = true;
  resetRound(true);
});

el.btnHatchDex.addEventListener('click', () => {
  el.hatchModal.hidden = true;
  resetRound(false);
  renderDexModal();
  el.dexModal.hidden = false;
});

el.btnDex.addEventListener('click', () => {
  renderDexModal();
  el.dexModal.hidden = false;
});

el.btnCloseDex.addEventListener('click', () => {
  el.dexModal.hidden = true;
});

el.dexModal.addEventListener('click', (e) => {
  if (e.target === el.dexModal) el.dexModal.hidden = true;
});

el.btnSaveRewards.addEventListener('click', () => {
  const lines = el.rewardsInput.value.split('\n');
  store.setRewards(lines);
  syncHeaderUI();
  el.btnSaveRewards.textContent = '✅ 已儲存！';
  setTimeout(() => { el.btnSaveRewards.textContent = '💾 儲存獎勵清單'; }, 1500);
});

el.btnAddClass.addEventListener('click', () => {
  const name = el.newClassInput.value.trim();
  if (!name) return;
  store.addClass(name);
  el.newClassInput.value = '';
  resetRound(false);
  syncHeaderUI();
  renderDexModal();
});

el.btnDelClass.addEventListener('click', () => {
  const cls = store.getActiveClass();
  if (store.data.classes.length <= 1) {
    alert('至少需要保留一個班級喔！');
    return;
  }
  if (confirm(`確定要刪除「${cls.name}」的星星與神獸圖鑑紀錄嗎？`)) {
    store.deleteClass(cls.id);
    resetRound(false);
    syncHeaderUI();
    renderDexModal();
  }
});

// =========================================================
// Main 60fps Loop
// =========================================================
function loop(now) {
  const dt = Math.min(0.08, Math.max(0.001, (now - appState.lastFrameTime) / 1000));
  appState.lastFrameTime = now;

  const s = store.data.settings;
  const db = sound.update(dt, s.sensitivity);
  const { floor, warnDb, loudDb, preset } = getThresholds();

  // Determine noise zone
  if (db >= loudDb) {
    appState.zone = 'loud';
  } else if (db >= warnDb) {
    appState.zone = 'warn';
  } else {
    appState.zone = 'quiet';
  }

  // Anti-Troll Progress & Grace Period Mechanics
  appState.draining = false;
  if (appState.running && !sound.calibrating && el.hatchModal.hidden) {
    const targetSec = Math.max(5, Number(s.durationSec) || 180);
    const drainCfg = DRAIN_MODES[s.drainMode] || DRAIN_MODES.normal;

    if (appState.zone === 'quiet') {
      appState.loudGraceTimer = Math.max(0, appState.loudGraceTimer - dt * 2);
      appState.streakSec += dt;
      appState.roundQuietSec += dt;
      appState.progress = Math.min(1, appState.progress + dt / targetSec);

      // Persist quiet time every 5s gently
      appState.quietSaveAcc += dt;
      if (appState.quietSaveAcc >= 5) {
        store.addQuietSeconds(Math.round(appState.quietSaveAcc));
        store.save();
        appState.quietSaveAcc = 0;
      }

      // Check 100% Hatch Completion!
      if (appState.progress >= 1) {
        appState.running = false;
        const result = store.recordHatch(appState.quietSaveAcc);
        appState.quietSaveAcc = 0;
        syncHeaderUI();
        renderer.triggerCelebration(s.theme);
        sound.playCelebrateChime(s.muted);
        openHatchModal(result);
      }
    } else if (appState.zone === 'warn') {
      // Yellow zone: pause charging cleanly (encourages quiet without unfair drain)
      appState.loudGraceTimer = Math.max(0, appState.loudGraceTimer - dt);
    } else {
      // Red zone: 0.45s grace period so dropping a pencil doesn't instantly punish!
      appState.loudGraceTimer += dt;
      if (appState.loudGraceTimer >= 0.45) {
        appState.draining = true;
        appState.streakSec = 0;
        const drainPerSec = (1 / targetSec) * drainCfg.mult * preset.drainRate;
        appState.progress = Math.max(0, appState.progress - drainPerSec * dt);
        if (s.warnSound) sound.playSoftWarn(s.muted);
      }
    }
  }

  // Update HUD DOM
  const pct = Math.round(appState.progress * 100);
  const remainSec = (1 - appState.progress) * (Number(s.durationSec) || 180);

  el.dbReadout.textContent = `${Math.round(db)} dB`;
  el.progressLabel.textContent = appState.draining
    ? `⚠️ 能量倒扣中 ${pct}%`
    : `✨ 安靜能量 ${pct}%`;
  el.timerLabel.textContent = `還需 ${formatTime(remainSec)} ｜ 連靜 ${formatTime(appState.streakSec)}`;
  el.progressFill.style.width = `${pct}%`;
  el.progressFill.classList.toggle('is-draining', appState.draining);

  el.statusPill.classList.remove('zone-quiet', 'zone-warn', 'zone-loud');
  el.statusPill.classList.add(`zone-${appState.zone}`);

  if (sound.calibrating) {
    el.statusText.textContent = '🎯 環境底噪校準中…';
  } else if (!appState.running) {
    el.statusText.textContent = '⏸️ 待命中・按「開始」啟動';
  } else if (appState.zone === 'loud') {
    el.statusText.textContent = appState.draining ? '⚠️ 太大聲！進度倒扣中' : '⚠️ 聲音超標！請安靜';
  } else if (appState.zone === 'warn') {
    el.statusText.textContent = '🤫 小聲一點喔（暫停充能）';
  } else {
    el.statusText.textContent = sound.micActive ? '😌 超級安靜・即時監測中' : '😌 超級安靜・模擬充能中';
  }

  // Render Canvas Theme
  renderer.render(dt, {
    theme: s.theme,
    zone: appState.zone,
    progress: appState.progress,
    draining: appState.draining,
    running: appState.running,
    db,
    ambientFloorDb: floor,
    warnDb,
    loudDb,
    history: sound.history,
    calibrating: sound.calibrating,
    calibProgress: sound.calibTimer / sound.calibDuration
  });

  requestAnimationFrame(loop);
}

// Init
window.addEventListener('resize', () => renderer.resize());
syncHeaderUI();
renderer.resize();
requestAnimationFrame(loop);

// Register Service Worker for offline PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
