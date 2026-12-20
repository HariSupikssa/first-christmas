'use strict';
// Public-domain carols, transcribed by hand and simplified for a music box.
// "note:beats", bars separated by "|". A bar's beats must add up to `meter`; `pickup` is a short lead-in before bar 1.
const SONGS = [
  {
    id: 'jingle', title: 'Jingle Bells', bpm: 176, meter: 4,
    notes: [
      'E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4',
      'F4:1 F4:1 F4:1.5 F4:.5 | F4:1 E4:1 E4:1 E4:.5 E4:.5 | E4:1 D4:1 D4:1 E4:1 | D4:2 G4:2',
      'E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:.5 | E4:4',
      'F4:1 F4:1 F4:1.5 F4:.5 | F4:1 E4:1 E4:1 E4:.5 E4:.5 | G4:1 G4:1 F4:1 D4:1 | C4:4',
    ].join(' | '),
  },
  {
    id: 'wish', title: 'We Wish You a Merry Christmas', bpm: 132, meter: 3, pickup: true,
    notes: 'G4:1 | C5:1 C5:.5 D5:.5 C5:.5 B4:.5 | A4:1 A4:1 A4:1 | D5:1 D5:.5 E5:.5 D5:.5 C5:.5 | B4:1 G4:1 G4:1 | E5:1 E5:.5 F5:.5 E5:.5 D5:.5 | C5:1 A4:1 G4:.5 G4:.5 | A4:1 D5:1 B4:1 | C5:3',
  },
  {
    id: 'silent', title: 'Silent Night', bpm: 104, meter: 3,
    notes: 'G4:1.5 A4:.5 G4:1 | E4:3 | G4:1.5 A4:.5 G4:1 | E4:3 | C5:3 | G4:1.5 E4:1.5 | G4:1.5 F4:.5 D4:1 | C4:3',
  },
  {
    id: 'deck', title: 'Deck the Halls', bpm: 150, meter: 4,
    notes: 'C5:1.5 B4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | G4:.5 A4:.5 B4:.5 G4:.5 A4:1.5 G4:.5 | F4:1 E4:1 D4:1 C4:1',
  },
  {
    id: 'joy', title: 'Joy to the World', bpm: 138, meter: 4,
    notes: 'C5:1.5 B4:.5 A4:1 G4:1 | F4:1.5 E4:.5 D4:1 C4:1 | E4:1 G4:1 C5:2',
  },
];

if (typeof module !== 'undefined' && module.exports) module.exports = SONGS;
else window.SONGS = SONGS;
