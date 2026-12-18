// The rules of Sammy-O's, Sam's card battle (docs/card-game-spec.md).
// Pure: no page, no timers, so the tests can play whole games.
//
// A round: everyone still in plays a card; the picker chooses a number
// (Strength, Smarts, Life or Bite); the highest number wins every card in
// the middle and 3 Meat tokens. A draw leaves the cards in the middle and
// the tied players play again on the same number, until someone is
// highest; if a tied player has no card left, everyone takes their own
// cards back. The picker takes turns. Meat tokens evolve a card: 10 from
// stage 1 to 2, 20 from stage 2 to 3. Whoever ends up with every card
// wins.
import { FAMILIES, statOf } from "./cards.js";

export const WIN_TOKENS = 3;
export const EVOLVE_COST = { 1: 10, 2: 20 };

// A repeatable dice (the same seed gives the same game), for the tests.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Everyone opens a pack: the 6 stage-1 cards, one of each family.
export function newGame(names) {
  let id = 0;
  const players = names.map((name) => ({
    name,
    tokens: 0,
    hand: FAMILIES.map((_, family) => ({ id: id++, family, stage: 1 })),
  }));
  const game = { players, picker: 0, stat: null, middle: [], played: {}, contenders: [], over: false };
  startRound(game);
  return game;
}

function startRound(game) {
  game.stat = null;
  game.middle = [];
  game.played = {};
  game.contenders = game.players.map((_, i) => i).filter((i) => game.players[i].hand.length > 0);
}

// Who still has to play a card this go.
export const waitingFor = (game) => game.contenders.filter((p) => !(p in game.played));

export function playCard(game, p, cardId) {
  if (!game.contenders.includes(p)) throw new Error(`player ${p} is not in this go`);
  if (p in game.played) throw new Error(`player ${p} has already played`);
  const hand = game.players[p].hand;
  const at = hand.findIndex((c) => c.id === cardId);
  if (at < 0) throw new Error(`player ${p} has no card ${cardId}`);
  game.played[p] = hand.splice(at, 1)[0];
}

export function chooseStat(game, p, stat) {
  if (p !== game.picker) throw new Error(`it's player ${game.picker}'s turn to pick`);
  if (game.stat !== null) throw new Error("the number is already picked");
  if (!(stat >= 0 && stat < 4)) throw new Error(`no number ${stat}`);
  game.stat = stat;
}

// Ready to show the cards: everyone has played and the number is picked.
export const ready = (game) => game.stat !== null && waitingFor(game).length === 0;

// Show the cards and settle the go. Returns what happened:
//   shown     [{ p, card, value }] for the cards just played
//   winner    the player who won, or null for a draw
//   won       the cards the winner took (all of the middle)
//   draw      true when the top numbers were the same
//   giveBack  true when a tied player had no card left, so everyone
//             took their own cards back
export function resolve(game) {
  if (!ready(game)) throw new Error("not everyone has played yet");
  const stat = game.stat;
  const shown = game.contenders.map((p) => ({ p, card: game.played[p], value: statOf(game.played[p], stat) }));
  const best = Math.max(...shown.map((s) => s.value));
  const top = shown.filter((s) => s.value === best).map((s) => s.p);
  for (const s of shown) game.middle.push({ card: s.card, from: s.p });
  game.played = {};
  const result = { stat, shown, winner: null, won: [], draw: top.length > 1, giveBack: false };
  if (top.length === 1) {
    const winner = game.players[top[0]];
    result.winner = top[0];
    result.won = game.middle.map((m) => m.card);
    winner.hand.push(...result.won);
    winner.tokens += WIN_TOKENS;
    endRound(game);
  } else if (top.some((p) => game.players[p].hand.length === 0)) {
    result.giveBack = true;
    for (const m of game.middle) game.players[m.from].hand.push(m.card);
    endRound(game);
  } else {
    game.contenders = top;   // the tied players go again, same number
  }
  return result;
}

function endRound(game) {
  const left = game.players.map((_, i) => i).filter((i) => game.players[i].hand.length > 0);
  if (left.length <= 1) {
    game.over = true;
    game.contenders = [];
    return;
  }
  // The next player round from this one, who still has cards, picks.
  const n = game.players.length;
  for (let k = 1; k <= n; k++) {
    const p = (game.picker + k) % n;
    if (game.players[p].hand.length > 0) { game.picker = p; break; }
  }
  startRound(game);
}

// The winner: the one player left with cards (null until then).
export function winnerOf(game) {
  if (!game.over) return null;
  return game.players.findIndex((pl) => pl.hand.length > 0);
}

export const canEvolve = (player, card) => card.stage < 3 && player.tokens >= EVOLVE_COST[card.stage];

export function evolve(game, p, cardId) {
  const player = game.players[p];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card) throw new Error(`player ${p} has no card ${cardId}`);
  if (!canEvolve(player, card)) throw new Error(`can't evolve card ${cardId}`);
  player.tokens -= EVOLVE_COST[card.stage];
  card.stage += 1;
  return card;
}

// ─── The computer player ────────────────────────────────────────────────

// Any of its cards, at random.
export function computerCard(game, p, rng) {
  const hand = game.players[p].hand;
  return hand[Math.floor(rng() * hand.length)].id;
}

// Its card's biggest number.
export function computerStat(card) {
  let best = 0;
  for (let s = 1; s < 4; s++) if (statOf(card, s) > statOf(card, best)) best = s;
  return best;
}

// Spends its tokens, cheapest evolution first. Returns the cards evolved.
export function computerEvolve(game, p) {
  const player = game.players[p];
  const done = [];
  for (;;) {
    const options = player.hand.filter((c) => canEvolve(player, c));
    if (options.length === 0) return done;
    options.sort((a, b) => a.stage - b.stage);
    done.push(evolve(game, p, options[0].id));
  }
}
