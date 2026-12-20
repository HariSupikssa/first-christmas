// All the rules live here, on the server. The browser never decides who may see what.
const crypto = require('crypto');
const { TAGS, ACTIVITIES } = require('./activities');
const { expiry } = require('./store');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const MAX_MEMBERS = 30;
const CELEBRATED = ['yes', 'little', 'no'];
const bad = (msg) => new HttpError(400, msg);

const rid = (bytes = 6) => crypto.randomBytes(bytes).toString('hex');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const gk = (id) => `GROUP#${id}`;

function text(v, max, field) {
  if (typeof v !== 'string') throw bad(`${field} is required`);
  const t = v.trim();
  if (!t || t.length > max) throw bad(`${field} must be 1 to ${max} characters`);
  return t;
}

function cleanTags(v) {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((t) => TAGS.includes(t)))];
}

function groupCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.randomBytes(6), (b) => alphabet[b % alphabet.length]).join('');
}

function createApp(store) {
  const put = (item) => store.put({ ...item, expiresAt: expiry() });

  async function loadGroup(id) {
    if (!/^[A-Z0-9]{6}$/.test(id)) throw new HttpError(404, 'Group not found');
    const rows = await store.query(gk(id));
    const meta = rows.find((r) => r.sk === 'META');
    if (!meta) throw new HttpError(404, 'Group not found');
    const by = (prefix) => rows.filter((r) => r.sk.startsWith(prefix));
    return {
      meta,
      members: by('MEMBER#').sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id)), // host first, then join order
      pSwipes: by('PSWIPE#'),
      aSwipes: by('ASWIPE#'),
      pairs: by('SANTA#'),
      chat: by('CHAT#'),
    };
  }

  function authenticate(g, header) {
    const token = (header || '').replace(/^Bearer\s+/i, '');
    const [memberId, secret] = token.split('.');
    const me = g.members.find((m) => m.id === memberId);
    if (!me || !secret || sha(secret) !== me.secretHash) throw new HttpError(401, 'Please rejoin this group');
    return me;
  }

  function addMember(groupId, name, celebrated, tags, isHost) {
    const id = rid(4);
    const secret = rid(16);
    const member = { pk: gk(groupId), sk: `MEMBER#${id}`, id, name, celebrated, tags, isHost, santa: false, secretHash: sha(secret), joinedAt: Date.now() };
    return { member, token: `${id}.${secret}` };
  }

  function validateProfile(body) {
    const celebrated = CELEBRATED.includes(body.celebrated) ? body.celebrated : null;
    if (!celebrated) throw bad('Tell us if you have celebrated Christmas before');
    return { name: text(body.name, 30, 'Name'), celebrated, tags: cleanTags(body.tags) };
  }

  const create = async (body) => {
    const profile = validateProfile({ ...body, name: body.hostName });
    const id = groupCode();
    const meta = {
      pk: gk(id), sk: 'META', id,
      name: text(body.name, 60, 'Group name'),
      date: typeof body.date === 'string' ? body.date.slice(0, 40) : '',
      place: typeof body.place === 'string' ? body.place.trim().slice(0, 80) : '',
      budget: Number.isFinite(+body.budget) ? Math.max(0, Math.min(100000, Math.round(+body.budget))) : 0,
      drawn: false, createdAt: Date.now(),
    };
    const { member, token } = addMember(id, profile.name, profile.celebrated, profile.tags, true);
    await put(meta);
    await put(member);
    return { groupId: id, token };
  };

  const preview = async (id) => {
    const g = await loadGroup(id);
    const host = g.members.find((m) => m.isHost);
    return { id, name: g.meta.name, date: g.meta.date, place: g.meta.place, hostName: host ? host.name : '', memberCount: g.members.length };
  };

  const join = async (id, body) => {
    const g = await loadGroup(id);
    if (g.members.length >= MAX_MEMBERS) throw new HttpError(409, 'This group is full');
    const profile = validateProfile(body);
    const { member, token } = addMember(id, profile.name, profile.celebrated, profile.tags, false);
    await put(member);
    return { groupId: id, token };
  };

  // The privacy core: a "match" only exists when both sides swiped right.
  function matchesFor(g, me) {
    const right = new Set(g.pSwipes.filter((s) => s.dir === 'right').map((s) => `${s.from}>${s.to}`));
    return g.members
      .filter((m) => m.id !== me.id && right.has(`${me.id}>${m.id}`) && right.has(`${m.id}>${me.id}`))
      .map((m) => m.id);
  }

  // An activity joins the plan when enough members said yes. Nobody sees who voted.
  function planFor(g) {
    const need = Math.max(2, Math.ceil(g.members.length / 2));
    const votes = new Map();
    for (const s of g.aSwipes) if (s.dir === 'right') votes.set(s.activityId, (votes.get(s.activityId) || 0) + 1);
    return ACTIVITIES.filter((a) => (votes.get(a.id) || 0) >= need).map((a) => a.id);
  }

  function activitiesFor(g, me) {
    const groupTags = new Map();
    for (const m of g.members) for (const t of m.tags) groupTags.set(t, (groupTags.get(t) || 0) + 1);
    const mine = new Map(g.aSwipes.filter((s) => s.memberId === me.id).map((s) => [s.activityId, s.dir]));
    return ACTIVITIES
      .map((a) => ({ ...a, score: a.tags.reduce((n, t) => n + (groupTags.get(t) || 0), 0), mine: mine.get(a.id) || null }))
      .sort((a, b) => b.score - a.score);
  }

  const state = async (id, auth) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    const myPair = g.pairs.find((p) => p.giver === me.id);
    const giftee = myPair && g.members.find((m) => m.id === myPair.giftee);
    return {
      group: { id, name: g.meta.name, date: g.meta.date, place: g.meta.place, budget: g.meta.budget, drawn: g.meta.drawn },
      me: { id: me.id, name: me.name, isHost: me.isHost, celebrated: me.celebrated, tags: me.tags, santa: me.santa },
      members: g.members.map((m) => ({ id: m.id, name: m.name })),
      swiped: Object.fromEntries(g.pSwipes.filter((s) => s.from === me.id).map((s) => [s.to, s.dir])),
      matches: matchesFor(g, me),
      activities: activitiesFor(g, me),
      plan: planFor(g),
      santa: {
        optedIn: g.members.filter((m) => m.santa).length,
        giftee: giftee ? { id: giftee.id, name: giftee.name } : null,
      },
    };
  };

  const dirOf = (v) => {
    if (v !== 'left' && v !== 'right') throw bad('Swipe must be left or right');
    return v;
  };

  const swipePerson = async (id, auth, body) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    const target = g.members.find((m) => m.id === body.targetId);
    if (!target || target.id === me.id) throw bad('Unknown person');
    const dir = dirOf(body.dir);
    await put({ pk: gk(id), sk: `PSWIPE#${me.id}#${target.id}`, from: me.id, to: target.id, dir });
    // The response reveals "matched" only when the other side had already swiped right on me.
    const theirs = g.pSwipes.find((s) => s.from === target.id && s.to === me.id);
    return { matched: dir === 'right' && !!theirs && theirs.dir === 'right' };
  };

  const swipeActivity = async (id, auth, body) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    if (!ACTIVITIES.some((a) => a.id === body.activityId)) throw bad('Unknown activity');
    await put({ pk: gk(id), sk: `ASWIPE#${me.id}#${body.activityId}`, memberId: me.id, activityId: body.activityId, dir: dirOf(body.dir) });
    return { ok: true };
  };

  const santaJoin = async (id, auth, body) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    if (g.meta.drawn) throw new HttpError(409, 'Names are already drawn');
    await put({ ...me, santa: body.in !== false });
    return { ok: true };
  };

  const santaDraw = async (id, auth) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    if (!me.isHost) throw new HttpError(403, 'Only the host can draw names');
    if (g.meta.drawn) throw new HttpError(409, 'Names are already drawn');
    const players = g.members.filter((m) => m.santa);
    if (players.length < 3) throw bad('At least 3 people need to join Secret Santa');
    // Shuffle, then each person gives to the next in the ring: nobody draws themselves.
    for (let i = players.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [players[i], players[j]] = [players[j], players[i]];
    }
    for (let i = 0; i < players.length; i++) {
      await put({ pk: gk(id), sk: `SANTA#${players[i].id}`, giver: players[i].id, giftee: players[(i + 1) % players.length].id });
    }
    await put({ ...g.meta, drawn: true });
    return { ok: true };
  };

  // Two threads per person: "my giftee" (I am the Santa) and "my Santa" (I am the giftee).
  // Thread key is always the giftee's id, so a giftee never learns who their Santa is.
  const chatList = async (id, auth) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    const myPair = g.pairs.find((p) => p.giver === me.id);
    const view = (rows) => rows.map((c) => ({ from: c.from, text: c.text, at: c.at }));
    return {
      asSanta: myPair ? view(g.chat.filter((c) => c.gifteeId === myPair.giftee)) : [],
      asGiftee: view(g.chat.filter((c) => c.gifteeId === me.id)),
      hasSanta: g.pairs.some((p) => p.giftee === me.id),
    };
  };

  const chatSend = async (id, auth, body) => {
    const g = await loadGroup(id);
    const me = authenticate(g, auth);
    const msg = text(body.text, 280, 'Message');
    let gifteeId, from;
    if (body.thread === 'asSanta') {
      const myPair = g.pairs.find((p) => p.giver === me.id);
      if (!myPair) throw bad('You are not in the draw');
      gifteeId = myPair.giftee; from = 'santa';
    } else if (body.thread === 'asGiftee') {
      if (!g.pairs.some((p) => p.giftee === me.id)) throw bad('You are not in the draw');
      gifteeId = me.id; from = 'giftee';
    } else throw bad('Unknown thread');
    const at = Date.now();
    await put({ pk: gk(id), sk: `CHAT#${gifteeId}#${String(at).padStart(14, '0')}#${rid(2)}`, gifteeId, from, text: msg, at });
    return { ok: true };
  };

  return { create, preview, join, state, swipePerson, swipeActivity, santaJoin, santaDraw, chatList, chatSend };
}

module.exports = { createApp, HttpError };
