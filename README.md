# First Christmas

**Your first Christmas, by invitation.** A private group app for a friend who celebrates Christmas to invite a friend who has never celebrated it (or for anyone looking for company on the day), without anyone being embarrassed.

Built solo for **Winter Hacks** (WeMakeDevs x AWS Builder Center, Dec 17–20, 2026). Live at https://d20zmbs28vz1rh.cloudfront.net

## The idea

Being invited to a festival that is not yours can feel awkward, and so can asking to be invited. First Christmas removes the awkward step:

1. **Start a private group** and share the link. No sign-up.
2. **Swipe on each other, privately.** It works like a double opt-in: a match only exists when *both* people swipe right. A "no" is never shown to anyone, and a one-sided "yes" shows nothing.
3. **Swipe on activities** (movie night, plum cake, carols…). An idea joins the group plan when enough people say yes.
4. **Secret Santa** inside the group, with anonymous hints between Santa and giftee. Nobody, including the host, can see who drew whom.
5. **A guide for first-timers** (food, gifts, manners), shown only to the people who need it. Answers to "have you celebrated before?" are visible only to the person who gave them.
6. **Reasons to come back:** a shared group tree that fills in as the group does things, a sticker book with hidden stickers, a daily gift, a snowman who plays music-box carols, and a few easter eggs. Light and a "candlelit" dark theme.

## How it runs on AWS

```
Phone ─▶ Amazon CloudFront ─┬─▶ Amazon S3 (static app, private bucket, Origin Access Control)
                            └─▶ /api/* ─▶ Amazon API Gateway (HTTP API) ─▶ AWS Lambda (Node.js 22, arm64) ─▶ Amazon DynamoDB
                                                                                         └▶ Amazon CloudWatch Logs
```

- **One template, one command.** `template.yaml` (AWS SAM) creates everything. `deploy.sh` packages and deploys it, then syncs `web/` to S3.
- **Same-origin API.** CloudFront routes `/api/*` to the API, so there is no CORS.
- **Privacy is enforced on the server.** Lambda builds each person's view of the group from the data, so a client can never ask for something it should not see. Member secrets are stored only as SHA-256 hashes.
- **Cheap and self-cleaning.** DynamoDB is on-demand with a single table and a TTL, so groups delete themselves after 60 days. The API is throttled (50 rps, burst 100).

## Run it locally

Needs Node.js 22 or later. No dependencies to install.

```sh
cd backend
node local.js          # http://localhost:3000, in-memory store
node --test            # 17 tests, including the privacy rules
```

## Deploy

```sh
AWS_PROFILE=<your profile> sh deploy.sh
```

## Layout

| Path | What |
|---|---|
| `backend/src/app.js` | All the rules: groups, swipes, matches, plan, Secret Santa, chat |
| `backend/src/lambda.js` | HTTP routing, body limits, error replies |
| `backend/src/store.js` | In-memory store (local, tests) and DynamoDB store |
| `backend/test/` | Tests for privacy, matching, the Santa draw and the songs |
| `web/` | The app: plain JavaScript, no build step. `scene.js` (village, tree, stickers), `audio.js` + `songs.js` (a Web Audio music box), `mascot.js` (the snowman) |
| `template.yaml`, `deploy.sh` | Infrastructure and deployment |

## AI tools used

- **Claude Code** (Anthropic) was used throughout to plan, write and review code, tests, copy and this demo.

## Credits and licences

- Fonts: Fraunces, Lora and Caveat from Google Fonts (SIL Open Font License), loaded from Google's servers.
- Music: the five carols (Jingle Bells, We Wish You a Merry Christmas, Silent Night, Deck the Halls, Joy to the World) are public-domain melodies, written out as notes in `web/songs.js` and played by an in-browser synthesiser. No audio files.
- Art: all illustrations (village, tree, snowman, ornaments) are original SVG drawn for this project. Emoji come from the viewer's device.
- No third-party packages.
