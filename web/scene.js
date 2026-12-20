'use strict';
// Original SVG art and the "reasons to come back": the village scene, the group tree, stickers and a daily gift.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const S = (tag, attrs, ...kids) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    for (const k of kids.flat()) if (k != null) el.append(k.nodeType ? k : document.createTextNode(k));
    return el;
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* ---------- stickers ---------- */
  const BOOK = [
    ['swipe', '👆', 'First swipe', 'Swipe on anyone or anything.'],
    ['match', '💞', 'It\'s a match', 'Two people both say yes.'],
    ['gift', '🎁', 'Little gift', 'Open the daily gift on the home page.'],
    ['santa', '🎅', 'Secret keeper', 'Get your name in a Secret Santa draw.'],
    ['tree', '🌟', 'Tree trimmer', 'Finish every task on the group tree.'],
    ['streak', '🔥', 'Came back', 'Visit on two different days.'],
    ['window', '🕯️', 'Lamplighter', '???'],
    ['wish', '🌠', 'Wishing star', '???'],
    ['nose', '🥕', 'Not the nose!', '???'],
    ['dizzy', '😵', 'Dizzy snowman', '???'],
    ['fact', '📚', 'Curious one', '???'],
    ['dj', '🎶', 'Music box DJ', '???'],
    ['konami', '⭐', 'Old-school', '???'],
  ];
  const HIDDEN = new Set(['window', 'wish', 'nose', 'dizzy', 'fact', 'dj', 'konami']);
  let owned = new Set();
  try { owned = new Set(JSON.parse(store.get('fc:stickers') || '[]')); } catch { /* corrupt, start over */ }

  const Stickers = {
    book: BOOK,
    has: (id) => owned.has(id),
    count: () => owned.size,
    award(id) {
      if (owned.has(id)) return false;
      const row = BOOK.find((b) => b[0] === id);
      if (!row) return false;
      owned.add(id);
      store.set('fc:stickers', JSON.stringify([...owned]));
      document.dispatchEvent(new CustomEvent('sticker', { detail: { id, emoji: row[1], title: row[2] } }));
      return true;
    },
    grid() {
      const wrap = document.createElement('div');
      wrap.className = 'sticker-grid';
      for (const [id, emoji, title, hint] of BOOK) {
        const got = owned.has(id);
        const cell = document.createElement('div');
        cell.className = `sticker${got ? ' got' : ''}`;
        cell.title = got ? title : (HIDDEN.has(id) ? 'A secret. Keep poking around.' : hint);
        const e = document.createElement('div'); e.className = 'e'; e.textContent = got ? emoji : '?';
        const t = document.createElement('div'); t.className = 't'; t.textContent = got ? title : (HIDDEN.has(id) ? 'Secret' : hint);
        cell.append(e, t);
        wrap.append(cell);
      }
      return wrap;
    },
  };

  // Streak: a sticker for returning on a second day.
  (function visit() {
    const last = store.get('fc:last');
    const t = today();
    if (last && last !== t) Stickers.award('streak');
    store.set('fc:last', t);
  })();

  /* ---------- the village (home hero) ---------- */
  function village() {
    const hr = new Date().getHours();
    const t = document.documentElement.dataset.theme;
    const night = t ? t === 'dark' : (matchMedia('(prefers-color-scheme: dark)').matches || hr >= 17 || hr < 6);
    const svg = S('svg', { viewBox: '0 0 360 190', class: 'village', role: 'img', 'aria-label': 'A snowy village at dusk with glowing windows' });
    const defs = S('defs', {},
      S('linearGradient', { id: 'sky', x1: '0', y1: '0', x2: '0', y2: '1' },
        S('stop', { offset: '0', 'stop-color': night ? '#1d2c3f' : '#7fa3b8' }),
        S('stop', { offset: '1', 'stop-color': night ? '#4a5f78' : '#e9d7b0' })),
      S('radialGradient', { id: 'glow' }, S('stop', { offset: '0', 'stop-color': '#ffe9a8', 'stop-opacity': '.9' }), S('stop', { offset: '1', 'stop-color': '#ffe9a8', 'stop-opacity': '0' })));
    svg.append(defs, S('rect', { width: '360', height: '190', fill: 'url(#sky)' }));
    if (night) {
      const stars = S('g', { class: 'stars', fill: '#fff6dc' });
      [[30, 24, 1.4], [74, 48, 1], [120, 18, 1.6], [168, 40, 1], [222, 22, 1.3], [270, 54, 1], [318, 30, 1.5], [346, 66, 1], [52, 78, 1], [200, 70, 1]].forEach(([x, y, r], i) => {
        const c = S('circle', { cx: x, cy: y, r, style: `animation-delay:${(i * 0.37).toFixed(2)}s` });
        stars.append(c);
      });
      svg.append(stars, S('circle', { cx: '292', cy: '40', r: '30', fill: 'url(#glow)' }), S('circle', { cx: '292', cy: '40', r: '14', fill: '#fff3cf' }), S('circle', { cx: '298', cy: '36', r: '12', fill: '#2c3d54', opacity: '.0' }));
    } else {
      svg.append(S('circle', { cx: '292', cy: '40', r: '16', fill: '#fff3cf' }));
    }
    // far hills, near snow
    svg.append(
      S('path', { d: 'M0 120 Q60 84 130 112 T260 104 T360 116 L360 190 L0 190Z', fill: '#cfdbe4' }),
      S('path', { d: 'M0 140 Q80 112 170 136 T360 130 L360 190 L0 190Z', fill: '#f4f1e8' }),
    );
    // pines
    const pine = (x, y, s) => S('g', { transform: `translate(${x} ${y}) scale(${s})` },
      S('path', { d: 'M0 -34 L12 -12 L6 -12 L16 6 L-16 6 L-6 -12 L-12 -12Z', fill: '#224435' }),
      S('path', { d: 'M0 -34 L5 -26 L-5 -26Z M-8 -8 L8 -8 L10 -4 L-10 -4Z', fill: '#f8f6ee' }),
      S('rect', { x: '-2', y: '6', width: '4', height: '6', fill: '#5a3a22' }));
    svg.append(pine(22, 138, 1.15), pine(48, 146, .85), pine(330, 142, 1.1), pine(306, 150, .8));
    // cottages
    const windows = [];
    const cottage = (x, y, w, h, wall, roof, doorX) => {
      const g = S('g', { transform: `translate(${x} ${y})` });
      g.append(S('rect', { x: 0, y: 0, width: w, height: h, fill: wall }));
      g.append(S('path', { d: `M-6 2 L${w / 2} -${h * 0.62} L${w + 6} 2Z`, fill: roof }));
      g.append(S('path', { d: `M-6 2 L${w / 2} -${h * 0.62} L${w + 6} 2 L${w + 6} -2 Q${w / 2} -${h * 0.62 + 4} -6 -2Z`, fill: '#fffdf6' }));
      g.append(S('rect', { x: w * 0.7, y: -h * 0.7, width: 8, height: 14, fill: '#8a5a3c' }));
      g.append(S('circle', { class: 'smoke', cx: w * 0.7 + 4, cy: -h * 0.78, r: 4, fill: '#fff', opacity: '.7' }));
      g.append(S('rect', { x: doorX, y: h - 20, width: 12, height: 20, rx: 2, fill: '#5a3a22' }));
      for (const wx of [w * 0.14, w * 0.58]) {
        const win = S('g', { class: 'win lit', tabindex: '0', role: 'button', 'aria-label': 'Window. Tap to switch the light' },
          S('circle', { cx: wx + 8, cy: 22, r: 16, fill: 'url(#glow)', class: 'halo' }),
          S('rect', { x: wx, y: 14, width: 16, height: 16, rx: 2, fill: '#ffd978', stroke: '#5a3a22', 'stroke-width': 1.5, class: 'pane' }),
          S('path', { d: `M${wx + 8} 14 V30 M${wx} 22 H${wx + 16}`, stroke: '#5a3a22', 'stroke-width': 1 }));
        windows.push(win);
        g.append(win);
      }
      return g;
    };
    svg.append(cottage(96, 120, 70, 44, '#b4442e', '#7c2e20', 40), cottage(190, 126, 60, 38, '#d9a441', '#2f5d46', 6));
    // a lamp post
    svg.append(S('g', { transform: 'translate(176 168)' }, S('rect', { x: -1.5, y: -34, width: 3, height: 34, fill: '#3a2a22' }), S('circle', { cx: 0, cy: -38, r: 12, fill: 'url(#glow)' }), S('circle', { cx: 0, cy: -38, r: 4, fill: '#ffe9a8' })));
    // wish: a shooting star you can tap
    const star = S('g', { class: 'shoot', role: 'button', tabindex: '0', 'aria-label': 'A shooting star. Make a wish' },
      S('line', { x1: 0, y1: 0, x2: -34, y2: -12, stroke: '#fff6dc', 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: '.8' }),
      S('circle', { r: 3.6, fill: '#fff6dc' }),
      S('circle', { r: 16, fill: 'transparent' }));
    svg.append(star);
    const wish = () => { if (Stickers.award('wish')) document.dispatchEvent(new CustomEvent('wish')); else document.dispatchEvent(new CustomEvent('wish', { detail: 'again' })); };
    star.addEventListener('click', wish);
    star.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') wish(); });

    windows.forEach((w) => {
      const flip = () => {
        w.classList.toggle('lit');
        if (window.Sfx) window.Sfx.chime();
        Stickers.award('window');
      };
      w.addEventListener('click', flip);
      w.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    });
    return svg;
  }

  /* ---------- the group tree ---------- */
  // Ordered so the first few people spread over all three tiers.
  const SLOTS = [[-22, 22], [20, 26], [0, 2], [-12, -22], [14, -14], [-34, 34], [34, 34], [0, 34], [-2, -46], [-26, 8], [28, 10], [-12, -40], [10, -38]];
  const BAUBLES = ['#b4442e', '#d9a441', '#3b6ea5', '#fffaf0', '#8c3b6b', '#d9a441'];

  function tree({ members, matches, plan, drawn, optedIn }) {
    const svg = S('svg', { viewBox: '-80 -90 160 150', class: 'tree', role: 'img', 'aria-label': `The group tree with ${members.length} ornaments` });
    svg.append(S('ellipse', { cx: 0, cy: 54, rx: 62, ry: 6, fill: 'rgba(90,60,30,.15)' }));
    svg.append(S('rect', { x: -6, y: 40, width: 12, height: 14, fill: '#5a3a22' }));
    [['M0 -70 L30 -26 L-30 -26Z', '#2f5d46'], ['M0 -50 L42 4 L-42 4Z', '#2a5640'], ['M0 -24 L54 42 L-54 42Z', '#224435']].forEach(([d, fill]) => svg.append(S('path', { d, fill, stroke: '#17301f', 'stroke-width': 1.5, 'stroke-linejoin': 'round' })));
    // snow caps
    svg.append(S('path', { d: 'M0 -70 L10 -56 L-10 -56Z', fill: '#fffdf6' }));
    // lights switch on with the first match
    if (matches > 0) {
      svg.append(S('path', { d: 'M-22 -34 Q0 -26 22 -34 M-28 -8 Q0 2 28 -8 M-32 20 Q0 34 32 20', fill: 'none', stroke: '#ffe28a', 'stroke-width': 2, 'stroke-dasharray': '1 6', 'stroke-linecap': 'round', class: 'lights' }));
    }
    // one ornament per member, with their initial
    members.slice(0, SLOTS.length).forEach((m, i) => {
      const [x, y] = SLOTS[i];
      const colour = BAUBLES[i % BAUBLES.length];
      const text = colour === '#fffaf0' || colour === '#d9a441' ? '#3a2a22' : '#fffaf0';
      svg.append(S('g', { class: 'orn', style: `animation-delay:${(i * 0.23).toFixed(2)}s` },
        S('rect', { x: x - 2, y: y - 12, width: 4, height: 4, fill: '#d9a441' }),
        S('circle', { cx: x, cy: y, r: 7.5, fill: colour, stroke: 'rgba(0,0,0,.25)', 'stroke-width': 1 }),
        S('circle', { cx: x - 2.5, cy: y - 2.5, r: 1.8, fill: '#fff', opacity: '.6' }),
        S('text', { x, y: y + 3, 'text-anchor': 'middle', 'font-size': 8, 'font-weight': 700, fill: text, 'font-family': 'Fraunces, Georgia, serif' }, [...m.name][0].toUpperCase())));
    });
    // a star that lights when the plan has something in it
    svg.append(S('path', { d: 'M0 -90 L4 -78 L16 -78 L7 -70 L10 -58 L0 -65 L-10 -58 L-7 -70 L-16 -78 L-4 -78Z', class: `topstar${plan > 0 ? ' lit' : ''}`, fill: plan > 0 ? '#ffd35a' : '#d8cbb0', stroke: '#a8791f', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
    // presents appear once names are drawn
    if (drawn) {
      const n = Math.min(Math.max(optedIn, 3), 6);
      const cols = ['#b4442e', '#3b6ea5', '#d9a441', '#8c3b6b', '#2f5d46', '#b4442e'];
      for (let i = 0; i < n; i++) {
        const x = -52 + i * (104 / (n - 1 || 1)) - 6;
        const w = 12 + (i % 2) * 4, hh = 10 + ((i + 1) % 2) * 4;
        svg.append(S('g', { class: 'gift' },
          S('rect', { x, y: 56 - hh, width: w, height: hh, fill: cols[i % cols.length], stroke: 'rgba(0,0,0,.25)' }),
          S('path', { d: `M${x + w / 2} ${56 - hh} V56 M${x} ${56 - hh / 2} H${x + w}`, stroke: '#fffaf0', 'stroke-width': 1.6 })));
      }
    }
    return svg;
  }

  // The to-do list that decorates the tree. Returns [{label, done}].
  function quests(d) {
    const acts = d.activities || [];
    return [
      { label: 'Invite a friend', done: d.members.length >= 2 },
      { label: 'Gather four people', done: d.members.length >= 4 },
      { label: 'Get a match', done: d.matches.length >= 1 },
      { label: 'Add an activity to the plan', done: d.plan.length >= 1 },
      { label: 'Swipe on every activity', done: acts.length > 0 && acts.every((a) => a.mine) },
      { label: 'Draw Secret Santa', done: !!d.group.drawn },
    ];
  }

  /* ---------- the daily gift ---------- */
  const GIFTS = [
    'Hum a carol to someone today. Off-key counts double.',
    'Plum cake tip: a spoonful of rum or orange juice makes it moist for weeks.',
    'Tell one person a thing you like about them. That is a gift too.',
    'In Kerala, stars (vazhachi) hang from nearly every house in December.',
    'Write a card by hand. Nobody has received one all year.',
    'Try a new food today. The fear is bigger than the bite.',
    'Fun fact: the first Christmas card was sent in London in 1843.',
    'Watch one cosy film with the lights low and a blanket.',
    'Ask someone what their favourite family tradition is, then listen.',
    'Christmas lights are older than you think: the first tree lights were candles.',
    'Wrap something small in newspaper. Ugly wrapping is a vintage look.',
    'Call someone you have not spoken to in a while.',
    'Candy canes were bent into a hook shape to hang on trees. Or so the story goes.',
    'Take a walk after dark and look for one house with a light on.',
  ];
  function giftIdx() { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % GIFTS.length; }
  const Gift = {
    opened: () => store.get('fc:gift') === today(),
    text: () => GIFTS[giftIdx()],
    open() { store.set('fc:gift', today()); Stickers.award('gift'); },
  };

  window.Scene = { village, tree, quests };
  window.Stickers = Stickers;
  window.Gift = Gift;
})();
