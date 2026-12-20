const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { memoryStore } = require('../src/store');

const bearer = (t) => `Bearer ${t}`;

async function setup(names = ['Asha', 'Ben', 'Chitra', 'Dev']) {
  const app = createApp(memoryStore());
  const made = await app.create({ name: 'Our first Christmas', hostName: names[0], celebrated: 'yes', tags: ['food'], date: '2026-12-25', place: 'Asha\'s home', budget: 500 });
  const people = [{ name: names[0], token: bearer(made.token) }];
  for (const name of names.slice(1)) {
    const j = await app.join(made.groupId, { name, celebrated: 'no', tags: ['movies'] });
    people.push({ name, token: bearer(j.token) });
  }
  const id = made.groupId;
  const st = await app.state(id, people[0].token);
  for (const p of people) p.id = st.members.find((m) => m.name === p.name).id;
  return { app, id, people };
}

test('a one-sided right swipe reveals nothing to either person', async () => {
  const { app, id, people: [asha, ben] } = await setup();
  const r = await app.swipePerson(id, asha.token, { targetId: ben.id, dir: 'right' });
  assert.equal(r.matched, false);
  assert.deepEqual((await app.state(id, asha.token)).matches, []);
  assert.deepEqual((await app.state(id, ben.token)).matches, []);
});

test('two right swipes make a match for both', async () => {
  const { app, id, people: [asha, ben] } = await setup();
  await app.swipePerson(id, asha.token, { targetId: ben.id, dir: 'right' });
  const r = await app.swipePerson(id, ben.token, { targetId: asha.id, dir: 'right' });
  assert.equal(r.matched, true);
  assert.deepEqual((await app.state(id, asha.token)).matches, [ben.id]);
  assert.deepEqual((await app.state(id, ben.token)).matches, [asha.id]);
});

test('a left swipe never matches, and a later right swipe from the other side stays hidden', async () => {
  const { app, id, people: [asha, ben] } = await setup();
  await app.swipePerson(id, asha.token, { targetId: ben.id, dir: 'left' });
  const r = await app.swipePerson(id, ben.token, { targetId: asha.id, dir: 'right' });
  assert.equal(r.matched, false);
  assert.deepEqual((await app.state(id, ben.token)).matches, []);
});

test('state never leaks other people\'s swipes, tokens or first-timer answers', async () => {
  const { app, id, people: [asha, ben] } = await setup();
  await app.swipePerson(id, asha.token, { targetId: ben.id, dir: 'right' });
  const json = JSON.stringify(await app.state(id, ben.token));
  assert.ok(!json.includes('secretHash'));
  assert.ok(!json.includes('"celebrated":"yes"'), 'host answer must not be visible to guests');
  assert.deepEqual((await app.state(id, ben.token)).swiped, {});
});

test('requests with a bad or missing token are rejected', async () => {
  const { app, id } = await setup();
  await assert.rejects(app.state(id, bearer('nope.nope')), { status: 401 });
  await assert.rejects(app.state(id, undefined), { status: 401 });
});

test('an activity joins the plan only when enough members swipe right', async () => {
  const { app, id, people } = await setup();
  await app.swipeActivity(id, people[0].token, { activityId: 'movie-night', dir: 'right' });
  assert.deepEqual((await app.state(id, people[0].token)).plan, []);
  await app.swipeActivity(id, people[1].token, { activityId: 'movie-night', dir: 'right' });
  assert.deepEqual((await app.state(id, people[2].token)).plan, ['movie-night']);
});

test('only the host can draw, and it needs three players', async () => {
  const { app, id, people } = await setup();
  for (const p of people.slice(0, 2)) await app.santaJoin(id, p.token, { in: true });
  await assert.rejects(app.santaDraw(id, people[1].token), { status: 403 });
  await assert.rejects(app.santaDraw(id, people[0].token), { status: 400 });
});

test('the draw gives everyone exactly one giftee, never themselves, and each person sees only their own', async () => {
  const { app, id, people } = await setup();
  for (const p of people) await app.santaJoin(id, p.token, { in: true });
  await app.santaDraw(id, people[0].token);
  const gifted = new Set();
  for (const p of people) {
    const st = await app.state(id, p.token);
    assert.ok(st.santa.giftee, 'everyone gets a giftee');
    assert.notEqual(st.santa.giftee.id, p.id);
    gifted.add(st.santa.giftee.id);
  }
  assert.equal(gifted.size, people.length);
  await assert.rejects(app.santaDraw(id, people[0].token), { status: 409 });
});

test('santa chat is anonymous and reaches only the right two people', async () => {
  const { app, id, people } = await setup();
  for (const p of people) await app.santaJoin(id, p.token, { in: true });
  await app.santaDraw(id, people[0].token);
  const sender = people[1];
  const giftee = people.find(async () => false) && (await app.state(id, sender.token)).santa.giftee;
  await app.chatSend(id, sender.token, { thread: 'asSanta', text: 'Hint: you like cake' });
  const receiver = people.find((p) => p.id === giftee.id);
  const inbox = await app.chatList(id, receiver.token);
  assert.equal(inbox.asGiftee.length, 1);
  assert.equal(inbox.asGiftee[0].text, 'Hint: you like cake');
  assert.ok(!JSON.stringify(inbox).includes(sender.id) && !JSON.stringify(inbox).includes(sender.name));
  const bystander = people.find((p) => p.id !== sender.id && p.id !== receiver.id);
  const other = await app.chatList(id, bystander.token);
  assert.equal(other.asGiftee.length, 0);
  assert.equal(other.asSanta.length, 0);
  // the giftee can reply to their Santa and the Santa sees it
  await app.chatSend(id, receiver.token, { thread: 'asGiftee', text: 'Thank you!' });
  assert.equal((await app.chatList(id, sender.token)).asSanta.length, 2);
});

test('input is validated', async () => {
  const app = createApp(memoryStore());
  await assert.rejects(app.create({ name: '', hostName: 'A', celebrated: 'yes' }), { status: 400 });
  await assert.rejects(app.create({ name: 'x', hostName: 'A', celebrated: 'maybe' }), { status: 400 });
});

test('members come back host first, then in join order, for every caller', async () => {
  const app = createApp(memoryStore());
  const made = await app.create({ name: 'Order', hostName: 'Asha', celebrated: 'yes', tags: [], date: '', place: '', budget: 100 });
  const tokens = [bearer(made.token)];
  for (const name of ['Chitra', 'Dev', 'Bea']) {
    await new Promise((r) => setTimeout(r, 3));
    tokens.push(bearer((await app.join(made.groupId, { name, celebrated: 'no', tags: [] })).token));
  }
  for (const t of tokens) {
    const names = (await app.state(made.groupId, t)).members.map((m) => m.name);
    assert.deepEqual(names, ['Asha', 'Chitra', 'Dev', 'Bea']);
  }
});
