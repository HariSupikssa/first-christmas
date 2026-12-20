'use strict';

const TAGS = [
  ['food', '🍪 Food'], ['movies', '🎬 Movies'], ['music', '🎶 Music'], ['outdoors', '🌲 Outdoors'],
  ['crafts', '✂️ Crafts'], ['games', '🃏 Games'], ['faith', '⛪ Faith & tradition'], ['cosy', '🧣 Quiet & cosy'],
];
const CELEBRATED = [
  ['yes', 'Yes, every year'],
  ['little', 'A little, not much'],
  ['no', 'No, this is my first one'],
];

const GUIDE = [
  ['🎄', 'What it is', 'Christmas, on 25 December, is a Christian festival, but many people enjoy it as a season of lights, food and being together. You are welcome whatever you believe.'],
  ['🍰', 'Food', 'Plum cake, cookies, roast or biryani, and plenty of sweets. Hosts usually feed you until you give up. Say yes to a second helping.'],
  ['🎁', 'Gifts', 'Small and thoughtful beats expensive. In Secret Santa one person gives you a gift without telling you who they are, within a fixed budget.'],
  ['⛪', 'Church, if you visit', 'Carol services and midnight mass welcome guests. Dress modestly, sit quietly, and follow the room for when to stand. You do not have to take part in prayers.'],
  ['✨', 'Decorations', 'A tree, a star, lights and a nativity crib. Stars and lanterns are everywhere in India at this time of year.'],
  ['💬', 'What to say', '"Merry Christmas!" is the standard greeting. "Happy holidays" works too. Asking "what is the story behind that?" is always welcome.'],
];

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

/* ---------- helpers ---------- */

// Builds DOM with textContent only, so names and messages can never inject markup.
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: user stays signed in only for this page */ } },
};
const memoryTokens = {};
const tokenFor = (id) => store.get(`fc:${id}`) || memoryTokens[id] || null;
const saveToken = (id, t) => { memoryTokens[id] = t; store.set(`fc:${id}`, t); };

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON error */ }
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong'); e.status = res.status; throw e; }
  return data;
}

let toastTimer;
function toast(msg) {
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove('show'), 3600);
}

document.addEventListener('sticker', (e) => {
  Sfx.chime();
  toast(`${e.detail.emoji} New sticker: ${e.detail.title}`);
  Mascot.shower([e.detail.emoji], 10);
});

// A colour per name, so each person gets their own bauble.
const BAUBLE_COLOURS = ['#b4442e', '#2f5d46', '#3b6ea5', '#8c3b6b', '#c08a2b', '#5b7a8a'];
function baubleFor(name) {
  let n = 0;
  for (const ch of name) n = (n * 31 + ch.codePointAt(0)) >>> 0;
  return BAUBLE_COLOURS[n % BAUBLE_COLOURS.length];
}

const fmtDate = (d) => {
  if (!d) return '';
  const t = new Date(`${d}T00:00:00`);
  return Number.isNaN(+t) ? d : t.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
};

function chips(selected, onChange) {
  const wrap = h('div', { class: 'chips' });
  for (const [key, label] of TAGS) {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(selected.has(key)), text: label, onclick: () => {
      if (selected.has(key)) selected.delete(key); else selected.add(key);
      b.setAttribute('aria-pressed', String(selected.has(key)));
      if (onChange) onChange();
    } });
    wrap.append(b);
  }
  return wrap;
}

function choicePicker(current, onPick) {
  const wrap = h('div', { class: 'choices', role: 'group', 'aria-label': 'Have you celebrated Christmas before?' });
  const buttons = CELEBRATED.map(([key, label]) => h('button', { type: 'button', class: 'choice', text: label, 'aria-pressed': String(current.value === key), onclick: () => {
    current.value = key;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(CELEBRATED[i][0] === key)));
    if (onPick) onPick();
  } }));
  wrap.append(...buttons);
  return wrap;
}

/* ---------- snow ---------- */

(function snow() {
  const c = document.getElementById('snow');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = c.getContext('2d');
  let flakes = [];
  const resize = () => {
    c.width = innerWidth; c.height = innerHeight;
    flakes = Array.from({ length: Math.min(70, Math.floor(innerWidth / 14)) }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height, r: 2 + Math.random() * 3.4, v: 0.35 + Math.random() * 0.7, d: Math.random() * Math.PI * 2,
    }));
  };
  resize();
  addEventListener('resize', resize);
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    // White flakes with a cold-blue edge so they read as snow on cream paper. Bigger ones are six-armed crystals.
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(105,150,195,.85)';
    ctx.shadowColor = 'rgba(105,150,195,.45)';
    ctx.shadowBlur = 3;
    for (const f of flakes) {
      f.y += f.v; f.d += 0.012; f.x += Math.sin(f.d) * 0.45;
      if (f.y > c.height + 8) { f.y = -8; f.x = Math.random() * c.width; }
      if (f.r > 4) {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.d); ctx.lineWidth = 1.5; ctx.beginPath();
        for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.moveTo(-f.r * 1.5, 0); ctx.lineTo(f.r * 1.5, 0); }
        ctx.stroke(); ctx.restore();
      } else {
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); ctx.stroke();
      }
    }
    requestAnimationFrame(tick);
  })();
})();

/* ---------- swipe deck ---------- */

function deck({ items, render, onSwipe, emptyText }) {
  const root = h('div');
  const area = h('div', { class: 'deck' });
  const actions = h('div', { class: 'actions' });
  let queue = [...items];

  const noBtn = h('button', { class: 'round no', 'aria-label': 'No', text: '✕', onclick: () => fly('left') });
  const yesBtn = h('button', { class: 'round yes', 'aria-label': 'Yes', text: '♥', onclick: () => fly('right') });
  actions.append(noBtn, yesBtn);

  function paint() {
    area.replaceChildren();
    actions.style.display = queue.length ? '' : 'none';
    if (!queue.length) { area.append(h('div', { class: 'card empty' }, h('div', { class: 'big', text: '🎅' }), h('p', { text: emptyText }))); area.style.height = 'auto'; return; }
    area.style.height = '';
    queue.slice(0, 2).reverse().forEach((item, idx, arr) => {
      const top = idx === arr.length - 1;
      const card = h('div', { class: `swipe-card${top ? '' : ' behind'}`, tabindex: top ? '0' : '-1' },
        h('div', { class: 'stamp yes', text: 'YES' }), h('div', { class: 'stamp no', text: 'NO' }), render(item));
      if (top) attach(card);
      area.append(card);
    });
  }

  function attach(card) {
    let startX = 0, dx = 0, active = false;
    const yes = card.querySelector('.stamp.yes'), no = card.querySelector('.stamp.no');
    const move = () => {
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      yes.style.opacity = Math.max(0, Math.min(1, dx / 90));
      no.style.opacity = Math.max(0, Math.min(1, -dx / 90));
    };
    card.addEventListener('pointerdown', (e) => { active = true; startX = e.clientX; card.classList.add('dragging'); card.setPointerCapture(e.pointerId); });
    card.addEventListener('pointermove', (e) => { if (active) { dx = e.clientX - startX; move(); } });
    const end = () => {
      if (!active) return;
      active = false; card.classList.remove('dragging');
      if (dx > 90) fly('right'); else if (dx < -90) fly('left');
      else { dx = 0; move(); }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') fly('right'); else if (e.key === 'ArrowLeft') fly('left');
    });
  }

  let busy = false;
  async function fly(dir) {
    if (busy || !queue.length) return;
    busy = true;
    const item = queue[0];
    const card = area.querySelector('.swipe-card:last-child');
    card.style.transform = `translateX(${dir === 'right' ? 520 : -520}px) rotate(${dir === 'right' ? 25 : -25}deg)`;
    card.style.opacity = '0';
    Sfx.swipe(dir);
    Stickers.award('swipe');
    try { await onSwipe(item, dir); } catch (e) { toast(e.message); card.style.transform = ''; card.style.opacity = ''; busy = false; return; }
    setTimeout(() => { queue.shift(); paint(); busy = false; const next = area.querySelector('.swipe-card:last-child'); if (next) next.focus({ preventScroll: true }); }, 220);
  }

  root.append(area, actions);
  paint();
  return root;
}

/* ---------- views ---------- */

// "N sleeps till Christmas", counted in whole local days.
function sleepsTillChristmas() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let xmas = new Date(now.getFullYear(), 11, 25);
  if (today > xmas) xmas = new Date(now.getFullYear() + 1, 11, 25);
  const days = Math.round((xmas - today) / 86400000);
  if (days === 0) return "It's Christmas today!";
  return days === 1 ? '1 sleep till Christmas' : `${days} sleeps till Christmas`;
}

// One small gift a day, a reason to come back tomorrow.
function giftCard() {
  const text = h('p', { class: 'gift-text' });
  const box = h('button', { class: 'gift-box', type: 'button', 'aria-label': 'Open today\'s gift' }, h('span', { class: 'gift-emoji', text: '🎁' }));
  const card = h('div', { class: 'card gift-card' }, box, h('div', {}, h('h3', { text: "Today's little gift" }), text));
  const show = (fresh) => {
    text.textContent = Gift.text();
    card.classList.add('opened');
    box.firstChild.textContent = '🎀';
    if (fresh) { Sfx.match(); Mascot.shower(['✨', '❄', '⭐'], 18); }
  };
  if (Gift.opened()) show(false); else text.textContent = 'Tap the box. A new one appears every day.';
  box.addEventListener('click', () => {
    if (card.classList.contains('opened')) { Mascot.say('Come back tomorrow for another!', 2600); return; }
    Gift.open();
    show(true);
  });
  return card;
}

function homeView() {
  const tags = new Set();
  const answer = { value: null };
  const err = h('div');
  const field = (label, attrs) => h('label', {}, label, h('input', attrs));
  const form = h('form', { class: 'card', onsubmit: async (e) => {
    e.preventDefault();
    err.replaceChildren();
    const f = new FormData(form);
    try {
      const out = await api('/groups', { method: 'POST', body: {
        name: f.get('name'), hostName: f.get('hostName'), date: f.get('date'), place: f.get('place'),
        budget: f.get('budget'), celebrated: answer.value, tags: [...tags],
      } });
      saveToken(out.groupId, out.token);
      location.hash = `#/g/${out.groupId}`;
    } catch (ex) { err.replaceChildren(h('div', { class: 'error', role: 'alert', text: ex.message })); }
  } },
  h('h2', { text: 'Start a group' }),
  h('label', {}, 'Your name', h('input', { type: 'text', name: 'hostName', maxlength: '30', required: true, autocomplete: 'given-name' })),
  h('label', {}, 'Group name', h('input', { type: 'text', name: 'name', maxlength: '60', required: true, placeholder: 'e.g. Our first Christmas' })),
  h('div', { class: 'row' },
    h('div', {}, h('label', {}, 'Date', h('input', { type: 'date', name: 'date', value: '2026-12-25' }))),
    h('div', {}, h('label', {}, 'Gift budget (₹)', h('input', { type: 'number', name: 'budget', min: '0', max: '100000', value: '500' })))),
  h('label', {}, 'Place (or leave blank)', h('input', { type: 'text', name: 'place', maxlength: '80' })),
  h('label', { text: 'Have you celebrated Christmas before?' }), choicePicker(answer),
  h('label', { text: 'Your interests' }), chips(tags),
  err,
  h('button', { class: 'block', type: 'submit', text: 'Create group and get invite link' }));

  const code = h('input', { type: 'text', maxlength: '6', placeholder: 'Group code', 'aria-label': 'Group code', style: 'text-transform:uppercase' });
  return h('div', {},
    h('div', { class: 'hero' }, h('div', { class: 'scene-frame' }, Scene.village()), h('div', { class: 'countdown', text: sleepsTillChristmas() }), h('div', { class: 'hand', text: 'a little invitation, with love' }), h('h1', { text: 'Your first Christmas, by invitation' }),
      h('p', { text: 'Invite a friend who has never celebrated, or find someone to spend the day with. Everyone swipes privately. Only mutual yeses are revealed, so nobody is ever embarrassed.' })),
    giftCard(),
    form,
    h('div', { class: 'card' }, h('h3', { text: 'Have a code?' }), h('div', { class: 'sendrow' }, code,
      h('button', { class: 'secondary', type: 'button', text: 'Open', onclick: () => { if (code.value.trim()) location.hash = `#/g/${code.value.trim().toUpperCase()}`; } }))),
    h('div', { class: 'card' }, h('h3', { text: 'How it works' }),
      h('ol', { class: 'muted' }, h('li', { text: 'Create a private group and share the link.' }),
        h('li', { text: 'Everyone swipes on each other and on activities. Nobody sees who said no.' }),
        h('li', { text: 'Matches and the group plan appear only when enough people agree.' }),
        h('li', { text: 'Add a Secret Santa with anonymous hints.' }))));
}

function inviteView(id, info) {
  const tags = new Set();
  const answer = { value: null };
  const err = h('div');
  const form = h('form', { class: 'card', onsubmit: async (e) => {
    e.preventDefault();
    err.replaceChildren();
    try {
      const out = await api(`/groups/${id}/join`, { method: 'POST', body: { name: new FormData(form).get('name'), celebrated: answer.value, tags: [...tags] } });
      saveToken(id, out.token);
      route();
    } catch (ex) { err.replaceChildren(h('div', { class: 'error', role: 'alert', text: ex.message })); }
  } },
  h('h2', { text: 'Join them' }),
  h('label', {}, 'Your name', h('input', { type: 'text', name: 'name', maxlength: '30', required: true, autocomplete: 'given-name' })),
  h('label', { text: 'Have you celebrated Christmas before?' }),
  h('p', { class: 'muted small', text: 'Only you see your answer. It just tunes what we show you.' }),
  choicePicker(answer),
  h('label', { text: 'What do you enjoy?' }), chips(tags),
  err,
  h('button', { class: 'block', type: 'submit', text: 'Join the group' }));

  return h('div', {},
    h('div', { class: 'card invite' },
      h('div', { class: 'from', text: `${info.hostName} invites you` }),
      h('div', { class: 'big', style: 'font-size:3rem', text: '🎄' }),
      h('h1', { text: info.name }),
      h('div', { class: 'meta' }, info.date && h('span', { text: `📅 ${fmtDate(info.date)}` }), info.place && h('span', { text: `📍 ${info.place}` }), h('span', { text: `👥 ${info.memberCount} joined` })),
      h('p', { class: 'muted', style: 'margin-top:14px', text: 'No pressure. You can swipe privately, and nobody ever sees a no.' })),
    form);
}

/* ---------- group view ---------- */

const ui = { tab: 'people', data: null, id: null, token: null, poll: null, chatPoll: null, revealed: false };

const TABS = [['people', '💞', 'People'], ['plan', '🗓️', 'Plan'], ['tree', '🎄', 'Tree'], ['santa', '🎅', 'Santa'], ['guide', '📖', 'Guide']];

function treeTab(d) {
  const qs = Scene.quests(d);
  const done = qs.filter((q) => q.done).length;
  const pct = Math.round((done / qs.length) * 100);
  if (done === qs.length) Stickers.award('tree');
  return h('div', {},
    h('div', { class: 'card tree-card' },
      h('h2', { text: 'Your group tree' }),
      h('p', { class: 'muted small', text: `${d.members.length} ornament${d.members.length === 1 ? '' : 's'}, one per person. Lights come on with the first match, the star when the plan fills.` }),
      Scene.tree({ members: d.members, matches: d.matches.length, plan: d.plan.length, drawn: d.group.drawn, optedIn: d.santa.optedIn }),
      h('div', { class: 'meter', role: 'img', 'aria-label': `${pct}% decorated` }, h('div', { class: 'fill', style: `width:${pct}%` })),
      h('div', { class: 'hand', text: pct === 100 ? 'Fully decorated. Merry Christmas!' : `${pct}% decorated` })),
    h('div', { class: 'card' }, h('h3', { text: 'Decorate it together' }),
      h('ul', { class: 'quests' }, qs.map((q) => h('li', { class: q.done ? 'done' : '' }, h('span', { class: 'tick', text: q.done ? '✓' : '' }), q.label)))),
    h('div', { class: 'card' }, h('h3', { text: `Sticker book · ${Stickers.count()} of ${Stickers.book.length}` }),
      h('p', { class: 'muted small', text: 'Some stickers are easy. Some are hidden. Try poking at things.' }),
      Stickers.grid()));
}

function shareLink() { return `${location.origin}/#/g/${ui.id}`; }

async function share() {
  const url = shareLink();
  const text = `You're invited to "${ui.data.group.name}". Join us, swipe privately and only mutual yeses are revealed:`;
  // The system share sheet suits phones; on a computer, copying the link is quicker.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: ui.data.group.name, text, url }); return; } catch { /* cancelled */ } }
  try { await navigator.clipboard.writeText(url); toast('Invite link copied'); }
  catch { prompt('Copy this invite link', url); }
}

function peopleTab(d) {
  const nameOf = new Map(d.members.map((m) => [m.id, m.name]));
  const toSwipe = d.members.filter((m) => m.id !== d.me.id && !d.swiped[m.id]);
  const box = h('div');
  // Matches are a slim banner so the swipe deck and its buttons stay on screen.
  if (d.matches.length) box.append(h('div', { class: 'matchbar' },
    d.matches.map((id) => h('div', { class: 'match-pill' }, '💞', ` You and ${nameOf.get(id)} both said yes 🎉`))));
  box.append(h('div', { class: 'card' },
    h('h2', { text: 'Spend Christmas with…?' }),
    h('p', { class: 'muted small', text: 'Swipe right for yes. Nos stay private.' }),
    deck({
      items: toSwipe,
      emptyText: d.members.length < 2 ? 'Share the invite link to get people in.' : "You've swiped on everyone. New people will appear as they join.",
      render: (m) => h('div', {}, h('div', { class: 'avatar', style: `--bauble:${baubleFor(m.name)}`, text: [...m.name][0].toUpperCase() }), h('h2', { text: m.name }), h('p', { class: 'muted', text: `Spend Christmas with ${m.name}?` })),
      onSwipe: async (m, dir) => {
        const r = await api(`/groups/${ui.id}/swipe`, { method: 'POST', token: ui.token, body: { targetId: m.id, dir } });
        d.swiped[m.id] = dir;
        if (r.matched) { d.matches.push(m.id); Sfx.match(); Stickers.award('match'); Mascot.shower(['💞', '✨', '❄'], 24); toast(`It's a match with ${m.name}! 🎉`); setTimeout(render, 1200); }
      },
    })));
  box.append(h('div', { class: 'card' }, h('h3', { text: 'Invite more people' }), h('p', { class: 'muted small', text: `Group code ${d.group.id}` }),
    h('button', { text: 'Share invite link', onclick: share }),
    ' ', h('a', { class: 'btn secondary', href: `https://wa.me/?text=${encodeURIComponent(`You're invited to "${d.group.name}" 🎄 ${shareLink()}`)}`, target: '_blank', rel: 'noopener noreferrer', text: 'WhatsApp' })));
  return box;
}

function planTab(d) {
  const byId = new Map(d.activities.map((a) => [a.id, a]));
  const box = h('div');
  const planCard = h('div', { class: 'card' }, h('h2', { text: "The group's plan" }),
    d.plan.length
      ? h('ul', { class: 'list' }, d.plan.map((id) => { const a = byId.get(id); return h('li', {}, h('span', { class: 'ic', text: a.emoji }), h('div', {}, h('strong', { text: a.title }), h('div', { class: 'muted small', text: a.desc }))); }))
      : h('p', { class: 'muted', text: 'Nothing yet. An activity joins the plan when enough people say yes. Nobody sees who voted.' }));
  const todo = d.activities.filter((a) => !a.mine);
  // Swiping comes first so its buttons are on screen; the plan it builds sits underneath.
  box.append(h('div', { class: 'card' }, h('h2', { text: 'What sounds fun?' }), h('p', { class: 'muted small', text: 'Ordered by what your group likes most.' }),
    deck({
      items: todo,
      emptyText: "You've seen all the ideas. The plan updates as others swipe.",
      render: (a) => h('div', {}, h('div', { class: 'big', text: a.emoji }), h('h2', { text: a.title }), h('p', { class: 'muted', text: a.desc })),
      onSwipe: async (a, dir) => {
        await api(`/groups/${ui.id}/activity-swipe`, { method: 'POST', token: ui.token, body: { activityId: a.id, dir } });
        a.mine = dir;
      },
    })));
  box.append(planCard);
  return box;
}

function santaTab(d) {
  const box = h('div');
  const s = d.santa;
  if (!d.group.drawn) {
    box.append(h('div', { class: 'card' }, h('h2', { text: '🎅 Secret Santa' }),
      h('p', { class: 'muted', text: `Each person gives one gift, within ₹${d.group.budget}. The host draws names; you only ever see your own match.` }),
      h('p', { text: `${s.optedIn} joined so far.` }),
      h('button', { class: d.me.santa ? 'secondary' : '', text: d.me.santa ? 'I changed my mind' : "Count me in", onclick: async () => {
        try { await api(`/groups/${ui.id}/santa/join`, { method: 'POST', token: ui.token, body: { in: !d.me.santa } }); await refresh(true); } catch (e) { toast(e.message); }
      } }),
      d.me.isHost && h('div', {}, h('button', { class: 'block', disabled: s.optedIn < 3, text: s.optedIn < 3 ? 'Need at least 3 people to draw' : 'Draw names', onclick: async () => {
        try { await api(`/groups/${ui.id}/santa/draw`, { method: 'POST', token: ui.token }); Sfx.match(); Mascot.shower(['🎁', '✨'], 22); toast('Names drawn! 🎁'); await refresh(true); } catch (e) { toast(e.message); }
      } }))));
    return box;
  }
  if (!s.giftee) {
    box.append(h('div', { class: 'card' }, h('h2', { text: '🎅 Secret Santa' }), h('p', { class: 'muted', text: 'Names were drawn before you joined the draw, so you are not in this round.' })));
    return box;
  }
  Stickers.award('santa');
  const reveal = h('button', { class: `reveal${ui.revealed ? ' shown' : ''}`, 'aria-label': 'Tap to reveal who you are Santa for', text: ui.revealed ? s.giftee.name : 'Tap to reveal', onclick: () => {
    ui.revealed = !ui.revealed;
    reveal.classList.toggle('shown', ui.revealed);
    reveal.textContent = ui.revealed ? s.giftee.name : 'Tap to reveal';
  } });
  box.append(h('div', { class: 'card' }, h('h2', { text: "You're Santa for…" }), reveal,
    h('p', { class: 'muted small', style: 'margin-top:10px', text: `Budget ₹${d.group.budget}. Keep it secret!` })));
  box.append(chatCard('asSanta', 'Send hints to your giftee', 'Anonymous. They will not know it is you.'));
  box.append(chatCard('asGiftee', 'Messages from your Santa', 'Someone is thinking of you. Reply, they will see it.'));
  return box;
}

function chatCard(thread, title, sub) {
  const log = h('div', { class: 'chat', 'data-thread': thread, tabindex: '0', 'aria-label': title });
  const input = h('input', { type: 'text', maxlength: '280', placeholder: thread === 'asSanta' ? 'A hint, a joke, a clue…' : 'Reply to your Santa…', 'aria-label': title });
  const form = h('form', { class: 'sendrow', onsubmit: async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    try { await api(`/groups/${ui.id}/santa/chat`, { method: 'POST', token: ui.token, body: { thread, text } }); await loadChat(); } catch (ex) { toast(ex.message); input.value = text; }
  } }, input, h('button', { type: 'submit', text: 'Send' }));
  return h('div', { class: 'card' }, h('h3', { text: title }), h('div', { class: 'muted small', text: sub }), log, form);
}

async function loadChat() {
  if (ui.tab !== 'santa' || !ui.data || !ui.data.santa.giftee) return;
  let c;
  try { c = await api(`/groups/${ui.id}/santa/chat`, { token: ui.token }); } catch { return; }
  for (const thread of ['asSanta', 'asGiftee']) {
    const log = $app.querySelector(`.chat[data-thread="${thread}"]`);
    if (!log) continue;
    const mine = thread === 'asSanta' ? 'santa' : 'giftee';
    const sig = JSON.stringify(c[thread]);
    if (log.dataset.sig === sig) continue;
    log.dataset.sig = sig;
    const atBottom = log.scrollTop + log.clientHeight >= log.scrollHeight - 8;
    log.replaceChildren(...c[thread].map((m) => h('div', { class: `bubble ${m.from === mine ? 'me' : 'them'}`, text: m.text })));
    if (!c[thread].length) log.append(h('div', { class: 'muted small', text: 'No messages yet.' }));
    if (atBottom) log.scrollTop = log.scrollHeight;
  }
}

function guideTab(d) {
  const first = d.me.celebrated !== 'yes';
  return h('div', {},
    h('div', { class: 'card' }, h('h2', { text: first ? 'A friendly first-timer guide' : 'Helping a friend with their first Christmas' }),
      h('p', { class: 'muted', text: first ? 'Everything you might wonder, and nothing you have to do.' : 'A few things worth explaining to someone new.' })),
    h('ul', { class: 'list' }, GUIDE.map(([ic, t, body]) => h('li', {}, h('span', { class: 'ic', text: ic }), h('div', {}, h('strong', { text: t }), h('div', { class: 'muted', text: body }))))));
}

function groupView(d) {
  const body = { people: peopleTab, plan: planTab, tree: treeTab, santa: santaTab, guide: guideTab }[ui.tab](d);
  return h('div', {},
    h('header', { class: 'group' },
      h('div', { class: 'group-title' }, h('h1', { text: d.group.name }), h('div', { class: 'muted small', text: [d.group.date && fmtDate(d.group.date), d.group.place].filter(Boolean).join(' · ') })),
      h('button', { class: 'secondary', 'aria-label': 'Share invite link', text: 'Share', onclick: share })),
    body,
    h('nav', { class: 'tabs', 'aria-label': 'Sections' }, h('div', { class: 'inner' },
      TABS.map(([k, ic, label]) => h('button', { 'aria-current': ui.tab === k ? 'page' : false, onclick: () => { ui.tab = k; render(); } }, h('span', { class: 'ic', text: ic }), label)))));
}

function render() {
  Mascot.tab(ui.tab);
  $app.replaceChildren(groupView(ui.data));
  loadChat();
}

const signature = (d) => JSON.stringify([d.members, d.matches, d.plan, d.santa, d.group, d.me.santa]);
async function refresh(force) {
  try {
    const d = await api(`/groups/${ui.id}`, { token: ui.token });
    const changed = !ui.data || signature(d) !== signature(ui.data);
    ui.data = d;
    // Redraw unless someone is typing; a focused swipe card must not block updates from other people.
    if (force || changed) { if (force || !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) render(); }
  } catch (e) {
    if (e.status === 401) { ui.data = null; stopPolling(); route(); }
  }
}

function stopPolling() { clearInterval(ui.poll); clearInterval(ui.chatPoll); ui.poll = ui.chatPoll = null; }

/* ---------- router ---------- */

async function route() {
  stopPolling();
  const m = /^#\/g\/([A-Za-z0-9]{6})$/.exec(location.hash);
  if (!m) { Mascot.tab('home'); $app.replaceChildren(homeView()); return; }
  const id = m[1].toUpperCase();
  const token = tokenFor(id);
  if (token) {
    ui.id = id; ui.token = token; ui.data = null; ui.tab = ui.tab || 'people';
    try {
      ui.data = await api(`/groups/${id}`, { token });
      render();
      ui.poll = setInterval(() => { if (!document.hidden) refresh(); }, 7000);
      ui.chatPoll = setInterval(() => { if (!document.hidden) loadChat(); }, 4000);
      return;
    } catch (e) { if (e.status !== 401) { $app.replaceChildren(h('div', { class: 'card empty' }, h('h2', { text: 'Group not found' }), h('a', { href: '#/', text: 'Start a new one' }))); return; } }
  }
  try {
    const info = await api(`/groups/${id}/preview`);
    Mascot.tab('invite');
    $app.replaceChildren(inviteView(id, info));
  } catch {
    $app.replaceChildren(h('div', { class: 'card empty' }, h('h2', { text: 'Group not found' }), h('p', { class: 'muted', text: 'Check the code, or ask your friend to resend the link.' }), h('a', { href: '#/', text: 'Start a new group' })));
  }
}

addEventListener('hashchange', route);
// The home scene is drawn for the current theme, so redraw it when the theme flips.
document.addEventListener('themechange', () => { if (!/^#\/g\//.test(location.hash)) route(); });
route();
