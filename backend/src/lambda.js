const { createApp, HttpError } = require('./app');
const { memoryStore, dynamoStore } = require('./store');

const store = process.env.TABLE ? dynamoStore(process.env.TABLE) : memoryStore();
const app = createApp(store);

const ID = '([A-Z0-9]{6})';
const ROUTES = [
  ['POST', /^\/groups$/, (m, b) => app.create(b)],
  ['GET', new RegExp(`^/groups/${ID}/preview$`), (m) => app.preview(m[1])],
  ['POST', new RegExp(`^/groups/${ID}/join$`), (m, b) => app.join(m[1], b)],
  ['GET', new RegExp(`^/groups/${ID}$`), (m, b, a) => app.state(m[1], a)],
  ['POST', new RegExp(`^/groups/${ID}/swipe$`), (m, b, a) => app.swipePerson(m[1], a, b)],
  ['POST', new RegExp(`^/groups/${ID}/activity-swipe$`), (m, b, a) => app.swipeActivity(m[1], a, b)],
  ['POST', new RegExp(`^/groups/${ID}/santa/join$`), (m, b, a) => app.santaJoin(m[1], a, b)],
  ['POST', new RegExp(`^/groups/${ID}/santa/draw$`), (m, b, a) => app.santaDraw(m[1], a)],
  ['GET', new RegExp(`^/groups/${ID}/santa/chat$`), (m, b, a) => app.chatList(m[1], a)],
  ['POST', new RegExp(`^/groups/${ID}/santa/chat$`), (m, b, a) => app.chatSend(m[1], a, b)],
];

const reply = (status, body) => ({
  statusCode: status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  try {
    const method = event.requestContext.http.method;
    const path = event.rawPath.replace(/^\/api/, '') || '/';
    let body = {};
    if (event.body) {
      if (event.body.length > 4000) throw new HttpError(413, 'Request too large');
      try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body); }
      catch { throw new HttpError(400, 'Invalid JSON'); }
    }
    const auth = event.headers && (event.headers.authorization || event.headers.Authorization);
    for (const [m, re, fn] of ROUTES) {
      const match = m === method && re.exec(path);
      if (match) return reply(200, await fn(match, body, auth));
    }
    throw new HttpError(404, 'Not found');
  } catch (e) {
    if (e instanceof HttpError) return reply(e.status, { error: e.message });
    console.error(e);
    return reply(500, { error: 'Something went wrong' });
  }
};
