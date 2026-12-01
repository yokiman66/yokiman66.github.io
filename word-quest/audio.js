// ============================================================================
// 单词勇者：魔方大陆 — WebAudio 合成音效 + BGM 自动闪避 + Web Speech 英语真声朗读
// ============================================================================
window.WQ_Audio = (() => {
  let ctx = null;
  let mutedSfx = false;
  let mutedVoice = false;
  let bgmOn = true;
  let bgmTimer = null;
  let duckUntil = 0;
  let enVoice = null;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // 挑选最清晰自然的英语发音人
  function pickBestVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;
    const prefer = [
      v => /Google US English/i.test(v.name),
      v => /Samantha|Aria|Jenny|Guy|Daniel/i.test(v.name) && /^en/i.test(v.lang),
      v => /^en[-_]US/i.test(v.lang) && !/compact/i.test(v.name),
      v => /^en[-_]GB/i.test(v.lang),
      v => /^en/i.test(v.lang)
    ];
    for (const fn of prefer) {
      const hit = voices.find(fn);
      if (hit) { enVoice = hit; return; }
    }
  }
  if ('speechSynthesis' in window) {
    pickBestVoice();
    window.speechSynthesis.onvoiceschanged = pickBestVoice;
  }

  function speak(text, rate = 0.9) {
    if (mutedVoice || !text || !('speechSynthesis' in window)) return;
    try {
      if (!enVoice) pickBestVoice();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = enVoice ? enVoice.lang : 'en-US';
      if (enVoice) u.voice = enVoice;
      u.rate = rate;
      u.pitch = 1.04;
      u.volume = 1.0;
      // 自动压低背景音乐，保证孩子听清每个音节
      duckUntil = performance.now() + Math.max(1100, text.length * 85);
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function tone(freq, dur = 0.12, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (mutedSfx) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur = 0.12, vol = 0.12, delay = 0) {
    if (mutedSfx) return;
    const ac = ensureCtx();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    const g = ac.createGain();
    const t0 = ac.currentTime + delay;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t0);
  }

  // 欢快五声音阶卡林巴琴音（连字母时一步一音阶）
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00];

  const sfx = {
    step(idx) {
      const f = SCALE[Math.min(idx, SCALE.length - 1)];
      tone(f, 0.14, 'triangle', 0.18);
      tone(f * 2, 0.08, 'sine', 0.06);
    },
    undo() {
      tone(420, 0.08, 'sine', 0.11, 290);
    },
    invalid() {
      tone(220, 0.12, 'sawtooth', 0.09, 165);
      tone(175, 0.14, 'sawtooth', 0.08, 140, 0.08);
    },
    hint() {
      tone(784, 0.11, 'sine', 0.14);
      tone(1046.5, 0.18, 'triangle', 0.16, null, 0.07);
    },
    shuffle() {
      [392, 493.88, 587.33, 783.99].forEach((f, i) => tone(f, 0.09, 'triangle', 0.12, null, i * 0.04));
    },
    attack(isCrit = false) {
      tone(240, 0.14, 'sawtooth', 0.15, 680);
      noiseBurst(0.14, isCrit ? 0.22 : 0.14, 0.07);
      if (isCrit) {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, null, 0.06 + i * 0.035));
      } else {
        tone(150, 0.18, 'triangle', 0.2, 65, 0.08);
      }
    },
    heal() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.22, 'sine', 0.14, null, i * 0.055);
      });
    },
    skill() {
      tone(880, 0.15, 'sawtooth', 0.11, 320);
      tone(1318.5, 0.2, 'triangle', 0.15, 660, 0.06);
      noiseBurst(0.12, 0.12, 0.05);
    },
    ultimate() {
      [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.3, 'triangle', 0.16, null, i * 0.045);
      });
      noiseBurst(0.28, 0.22, 0.22);
    },
    shieldBlock() {
      tone(620, 0.1, 'triangle', 0.16, 920);
      tone(920, 0.14, 'sine', 0.12, null, 0.05);
    },
    hurt() {
      noiseBurst(0.16, 0.18);
      tone(160, 0.2, 'sawtooth', 0.16, 72);
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const delays = [0, 0.09, 0.18, 0.28, 0.42, 0.53];
      notes.forEach((f, i) => tone(f, i === 5 ? 0.38 : 0.16, 'triangle', 0.18, null, delays[i]));
    },
    relic() {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 0.2, 'sine', 0.15, null, i * 0.06));
    },
    boss() {
      [196, 185, 164.81, 146.83].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.14, null, i * 0.11));
    },
    warnTick() {
      tone(880, 0.055, 'square', 0.06, 660);
    },
    parry() {
      tone(1046.5, 0.1, 'triangle', 0.2, 1567.98);
      tone(1318.5, 0.22, 'sine', 0.18, null, 0.05);
      noiseBurst(0.12, 0.16, 0.02);
    },
    stagger() {
      [587.33, 880, 1174.66].forEach((f, i) => tone(f, 0.16, 'triangle', 0.17, null, i * 0.04));
      noiseBurst(0.18, 0.2, 0.04);
    },
    bombExplode() {
      noiseBurst(0.28, 0.26);
      tone(120, 0.28, 'sawtooth', 0.22, 42);
    }
  };

  // 轻柔奇幻八音盒背景旋律（自动在英语朗读时静音避让）
  const BGM_MELODY = [
    523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 0,
    440.00, 523.25, 659.25, 523.25, 493.88, 587.33, 392.00, 0
  ];
  let bgmStep = 0;

  function startBgm() {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (mutedSfx || !bgmOn || document.hidden) return;
      if (performance.now() < duckUntil) return;
      if (!ctx || ctx.state !== 'running') return;
      const f = BGM_MELODY[bgmStep % BGM_MELODY.length];
      bgmStep++;
      if (f > 0) {
        tone(f, 0.26, 'sine', 0.028);
      }
    }, 360);
  }

  function setState(opts = {}) {
    if (typeof opts.mutedSfx === 'boolean') mutedSfx = opts.mutedSfx;
    if (typeof opts.mutedVoice === 'boolean') mutedVoice = opts.mutedVoice;
    if (typeof opts.bgmOn === 'boolean') bgmOn = opts.bgmOn;
  }

  function getState() {
    return { mutedSfx, mutedVoice, bgmOn };
  }

  return { ensureCtx, speak, sfx, startBgm, setState, getState };
})();
