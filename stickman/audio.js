(() => {
  const SM = (window.SM = window.SM || {});

  let actx = null;
  function ensureAudio() {
    if (SM.saveData.muted) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch { return null; }
  }

  function beep(freq, dur, type = 'square', vol = 0.055, slide = 0, delay = 0) {
    const a = ensureAudio();
    if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.01);
  }

  function noiseBurst(dur = 0.12, vol = 0.06, highpass = 600) {
    const a = ensureAudio();
    if (!a) return;
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const flt = a.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.value = highpass;
    const g = a.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    src.connect(flt); flt.connect(g); g.connect(a.destination);
    src.start();
  }

  SM.ensureAudio = ensureAudio;

  SM.sfx = {
    jump: () => beep(390, 0.13, 'triangle', 0.07, 260),
    djump: () => { beep(540, 0.11, 'square', 0.045, 320); beep(760, 0.12, 'triangle', 0.04, 240, 0.05); },
    tjump: () => { beep(680, 0.11, 'square', 0.05, 360); beep(980, 0.14, 'sine', 0.05, 280, 0.045); },
    slide: () => noiseBurst(0.11, 0.045, 900),
    dash: () => { noiseBurst(0.18, 0.07, 1400); beep(280, 0.18, 'sawtooth', 0.05, 520); },
    slash: () => { noiseBurst(0.14, 0.06, 1800); beep(720, 0.14, 'sawtooth', 0.05, -420); },
    smash: () => { noiseBurst(0.16, 0.09, 300); beep(160, 0.14, 'sawtooth', 0.07, -110); beep(520, 0.1, 'square', 0.04, 180, 0.04); },
    slam: () => { noiseBurst(0.19, 0.085, 220); beep(135, 0.19, 'triangle', 0.095, -85); },
    slamBounce: () => { beep(260, 0.22, 'triangle', 0.09, 680); beep(580, 0.15, 'square', 0.045, 320, 0.05); },
    stomp: () => { beep(300, 0.09, 'triangle', 0.08, 380); beep(680, 0.12, 'square', 0.045, 220, 0.06); },
    spring: () => { beep(240, 0.24, 'sine', 0.09, 640); beep(480, 0.16, 'triangle', 0.05, 420, 0.05); },
    mushroom: () => { beep(300, 0.20, 'sine', 0.08, 480); beep(620, 0.12, 'sine', 0.045, 220, 0.05); },
    boost: () => { noiseBurst(0.16, 0.065, 1600); beep(420, 0.22, 'sawtooth', 0.055, 680); },
    railSpark: () => noiseBurst(0.045, 0.024, 2800),
    coin: (c = 0) => {
      const mul = Math.pow(1.045, Math.min(c, 12));
      beep(880 * mul, 0.07, 'square', 0.04);
      beep(1175 * mul, 0.12, 'triangle', 0.05, 0, 0.055);
    },
    nearMiss: () => { beep(720, 0.08, 'sine', 0.05, 360); beep(1080, 0.1, 'triangle', 0.04, 240, 0.05); },
    powerup: () => { beep(523, 0.09, 'triangle', 0.06); beep(659, 0.09, 'triangle', 0.06, 0, 0.07); beep(1046, 0.18, 'triangle', 0.07, 0, 0.14); },
    midas: () => { [659, 880, 1046, 1318, 1568].forEach((f, i) => beep(f, 0.14, 'triangle', 0.065, 80, i * 0.045)); },
    slowmo: () => { beep(680, 0.28, 'sine', 0.075, -420); beep(340, 0.26, 'triangle', 0.05, -140, 0.06); },
    jetpack: () => { noiseBurst(0.24, 0.07, 500); beep(180, 0.25, 'sawtooth', 0.055, 340); },
    shieldBreak: () => { noiseBurst(0.22, 0.09, 800); beep(620, 0.22, 'sawtooth', 0.06, -420); },
    fever: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, 0.14, 'sawtooth', 0.045, 40, i * 0.055)); },
    level: () => { [587, 740, 880, 1175].forEach((f, i) => beep(f, 0.13, 'triangle', 0.06, 0, i * 0.08)); },
    mission: () => { [660, 880, 1320].forEach((f, i) => beep(f, 0.14, 'sine', 0.065, 0, i * 0.07)); },
    achievement: () => { [523, 659, 784, 1046, 1568].forEach((f, i) => beep(f, 0.18, 'triangle', 0.07, 0, i * 0.075)); },
    bossWarn: () => { [220, 180, 220].forEach((f, i) => beep(f, 0.18, 'sawtooth', 0.065, -40, i * 0.22)); },
    parry: () => { beep(640, 0.10, 'square', 0.06, 560); beep(1180, 0.14, 'triangle', 0.07, 240, 0.04); },
    bossHit: () => { noiseBurst(0.22, 0.10, 260); beep(210, 0.24, 'sawtooth', 0.08, -120); beep(420, 0.12, 'square', 0.05, 160, 0.05); },
    bossDefeat: () => {
      noiseBurst(0.45, 0.12, 180);
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, 0.18, 'sawtooth', 0.055, 60, i * 0.065));
    },
    cardPick: () => { beep(587, 0.09, 'triangle', 0.06); beep(880, 0.15, 'triangle', 0.07, 120, 0.065); },
    timePenalty: () => { noiseBurst(0.20, 0.085, 350); beep(240, 0.26, 'sawtooth', 0.07, -140); },
    hit: () => { noiseBurst(0.28, 0.1, 200); beep(190, 0.38, 'sawtooth', 0.08, -140); },
    buy: () => { beep(740, 0.08, 'triangle', 0.06); beep(1109, 0.16, 'triangle', 0.07, 0, 0.08); },
  };

  // 轻量级动态律动 BGM（支持狂热 & Boss 战变奏）
  let bgmTimer = 0, bgmStep = 0;
  const BGM_BASS = [110, 110, 131, 147, 165, 147, 131, 98];
  const BGM_LEAD = [440, 0, 523, 587, 659, 0, 587, 523, 440, 0, 392, 440, 523, 659, 587, 0];
  const BOSS_BASS = [98, 98, 116, 131, 147, 131, 116, 87];
  const BOSS_LEAD = [392, 466, 0, 523, 587, 523, 466, 392, 349, 392, 466, 0, 523, 587, 698, 0];

  SM.resetBGM = function () { bgmTimer = 0; bgmStep = 0; };
  SM.updateBGM = function (dt, ctxState) {
    if (SM.saveData.muted || ctxState.state !== 'play' || ctxState.dead) return;
    const isBoss = !!ctxState.bossActive;
    const isFever = ctxState.feverTimer > 0;
    const stepDur = isFever ? 0.12 : (isBoss ? 0.135 : Math.max(0.145, 0.185 - (ctxState.level - 1) * 0.006));
    bgmTimer += dt;
    if (bgmTimer >= stepDur) {
      bgmTimer -= stepDur;
      const bassArr = isBoss ? BOSS_BASS : BGM_BASS;
      const leadArr = isBoss ? BOSS_LEAD : BGM_LEAD;
      const bassF = bassArr[bgmStep % bassArr.length];
      beep(bassF, stepDur * 0.75, isBoss ? 'sawtooth' : 'triangle', isBoss ? 0.022 : 0.028);
      if (bgmStep % 2 === 0) beep(65, 0.06, 'sine', 0.035, -35);
      else noiseBurst(0.035, 0.015, 3200);
      const leadF = leadArr[bgmStep % leadArr.length];
      if (leadF > 0) beep(leadF * (isFever ? 1.25 : 1), stepDur * 0.6, 'square', 0.016);
      bgmStep = (bgmStep + 1) % 16;
    }
  };
})();
