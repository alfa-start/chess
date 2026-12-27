/* =====================================================================
   sound.js — Web Audio API chess sound synthesizer (100% offline)
   No .mp3 files required.
   ===================================================================== */
(function (global) {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function clickTone(freq, dur, vol, type) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.42), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq || 1000, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  const Sound = {
    setEnabled(val) { enabled = !!val; },
    isEnabled() { return enabled; },
    move() {
      clickTone(210, 0.075, 0.22, 'triangle');
      noiseBurst(0.04, 0.14, 1400);
    },
    capture() {
      clickTone(165, 0.11, 0.30, 'triangle');
      noiseBurst(0.075, 0.28, 950);
    },
    castle() {
      clickTone(220, 0.07, 0.20, 'triangle');
      noiseBurst(0.04, 0.12, 1300);
      setTimeout(() => {
        clickTone(200, 0.07, 0.18, 'triangle');
        noiseBurst(0.04, 0.12, 1200);
      }, 90);
    },
    check() {
      clickTone(520, 0.12, 0.18, 'sine');
      setTimeout(() => clickTone(680, 0.16, 0.14, 'sine'), 45);
    },
    promote() {
      clickTone(340, 0.09, 0.2, 'triangle');
      setTimeout(() => clickTone(510, 0.13, 0.2, 'sine'), 55);
    },
    gameStart() {
      clickTone(330, 0.12, 0.14, 'sine');
      setTimeout(() => clickTone(440, 0.18, 0.16, 'sine'), 90);
    },
    gameOver() {
      clickTone(440, 0.18, 0.16, 'sine');
      setTimeout(() => clickTone(349, 0.18, 0.16, 'sine'), 120);
      setTimeout(() => clickTone(293, 0.32, 0.18, 'sine'), 240);
    },
    illegal() {
      clickTone(140, 0.09, 0.18, 'sawtooth');
    }
  };

  global.Sound = Sound;
})(typeof window !== 'undefined' ? window : globalThis);
