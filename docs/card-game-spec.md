# Sammy-O's card battle: spec (draft, 2026-12-18)

Built from Sam's answers in `docs/card-game-pitch.md`. Items marked
**(suggested)** are Claude's fill-ins for things not yet asked; Sam can
change any of them.

## The game, start to end

1. **Open your pack**: 6 stage-1 cards, one of each family (Sak, Rook,
   Fateet, Virri, Pasr, Srookd). Every player gets the same 6. 0 Meat
   tokens.
2. **A round**:
   1. Every player secretly picks one of their cards. **(suggested)**
      Nobody sees the others' cards until all have picked.
   2. The player whose turn it is picks a stat: Strength, Smarts, Life or
      Bite. Turns go round the players. **(suggested)** They pick after
      seeing their own card only.
   3. Cards are shown. Highest number on that stat wins every card in the
      middle, plus **3 Meat tokens**.
   4. **Draw** (top numbers equal): the cards stay in the middle; the
      tied players each play another card, on the same stat; repeat until
      someone is highest. If a tied player has no card left to play,
      everyone takes their own cards back.
3. **Evolve**: between rounds, spend tokens on any of your cards: 10 to
   go from stage 1 to 2, 20 from stage 2 to 3. The card is swapped for
   the next card in its family. **(suggested)** Tokens are the player's,
   kept all game.
4. **The end**: when one player has every card, they win.

## Modes (both wanted by Sam)

- **Against the computer** on one device. **(suggested)** The computer
  picks a random card and, on its turn, its card's best stat.
- **Multiplayer**, each player on their own device, using The Traitors'
  host and join with a symbol code through Gareth's Firebase project.
  **(suggested)** 2 to 4 players.

## Build order (suggested)

1. The rules as a pure module with unit tests (`sammy-os/js/rules.js`).
2. Against the computer: pack, round, draw, tokens, evolve, win.
3. Multiplayer on separate devices.

## Code layout

`sammy-os/` like `traitors/`: `index.html`, `js/`, `css/`, `assets/`,
`tests/`, `js/version.js`. The home page's "Coming soon" tile becomes a
link to it; added to `run_tests.sh` and `tools/playtest.sh`.
