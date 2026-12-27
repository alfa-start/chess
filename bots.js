/* =====================================================================
   bots.js — Offline bot roster inspired by Chess.com-style personalities
   All names, avatars, books, and lines are original & 100% offline.
   ===================================================================== */
(function (global) {
  'use strict';

  function avatar(bg, accent, emojiText) {
    return `data:image/svg+xml;utf8,` + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <rect width="80" height="80" rx="14" fill="${bg}"/>
        <circle cx="40" cy="40" r="30" fill="${accent}" opacity="0.22"/>
        <text x="40" y="51" font-family="Segoe UI, Arial, sans-serif" font-size="34" text-anchor="middle">${emojiText}</text>
      </svg>`
    );
  }

  const BOTS = [
    {
      id: 'barnaby',
      name: 'Barnaby',
      elo: 250,
      tier: 'Beginner',
      tag: 'Friendly Novice',
      avatar: avatar('#4a6b4e', '#a8d5a2', '🙂'),
      desc: 'Just learned how the pieces move. Loves pushing random pawns and happily shares pieces.',
      depth: 1,
      timeMs: 120,
      randomMoveChance: 0.42,
      blunderChance: 0.45,
      blunderPool: 12,
      noise: 320,
      multiPV: 8,
      aggression: 0,
      queenLove: 0.3,
      solid: 0,
      book: {
        '': ['e2e4', 'd2d4', 'a2a3', 'h2h3'],
        'e2e4': ['e7e5', 'c7c6', 'h7h5'],
        'd2d4': ['d7d5', 'e7e6', 'a7a6']
      },
      lines: {
        start: ["Hi! Let's play a fun game of chess!", "Wait, does the knight go in an L-shape?"],
        capture: ["Ooh, shiny piece!", "Take that! I think."],
        playerCapture: ["Oops, I forgot that was defended!", "Hey, I liked that piece!"],
        check: ["Check! Did I do that right?"],
        win: ["Whoa, I won?! Good game!"],
        lose: ["Good game! I'm still learning."],
        draw: ["A draw! Let's play again!"]
      }
    },
    {
      id: 'milo',
      name: 'Milo',
      elo: 600,
      tier: 'Beginner',
      tag: 'Pawn Pusher',
      avatar: avatar('#5c6c80', '#b8d0eb', '🧢'),
      desc: 'Knows basic captures and simple threats, but often overlooks tactics two moves ahead.',
      depth: 1,
      timeMs: 180,
      randomMoveChance: 0.14,
      blunderChance: 0.30,
      blunderPool: 8,
      noise: 220,
      multiPV: 6,
      aggression: 0.2,
      queenLove: 0.2,
      solid: 0.1,
      book: {
        '': ['e2e4', 'd2d4', 'c2c4'],
        'e2e4': ['e7e5', 'd7d5', 'e7e6'],
        'e2e4 e7e5': ['g1f3', 'f1c4'],
        'e2e4 e7e5 g1f3': ['b8c6', 'd7d6']
      },
      lines: {
        start: ["Ready to push some pawns!", "Don't trap my queen this time!"],
        capture: ["Got one!", "Material is material!"],
        playerCapture: ["Ah, didn't see that one.", "Nice grab!"],
        check: ["Check! Nowhere to hide."],
        win: ["GG! That was exciting."],
        lose: ["Nice game! You spotted everything."],
        draw: ["Tie game! Rematch?"]
      }
    },
    {
      id: 'clara',
      name: 'Clara',
      elo: 1000,
      tier: 'Intermediate',
      tag: 'Solid Builder',
      avatar: avatar('#75587a', '#e3c7e8', '☕'),
      desc: 'Plays calm, principled openings and castles early. Punishes obvious hanging pieces.',
      depth: 2,
      timeMs: 280,
      randomMoveChance: 0.0,
      blunderChance: 0.16,
      blunderPool: 5,
      noise: 110,
      multiPV: 4,
      aggression: 0,
      queenLove: 0,
      solid: 1.0,
      book: {
        '': ['e2e4', 'd2d4'],
        'e2e4': ['e7e5', 'e7e6', 'c7c6'],
        'e2e4 e7e5': ['g1f3', 'f1c4'],
        'e2e4 e7e5 g1f3': ['b8c6'],
        'e2e4 e7e5 g1f3 b8c6': ['f1c4', 'f1b5'],
        'd2d4': ['d7d5', 'g8f6'],
        'd2d4 d7d5': ['c2c4', 'g1f3']
      },
      lines: {
        start: ["Let's aim for a clean, solid game.", "Time to develop the pieces."],
        capture: ["Keeping things tidy.", "I'll accept that trade."],
        playerCapture: ["Good tactical eye!", "I should have doubled-checked that square."],
        check: ["Check. Careful with your king."],
        win: ["Solid play wins the day. GG!"],
        lose: ["Well played! You broke through my structure."],
        draw: ["A balanced game. Good draw!"]
      }
    },
    {
      id: 'vex',
      name: 'Vex',
      elo: 1300,
      tier: 'Intermediate',
      tag: 'Queen Hunter',
      avatar: avatar('#8a3b3b', '#f2a2a2', '👑'),
      desc: 'Brings the queen out early and goes straight for your king. Thrives in chaotic attacks.',
      depth: 2,
      timeMs: 320,
      randomMoveChance: 0.0,
      blunderChance: 0.12,
      blunderPool: 5,
      noise: 85,
      multiPV: 4,
      aggression: 1.1,
      queenLove: 1.5,
      solid: 0,
      book: {
        '': ['e2e4'],
        'e2e4': ['e7e5', 'c7c5'],
        'e2e4 e7e5': ['d1h5', 'f1c4'],
        'e2e4 e7e5 g1f3': ['b8c6', 'd8f6'],
        'e2e4 e7e5 f1c4': ['d8h4', 'b8c6'],
        'd2d4': ['e7e6', 'g8f6']
      },
      lines: {
        start: ["Watch your f-pawn! My queen is coming.", "Who needs development when you have a queen?"],
        capture: ["Mine! Keep attacking!", "Too slow!"],
        playerCapture: ["Hey! My favorite piece!", "Okay, okay, you're sharp."],
        check: ["Check! Feel the pressure?"],
        win: ["Aggressive chess wins again!"],
        lose: ["Fine, you survived the storm. GG!"],
        draw: ["Somehow you escaped!"]
      }
    },
    {
      id: 'kai',
      name: 'Kai',
      elo: 1600,
      tier: 'Advanced',
      tag: 'Tactician',
      avatar: avatar('#356d75', '#9ce0e8', '⚡'),
      desc: 'Sharp tactical player who calculates forcing checks and captures eagerly.',
      depth: 3,
      timeMs: 500,
      randomMoveChance: 0.0,
      blunderChance: 0.06,
      blunderPool: 4,
      noise: 45,
      multiPV: 4,
      aggression: 0.7,
      queenLove: 0,
      solid: 0.3,
      book: {
        '': ['e2e4', 'd2d4'],
        'e2e4': ['c7c5', 'e7e5'],
        'e2e4 c7c5': ['g1f3'],
        'e2e4 c7c5 g1f3': ['d7d6', 'b8c6'],
        'e2e4 e7e5': ['g1f3'],
        'e2e4 e7e5 g1f3': ['b8c6'],
        'e2e4 e7e5 g1f3 b8c6': ['f1b5', 'd2d4'],
        'd2d4': ['g8f6', 'd7d5'],
        'd2d4 g8f6': ['c2c4']
      },
      lines: {
        start: ["Let's see who calculates deeper today.", "Sharp lines ahead."],
        capture: ["Calculated.", "Every tempo counts."],
        playerCapture: ["Strong move! Respect.", "Interesting exchange."],
        check: ["Check. Is your king safe?"],
        win: ["GG! Tactics decide everything."],
        lose: ["Impressive calculation! Well won."],
        draw: ["Dead equal. Good game!"]
      }
    },
    {
      id: 'elena',
      name: 'Elena',
      elo: 1900,
      tier: 'Advanced',
      tag: 'Positional Anchor',
      avatar: avatar('#6e5c3e', '#ebd1a0', '🏛️'),
      desc: 'Loves strong pawn centers, bishop pairs, and slow strategic squeezes.',
      depth: 3,
      timeMs: 700,
      randomMoveChance: 0.0,
      blunderChance: 0.03,
      blunderPool: 3,
      noise: 24,
      multiPV: 3,
      aggression: 0.1,
      queenLove: 0,
      solid: 1.2,
      book: {
        '': ['d2d4', 'c2c4', 'e2e4'],
        'd2d4': ['d7d5', 'g8f6'],
        'd2d4 d7d5': ['c2c4'],
        'd2d4 d7d5 c2c4': ['e7e6', 'c7c6'],
        'e2e4': ['c7c6', 'e7e6', 'e7e5'],
        'e2e4 c7c6': ['d2d4']
      },
      lines: {
        start: ["Good positions win themselves.", "Patience is a weapon."],
        capture: ["Simplifying into a better endgame.", "A small concession adds up."],
        playerCapture: ["Accurate defense.", "You found the right counterplay."],
        check: ["Check."],
        win: ["Structure and patience prevailed. GG."],
        lose: ["Excellent game. You outplayed me."],
        draw: ["A very clean, theoretical draw."]
      }
    },
    {
      id: 'orion',
      name: 'Orion',
      elo: 2300,
      tier: 'Master',
      tag: 'Full Strength',
      avatar: avatar('#2d3142', '#7da0fa', '♟️'),
      desc: 'Plays with deep calculation, zero deliberate blunders, and ruthless precision.',
      depth: 4,
      timeMs: 1100,
      randomMoveChance: 0.0,
      blunderChance: 0.0,
      blunderPool: 2,
      noise: 6,
      multiPV: 2,
      aggression: 0.3,
      queenLove: 0,
      solid: 0.5,
      book: {
        '': ['e2e4', 'd2d4', 'c2c4'],
        'e2e4': ['c7c5', 'e7e5', 'c7c6'],
        'e2e4 e7e5': ['g1f3'],
        'e2e4 e7e5 g1f3': ['b8c6'],
        'e2e4 e7e5 g1f3 b8c6': ['f1b5', 'f1c4'],
        'e2e4 c7c5': ['g1f3'],
        'd2d4': ['g8f6', 'd7d5'],
        'd2d4 g8f6': ['c2c4'],
        'd2d4 g8f6 c2c4': ['e7e6', 'g7g6']
      },
      lines: {
        start: ["Show me your best preparation.", "Maximum focus."],
        capture: ["Forced.", "Evaluation favors me."],
        playerCapture: ["Precise.", "A strong reply."],
        check: ["Check."],
        win: ["Good game. Review the turning point!"],
        lose: ["Remarkable victory. Well played!"],
        draw: ["Well held. A hard-fought draw."]
      }
    }
  ];

  global.BOTS = BOTS;
})(typeof window !== 'undefined' ? window : globalThis);
