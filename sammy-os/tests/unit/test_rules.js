// Sammy-O's rules (docs/card-game-spec.md), from Sam's answers.
import { test, assert } from "../framework.js";
import { FAMILIES, STATS, cardName, statOf, picture } from "../../js/cards.js";
import {
  newGame, playCard, chooseStat, ready, resolve, waitingFor, winnerOf,
  canEvolve, evolve, computerCard, computerStat, computerEvolve, seeded,
} from "../../js/rules.js";

const byName = (game, p, name) => game.players[p].hand.find((c) => cardName(c) === name).id;
const STRENGTH = 0, SMARTS = 1, LIFE = 2, BITE = 3;

test("Sam's 18 cards: 6 families of 3, with his names and numbers", () => {
  assert.eq(FAMILIES.length, 6);
  for (const f of FAMILIES) assert.eq(f.length, 3);
  assert.eq(STATS, ["Strength", "Smarts", "Life", "Bite"]);
  assert.eq(FAMILIES.flat().map((c) => c.name), ["Sak", "Silir", "Miersllis", "Rook", "Woll", "Call", "Fateet", "Feeri", "Fienn", "Virri", "Rade", "Roor", "Pasr", "Oncaptipac", "Megps", "Srookd", "Ronw", "Bllato"]);
  assert.eq(FAMILIES[0][0].stats, [25, 10, 25, 100], "Sak");
  assert.eq(FAMILIES[3][2].stats, [150, 50, 100, 190], "Roor");
  assert.eq(picture({ family: 5, stage: 1 }), "assets/cards/family6-stage1.png");
});

test("everyone opens the same pack: 6 stage-1 cards, one of each family, no tokens", () => {
  const game = newGame(["Sam", "Computer"]);
  for (const pl of game.players) {
    assert.eq(pl.hand.map(cardName), ["Sak", "Rook", "Fateet", "Virri", "Pasr", "Srookd"]);
    assert.eq(pl.tokens, 0);
  }
  const ids = game.players.flatMap((pl) => pl.hand.map((c) => c.id));
  assert.eq(new Set(ids).size, 12, "every card is its own card");
  assert.eq(game.picker, 0, "the first player picks the number first");
});

test("higher number wins both cards and 3 Meat tokens", () => {
  const game = newGame(["Sam", "Computer"]);
  playCard(game, 0, byName(game, 0, "Sak"));      // Bite 100
  playCard(game, 1, byName(game, 1, "Fateet"));   // Bite 50
  assert.notOk(ready(game), "the number isn't picked yet");
  chooseStat(game, 0, BITE);
  assert.ok(ready(game));
  const r = resolve(game);
  assert.eq(r.winner, 0);
  assert.eq(r.won.map(cardName).sort(), ["Fateet", "Sak"]);
  assert.eq(game.players[0].hand.length, 7);
  assert.eq(game.players[1].hand.length, 5);
  assert.eq(game.players[0].tokens, 3);
  assert.eq(game.players[1].tokens, 0);
});

test("the picker takes turns", () => {
  const game = newGame(["Sam", "Computer"]);
  const turn = () => {
    playCard(game, 0, game.players[0].hand[0].id);
    playCard(game, 1, game.players[1].hand[1].id);
    chooseStat(game, game.picker, STRENGTH);
    return resolve(game);
  };
  assert.eq(game.picker, 0);
  assert.ok(turn().winner !== null);
  assert.eq(game.picker, 1);
  let threw = false;
  try { chooseStat(game, 0, BITE); } catch { threw = true; }
  assert.ok(threw, "not your turn to pick");
});

test("a draw: cards stay in the middle, go again on the same number, winner takes them all", () => {
  const game = newGame(["Sam", "Computer"]);
  playCard(game, 0, byName(game, 0, "Sak"));
  playCard(game, 1, byName(game, 1, "Sak"));
  chooseStat(game, 0, BITE);
  const r1 = resolve(game);
  assert.ok(r1.draw);
  assert.eq(r1.winner, null);
  assert.eq(game.middle.length, 2, "both Saks stay in the middle");
  assert.eq(game.stat, BITE, "same number");
  assert.eq(waitingFor(game), [0, 1]);
  assert.ok(ready(game) === false);
  playCard(game, 0, byName(game, 0, "Virri"));    // Bite 100
  playCard(game, 1, byName(game, 1, "Pasr"));     // Bite 50
  assert.ok(ready(game), "no new pick: the number stays");
  const r2 = resolve(game);
  assert.eq(r2.winner, 0);
  assert.eq(r2.won.length, 4, "all four cards");
  assert.eq(game.players[0].hand.length, 8);
  assert.eq(game.players[1].hand.length, 4);
  assert.eq(game.players[0].tokens, 3);
  assert.eq(game.picker, 1, "then the next player picks");
  assert.eq(game.middle.length, 0);
});

test("a draw with no cards left: everyone takes their own cards back", () => {
  const game = newGame(["Sam", "Computer"]);
  game.players[0].hand = game.players[0].hand.slice(0, 1);   // Sam has only Sak
  playCard(game, 0, byName(game, 0, "Sak"));
  playCard(game, 1, byName(game, 1, "Sak"));
  chooseStat(game, 0, STRENGTH);
  const r = resolve(game);
  assert.ok(r.draw && r.giveBack);
  assert.eq(game.players[0].hand.map(cardName), ["Sak"]);
  assert.eq(game.players[1].hand.length, 6);
  assert.eq(game.players[0].tokens + game.players[1].tokens, 0, "no tokens for a draw");
  assert.notOk(game.over);
});

test("Meat tokens evolve: 10 from stage 1 to 2, 20 from stage 2 to 3", () => {
  const game = newGame(["Sam", "Computer"]);
  const me = game.players[0];
  const sak = me.hand[0];
  assert.notOk(canEvolve(me, sak), "no tokens yet");
  me.tokens = 9;
  assert.notOk(canEvolve(me, sak));
  me.tokens = 12;
  evolve(game, 0, sak.id);
  assert.eq(cardName(sak), "Silir");
  assert.eq(me.tokens, 2);
  me.tokens = 19;
  assert.notOk(canEvolve(me, sak), "stage 2 needs 20");
  me.tokens = 20;
  evolve(game, 0, sak.id);
  assert.eq(cardName(sak), "Miersllis");
  assert.eq(me.tokens, 0);
  me.tokens = 100;
  assert.notOk(canEvolve(me, sak), "stage 3 is the last");
  assert.eq(statOf(sak, SMARTS), 90);
});

test("whoever has every card wins", () => {
  const game = newGame(["Sam", "Computer"]);
  game.players[1].hand = [game.players[1].hand[0]];   // the computer has one card left
  playCard(game, 0, byName(game, 0, "Rook"));          // Life 100
  playCard(game, 1, game.players[1].hand[0].id);       // Sak, Life 25
  chooseStat(game, 0, LIFE);
  resolve(game);
  assert.ok(game.over);
  assert.eq(winnerOf(game), 0);
});

test("the computer plays one of its own cards and picks its card's biggest number", () => {
  const game = newGame(["Sam", "Computer"]);
  const rng = seeded(4);
  for (let i = 0; i < 20; i++) {
    const id = computerCard(game, 1, rng);
    assert.ok(game.players[1].hand.some((c) => c.id === id));
  }
  assert.eq(computerStat({ family: 0, stage: 1 }), BITE, "Sak: Bite 100");
  assert.eq(computerStat({ family: 1, stage: 3 }), LIFE, "Call: Life 190");
  assert.eq(computerStat({ family: 2, stage: 3 }), STRENGTH, "Fienn: Strength 190");
});

test("the computer spends its tokens evolving, cheapest first", () => {
  const game = newGame(["Sam", "Computer"]);
  game.players[1].tokens = 25;
  const done = computerEvolve(game, 1);
  assert.eq(done.length, 2, "two stage-1 cards at 10 each");
  assert.eq(game.players[1].tokens, 5);
});

// A helper that searches must give up (CLAUDE.md landmines): 3000 rounds.
test("whole games against the computer always end, with one winner", () => {
  const lengths = [];
  for (let seed = 1; seed <= 40; seed++) {
    const rng = seeded(seed);
    const game = newGame(["A", "B"]);
    let rounds = 0;
    while (!game.over && rounds < 3000) {
      for (const p of [0, 1]) computerEvolve(game, p);
      do {
        for (const p of waitingFor(game)) playCard(game, p, computerCard(game, p, rng));
        if (game.stat === null) chooseStat(game, game.picker, computerStat(game.played[game.picker]));
        rounds++;
      } while (resolve(game).draw && !game.over && game.middle.length > 0);
    }
    assert.ok(game.over, `seed ${seed} ended`);
    const w = winnerOf(game);
    assert.eq(game.players[w].hand.length, 12, "the winner has every card");
    lengths.push(rounds);
  }
  lengths.sort((a, b) => a - b);
  console.log("rounds per game, middle:", lengths[20], "longest:", lengths[39]);
});
