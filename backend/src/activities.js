// Curated suggestions, matched to the group's interest tags. No AI needed for v1.
const TAGS = ['food', 'movies', 'music', 'outdoors', 'crafts', 'games', 'faith', 'cosy'];

const ACTIVITIES = [
  { id: 'movie-night', emoji: '🎬', title: 'Christmas movie night', desc: 'Blankets, snacks and a feel-good film like Klaus, Elf or Home Alone.', tags: ['movies', 'cosy'] },
  { id: 'plum-cake', emoji: '🍰', title: 'Bake a plum cake together', desc: 'The classic Christmas cake. Soak the fruit, stir the batter, taste as you go.', tags: ['food', 'crafts'] },
  { id: 'carols', emoji: '🎶', title: 'Sing carols (badly, on purpose)', desc: 'Lyrics on phones, no talent required. Walk the street or stay in the living room.', tags: ['music', 'outdoors'] },
  { id: 'lights-walk', emoji: '✨', title: 'See the lit-up streets and cribs', desc: 'Walk or ride around to see the decorations, stars and nativity cribs.', tags: ['outdoors'] },
  { id: 'church-visit', emoji: '⛪', title: 'Visit a church service as a guest', desc: 'A carol service or midnight mass. Visitors are welcome; dress modestly and sit quietly.', tags: ['faith'] },
  { id: 'paper-stars', emoji: '⭐', title: 'Make paper star lanterns', desc: 'Fold, glue, hang. The star on top of everything is a Christmas classic.', tags: ['crafts', 'cosy'] },
  { id: 'potluck', emoji: '🍽️', title: 'Christmas potluck feast', desc: 'Everyone brings one dish. Share stories behind the food.', tags: ['food'] },
  { id: 'game-day', emoji: '🃏', title: 'Board game and card afternoon', desc: 'Long games, friendly rivalry, a plate of snacks in the middle.', tags: ['games', 'cosy'] },
  { id: 'chai-hop', emoji: '☕', title: 'Hot chocolate and chai hop', desc: 'Try a warm drink at three different cafes.', tags: ['food', 'outdoors'] },
  { id: 'playlist-swap', emoji: '🎧', title: 'Christmas playlist swap', desc: 'Everyone adds five songs. No skipping, no judging.', tags: ['music', 'cosy'] },
  { id: 'cookies', emoji: '🍪', title: 'Bake and decorate cookies', desc: 'Icing, sprinkles and a very competitive best-looking-cookie vote.', tags: ['food', 'crafts'] },
  { id: 'cards-wrap', emoji: '🎁', title: 'Gift wrapping and card writing', desc: 'Wrap gifts and write notes to people you care about.', tags: ['crafts', 'cosy'] },
  { id: 'trivia', emoji: '🌍', title: 'Christmas around the world trivia', desc: 'From Kerala to Kraków: learn how other places celebrate.', tags: ['games', 'faith'] },
  { id: 'video-call', emoji: '📞', title: 'Video-call someone far away', desc: 'Pass the phone around so everyone can say hello.', tags: ['cosy'] },
  { id: 'blanket-drive', emoji: '🧣', title: 'Give blankets or food to people who need them', desc: 'Winter is hard on many people. Do one kind thing together.', tags: ['outdoors', 'faith'] },
];

module.exports = { TAGS, ACTIVITIES };
