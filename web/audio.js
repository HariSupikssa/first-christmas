'use strict';
// Music-box synthesiser. Everything is generated in the browser: no audio files, no licences.
(function () {
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = (name) => {
    const m = /^([A-G])([#b]?)(\d)$/.exec(name);
    const semis = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
    return 261.6256 * Math.pow(2, semis / 12);
  };

  let ctx = null;
  let master = null;
  let bus = null;          // per-song gain, so a song can be cut off cleanly
  let timers = [];
  let current = -1;
  let playing = false;
  let muted = false;
  try { muted = localStorage.getItem('fc:mute') === '1'; } catch { /* storage unavailable */ }
  const listeners = { note: [], end: [], state: [] };
  const emit = (type, arg) => listeners[type].forEach((fn) => fn(arg));

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  // One music-box tone: a bright fundamental plus two quiet overtones, each with a fast pluck envelope.
  function tone(target, f, t, dur, vol) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    env.connect(target);
    [[1, 1], [2, 0.32], [4.1, 0.1]].forEach(([mult, amp]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mult;
      g.gain.value = amp;
      o.connect(g); g.connect(env);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  function parse(song) {
    return song.notes.split('|').flatMap((bar) => bar.trim().split(/\s+/)).map((tok) => {
      const [note, beats] = tok.split(':');
      return { note, beats: Number(beats) };
    });
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    if (bus) {
      const old = bus;
      bus = null;
      try { old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } catch { /* ignore */ }
      setTimeout(() => old.disconnect(), 400);
    }
    if (playing) { playing = false; emit('state', false); }
  }

  function play(index) {
    if (muted || !ensure()) return null;
    stop();
    const song = window.SONGS[index];
    current = index;
    bus = ctx.createGain();
    bus.connect(master);
    const spb = 60 / song.bpm;
    let t = ctx.currentTime + 0.08;
    const start = t;
    for (const { note, beats } of parse(song)) {
      if (note !== 'R') {
        tone(bus, freq(note), t, Math.min(beats * spb * 1.7 + 0.25, 2.2), 0.26);
        timers.push(setTimeout(() => emit('note', note), Math.max(0, (t - ctx.currentTime) * 1000)));
      }
      t += beats * spb;
    }
    // Loop: when the tune ends, start it again until someone taps for the next one or mutes.
    timers.push(setTimeout(() => play(index), (t - start) * 1000 + 700));
    playing = true;
    emit('state', true);
    return song;
  }

  // Small effects: a bell chime for yes, a paper rustle for no, a little arpeggio for a match.
  function chime() {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    tone(master, freq('E6'), t, 0.9, 0.2);
    tone(master, freq('A6'), t + 0.09, 1.1, 0.16);
  }
  function rustle() {
    if (muted || !ensure()) return;
    const n = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    filter.type = 'highpass'; filter.frequency.value = 1800;
    g.gain.value = 0.18;
    src.buffer = buf;
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start();
  }
  function match() {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => tone(master, freq(n), t + i * 0.09, 1.4, 0.2));
  }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('fc:mute', m ? '1' : '0'); } catch { /* ignore */ }
    if (m) stop();
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  window.Sfx = {
    play,
    next() { return play((current + 1) % window.SONGS.length); },
    stop,
    chime, rustle, match,
    swipe(dir) { if (dir === 'right') chime(); else rustle(); },
    isPlaying: () => playing,
    isMuted: () => muted,
    setMuted,
    on(type, fn) { listeners[type].push(fn); },
  };
})();
