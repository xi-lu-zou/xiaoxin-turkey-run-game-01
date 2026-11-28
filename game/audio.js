'use strict';
/* Turkey Run — tiny WebAudio sound effects, all synthesized, no audio files. */
window.TR = window.TR || {};

TR.audio = (function () {
  let ctx = null;

  function ensureContext() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (err) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freqFrom, freqTo, seconds, type, volume) {
    const ac = ensureContext();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const now = ac.currentTime;
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freqFrom, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
      gain.gain.setValueAtTime(volume || 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + seconds);
    } catch (err) { /* sound is decoration; never break the game */ }
  }

  return {
    unlock: function () { ensureContext(); },
    gobble: function () { tone(420, 180, 0.07, 'square', 0.05); setTimeout(function () { tone(420, 180, 0.07, 'square', 0.05); }, 90); setTimeout(function () { tone(500, 200, 0.09, 'square', 0.05); }, 180); },
    jump: function () { tone(300, 660, 0.14, 'square', 0.045); },
    eatCorn: function () { tone(880, 1320, 0.09, 'sine', 0.06); },
    eatPepper: function () { tone(520, 1560, 0.22, 'sawtooth', 0.05); },
    stumble: function () { tone(220, 70, 0.28, 'sawtooth', 0.07); },
    caught: function () { tone(392, 392, 0.16, 'square', 0.05); setTimeout(function () { tone(330, 330, 0.16, 'square', 0.05); }, 170); setTimeout(function () { tone(262, 196, 0.34, 'square', 0.05); }, 340); },
    escaped: function () { tone(523, 523, 0.12, 'sine', 0.06); setTimeout(function () { tone(659, 659, 0.12, 'sine', 0.06); }, 120); setTimeout(function () { tone(784, 1046, 0.26, 'sine', 0.06); }, 240); }
  };
})();
