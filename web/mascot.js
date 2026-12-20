'use strict';
// The snowman. Tap him for music. He has a few secrets.
(function () {
  const FACTS = [
    'Silent Night was first sung on Christmas Eve, 1818, in a small church in Austria.',
    'Poinsettias, the red Christmas plants, come from Mexico.',
    'In Japan, many families eat fried chicken for Christmas dinner.',
    'In parts of the Orthodox world, Christmas is celebrated on 7 January.',
    'Christmas is a public holiday in India, every 25 December.',
    'Plum cake fruit is often soaked for weeks before baking.',
    'Decorated Christmas trees go back to Germany in the 1500s.',
  ];
  const TIPS = {
    home: 'Tap me for music!',
    invite: "You're invited!",
    people: 'Swipe right on friends!',
    plan: 'Pick what sounds fun!',
    santa: 'Shh. Keep it secret.',
    guide: 'New to this? Read on.',
  };
  const HAT = { invite: 'santa', home: 'top', people: 'top', plan: 'party', tree: 'santa', santa: 'santa', guide: 'specs' };

  const svg = `
<svg viewBox="0 -14 120 164" role="img" aria-hidden="true" focusable="false">
  <ellipse cx="60" cy="143" rx="36" ry="6" fill="rgba(90,60,30,.22)"/>
  <circle cx="60" cy="112" r="31" fill="#fffaf0" stroke="#cdb78f" stroke-width="2.5"/>
  <circle cx="60" cy="74" r="24" fill="#fffaf0" stroke="#cdb78f" stroke-width="2.5"/>
  <g class="arms" stroke="#5a3a22" stroke-width="3" stroke-linecap="round" fill="none">
    <path d="M37 72 L12 56 M22 62 L16 50 M20 60 L9 62"/>
    <path d="M83 72 L108 54 M98 60 L103 47 M100 58 L112 59"/>
  </g>
  <circle cx="60" cy="42" r="20" fill="#fffaf0" stroke="#cdb78f" stroke-width="2.5"/>
  <g fill="#3a2a22">
    <circle cx="53" cy="37" r="2.5"/><circle cx="67" cy="37" r="2.5"/>
    <circle cx="51" cy="49" r="1.3"/><circle cx="55" cy="52" r="1.3"/><circle cx="60" cy="53" r="1.3"/><circle cx="65" cy="52" r="1.3"/><circle cx="69" cy="49" r="1.3"/>
    <circle cx="60" cy="76" r="2.4"/><circle cx="60" cy="88" r="2.4"/><circle cx="60" cy="104" r="2.6"/><circle cx="60" cy="118" r="2.6"/>
  </g>
  <g class="nose"><polygon points="60,42 78,46 60,49" fill="#e0792b" stroke="#a9501a" stroke-width="1"/><circle class="nose-hit" cx="66" cy="46" r="10" fill="transparent"/></g>
  <g class="scarf">
    <path d="M38 60 Q60 70 82 60 L82 69 Q60 79 38 69 Z" fill="#b4442e"/>
    <path d="M44 63 L44 72 M54 66 L54 75 M66 66 L66 75 M76 63 L76 72" stroke="#d9a441" stroke-width="2.5"/>
    <path d="M70 70 L82 70 L84 96 L72 96 Z" fill="#b4442e"/><path d="M71 80 L83 80 M72 88 L84 88" stroke="#d9a441" stroke-width="2.5"/>
  </g>
  <g class="hat" data-hat="top"><rect x="45" y="6" width="30" height="20" rx="2" fill="#224435"/><rect x="45" y="17" width="30" height="5" fill="#b4442e"/><ellipse cx="60" cy="26" rx="27" ry="5" fill="#224435"/></g>
  <g class="hat" data-hat="party"><polygon points="46,26 74,26 60,-10" fill="#d9a441" stroke="#a8791f" stroke-width="1.5"/><path d="M52 14 L68 14 M49 21 L71 21" stroke="#b4442e" stroke-width="3"/><circle cx="60" cy="-10" r="4.5" fill="#b4442e"/><ellipse cx="60" cy="26" rx="14" ry="2.5" fill="#a8791f"/></g>
  <g class="hat" data-hat="santa"><path d="M42 26 Q44 4 62 2 Q76 0 90 14" fill="none"/><path d="M42 26 Q44 6 60 4 Q76 2 88 16 L80 26 Z" fill="#b4442e"/><rect x="40" y="21" width="42" height="9" rx="4.5" fill="#fffaf0" stroke="#cdb78f" stroke-width="1.5"/><circle cx="88" cy="17" r="6" fill="#fffaf0" stroke="#cdb78f" stroke-width="1.5"/></g>
  <g class="hat" data-hat="specs"><circle cx="53" cy="37" r="8" fill="rgba(255,255,255,.35)" stroke="#3a2a22" stroke-width="2"/><circle cx="67" cy="37" r="8" fill="rgba(255,255,255,.35)" stroke="#3a2a22" stroke-width="2"/><path d="M61 37 L59 37 M45 36 L40 33 M75 36 L80 33" stroke="#3a2a22" stroke-width="2"/><rect x="47" y="12" width="26" height="9" fill="#2f5d46"/><polygon points="38,12 60,4 82,12 60,19" fill="#2f5d46"/><path d="M80 12 L80 24" stroke="#d9a441" stroke-width="2"/></g>
</svg>`;

  const wrap = document.createElement('div');
  wrap.className = 'mascot';
  wrap.innerHTML = svg; // static string above, no user data
  const bubble = document.createElement('div');
  bubble.className = 'bubble-hint';
  bubble.setAttribute('role', 'status');
  const btn = document.createElement('button');
  btn.className = 'mascot-btn';
  btn.setAttribute('aria-label', 'Snowman. Tap to play a Christmas tune.');
  btn.append(wrap);
  const mute = document.createElement('button');
  mute.className = 'mute-btn';
  const themeBtn = document.createElement('button');
  themeBtn.className = 'theme-btn';
  const root = document.createElement('div');
  root.className = 'mascot-root';
  root.append(bubble, themeBtn, mute, btn);

  // Light "Hearthside" by day, dark "Candlelit" at night; the moon button overrides and is remembered.
  const meta = document.querySelector('meta[name="theme-color"]');
  const dark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  function paintTheme() {
    themeBtn.textContent = dark() ? '☀️' : '🌙';
    themeBtn.setAttribute('aria-label', dark() ? 'Switch to the light theme' : 'Switch to the candlelit dark theme');
    if (meta) meta.content = dark() ? '#18231f' : '#f1e8d9';
  }
  try { const t = localStorage.getItem('fc:theme'); if (t) document.documentElement.dataset.theme = t; } catch { /* storage unavailable */ }
  themeBtn.addEventListener('click', () => {
    const next = dark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('fc:theme', next); } catch { /* ignore */ }
    paintTheme();
    document.dispatchEvent(new CustomEvent('themechange'));
    say(next === 'dark' ? 'Candles lit. Cosy.' : 'Good morning!', 1800);
  });
  document.body.append(root); // small, fixed in the bottom-right corner

  const hats = [...wrap.querySelectorAll('.hat')];
  const seenTips = new Set();
  let bubbleTimer;

  function say(text, ms = 3800) {
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
  }

  function setHat(name) {
    hats.forEach((g) => { g.style.display = g.dataset.hat === name ? '' : 'none'; });
  }

  function paintMute() {
    const m = window.Sfx.isMuted();
    mute.textContent = m ? '🔇' : '🔊';
    mute.setAttribute('aria-label', m ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off');
    mute.setAttribute('aria-pressed', String(m));
  }

  // Notes float up from the snowman while a song plays.
  function floatNote(note) {
    const n = document.createElement('span');
    n.className = 'float-note';
    n.textContent = ['♪', '♫', '♩'][Math.floor(Math.random() * 3)];
    // Rise from beside him (to his left), never over his face.
    n.style.left = `${-18 - Math.random() * 14}px`;
    n.style.setProperty('--dx', `${-10 - Math.random() * 40}px`);
    n.title = note;
    root.append(n);
    setTimeout(() => n.remove(), 2200);
  }

  // A shower of characters: snowflakes for a dizzy snowman, stars for the secret code.
  function shower(chars, count, color) {
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'shower';
      s.textContent = chars[i % chars.length];
      s.style.left = `${Math.random() * 100}vw`;
      s.style.animationDelay = `${Math.random() * 1.5}s`;
      s.style.animationDuration = `${3 + Math.random() * 2.5}s`;
      s.style.fontSize = `${14 + Math.random() * 18}px`;
      if (color) s.style.color = color;
      document.body.append(s);
      setTimeout(() => s.remove(), 7500);
    }
  }

  /* ----- tapping, with a few secrets ----- */
  const heard = new Set();
  let taps = [];
  let pressTimer = null;
  let longPressed = false;

  btn.addEventListener('pointerdown', () => {
    longPressed = false;
    pressTimer = setTimeout(() => {
      longPressed = true;
      say(FACTS[Math.floor(Math.random() * FACTS.length)], 6000);
      window.Stickers.award('fact');
    }, 750);
  });
  const cancelPress = () => clearTimeout(pressTimer);
  btn.addEventListener('pointerup', cancelPress);
  btn.addEventListener('pointerleave', cancelPress);
  btn.addEventListener('pointercancel', cancelPress);

  wrap.querySelector('.nose-hit').addEventListener('click', (e) => {
    e.stopPropagation();
    wrap.classList.add('nose-pop');
    setTimeout(() => wrap.classList.remove('nose-pop'), 900);
    say('Hey! Not the nose!', 2400);
    window.Stickers.award('nose');
  });

  btn.addEventListener('click', () => {
    if (longPressed) { longPressed = false; return; }
    const now = Date.now();
    taps = taps.filter((t) => now - t < 2000);
    taps.push(now);
    if (taps.length >= 6) {
      taps = [];
      wrap.classList.add('dizzy');
      setTimeout(() => wrap.classList.remove('dizzy'), 1400);
      shower(['❄', '❅', '❆'], 34);
      say('Whee! I am dizzy!', 3000);
      window.Stickers.award('dizzy');
      return;
    }
    if (window.Sfx.isMuted()) { window.Sfx.setMuted(false); paintMute(); }
    const song = window.Sfx.next(); // plays on a loop until the next tap picks a new tune
    if (song) {
      say(`♪ ${song.title}`, 4200);
      heard.add(song.id);
      if (heard.size >= window.SONGS.length) window.Stickers.award('dj');
    }
  });

  mute.addEventListener('click', () => { window.Sfx.setMuted(!window.Sfx.isMuted()); paintMute(); say(window.Sfx.isMuted() ? 'Quiet mode.' : 'Music on!', 1800); });

  window.Sfx.on('state', (on) => wrap.classList.toggle('playing', on));
  window.Sfx.on('note', floatNote);

  // Secret: the old code for infinite lives.
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let ki = 0;
  addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    ki = key === KONAMI[ki] ? ki + 1 : (key === KONAMI[0] ? 1 : 0);
    if (ki === KONAMI.length) {
      ki = 0;
      shower(['⭐', '✨', '🌟'], 40, '#d9a441');
      window.Sfx.match();
      say('You found the secret. Merry Christmas!', 5000);
      window.Stickers.award('konami');
    }
  });

  // He reacts to the rest of the page: the shooting star, new stickers.
  document.addEventListener('wish', (e) => say(e.detail === 'again' ? 'Another wish? Greedy!' : 'You wished on a star. Shh, do not tell.', 3400));

  window.Mascot = {
    el: () => root,
    tab(name) {
      setHat(HAT[name] || 'top');
      if ((name === 'home' || name === 'invite') && !seenTips.has(name)) { seenTips.add(name); say(TIPS[name], 2600); } // no tips over the swipe buttons
    },
    say,
    shower,
  };

  paintMute();
  paintTheme();
  setHat('top');

  // On the day itself, he says so.
  const d = new Date();
  if (d.getMonth() === 11 && d.getDate() === 25) setTimeout(() => say('Merry Christmas! 🎄', 6000), 900);
  else if (d.getMonth() === 11 && d.getDate() === 24) setTimeout(() => say('Christmas Eve. One sleep to go!', 6000), 900);
})();
