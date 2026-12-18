// Sammy-O's against the computer: the screens and taps. The rules are in
// rules.js (pure, tested); this file only draws and handles touches.
import "./fit.js";
import { VERSION } from "./version.js";
import { STATS, STAT_COLOURS, cardName, info, picture } from "./cards.js";
import {
  newGame, playCard, chooseStat, resolve, waitingFor, winnerOf, canEvolve, evolve,
  EVOLVE_COST, WIN_TOKENS, computerCard, computerStat, computerEvolve, seeded,
} from "./rules.js";

const YOU = 0, CPU = 1;
const params = new URLSearchParams(location.search);
// ?fast=1 (the tests): no pauses. ?seed=N: the same computer every time.
const FAST = params.has("fast");
const rng = params.has("seed") ? seeded(Number(params.get("seed"))) : Math.random;
const wait = (ms) => new Promise((r) => setTimeout(r, FAST ? 0 : ms));

const $ = (id) => document.getElementById(id);
let game = null;
let phase = "start";   // start, pack, pick, stat, reveal, end
let zoomed = null;     // the card shown big

$("version").textContent = `v${VERSION}`;

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
}

// A card: Sam's drawing with its name underneath (or its back).
function cardEl(card, { tag = "div", back = false, name = true } = {}) {
  const el = document.createElement(tag);
  el.className = back ? "card back" : "card";
  if (back) return el;
  const img = document.createElement("img");
  img.src = picture(card);
  img.alt = cardName(card);
  el.append(img);
  if (name) {
    const n = document.createElement("span");
    n.className = "name";
    n.textContent = cardName(card);
    el.append(n);
  }
  el.dataset.id = card.id;
  return el;
}

const byFamily = (a, b) => a.family - b.family || a.stage - b.stage || a.id - b.id;

// ─── Start and the pack ─────────────────────────────────────────────────

$("play-computer").addEventListener("click", startGame);
$("again").addEventListener("click", startGame);

function startGame() {
  game = newGame(["You", "Computer"]);
  phase = "pack";
  $("pack").hidden = false;
  $("pack-hint").hidden = false;
  $("pack-title").textContent = "Open your pack!";
  $("pack-cards").hidden = true;
  $("to-battle").hidden = true;
  show("screen-pack");
}

$("pack").addEventListener("click", () => {
  $("pack").hidden = true;
  $("pack-hint").hidden = true;
  $("pack-title").textContent = "Your Sammy-O's!";
  const box = $("pack-cards");
  box.replaceChildren(...game.players[YOU].hand.map((c, i) => {
    const el = cardEl(c);
    el.style.animationDelay = `${FAST ? 0 : i * 0.15}s`;
    return el;
  }));
  box.hidden = false;
  $("to-battle").hidden = false;
});

$("to-battle").addEventListener("click", () => {
  show("screen-battle");
  nextGo();
});

// ─── The battle ─────────────────────────────────────────────────────────

function drawBar() {
  $("me-cards").textContent = game.players[YOU].hand.length;
  $("them-cards").textContent = game.players[CPU].hand.length;
  $("me-meat").textContent = game.players[YOU].tokens;
  $("them-meat").textContent = game.players[CPU].tokens;
  const n = game.middle.length;
  $("pile").hidden = n === 0;
  $("pile-count").textContent = `${n} cards in the middle`;
}

function drawHand() {
  const me = game.players[YOU];
  const hand = $("hand");
  hand.classList.toggle("locked", phase !== "pick");
  hand.replaceChildren(...[...me.hand].sort(byFamily).map((c) => {
    const el = cardEl(c, { tag: "button" });
    el.classList.toggle("can-evolve", canEvolve(me, c));
    el.setAttribute("aria-label", cardName(c));
    el.addEventListener("click", () => openZoom(c));
    return el;
  }));
}

function setSlot(who, card, { back = false } = {}) {
  const slot = $(who === YOU ? "me-slot" : "them-slot");
  slot.classList.remove("winner");
  slot.querySelector(".value").hidden = true;
  const box = slot.querySelector(".slot-card");
  box.replaceChildren(...(card ? [cardEl(card, { back, name: false })] : []));
}

const say = (text) => { $("message").textContent = text; };

// A new go: a fresh round, or the tied players again after a draw.
function nextGo() {
  if (game.over) return endGame();
  const draw = game.middle.length > 0;
  if (!draw) {
    const evolved = computerEvolve(game, CPU);
    setSlot(YOU, null);
    setSlot(CPU, null);
    const first = game.picker === YOU ? "Your turn to pick the number." : "The computer picks the number this time.";
    say(evolved.length ? `The computer evolved into ${evolved.map(cardName).join(" and ")}! ${first}` : `${first} Pick a card to play.`);
  } else {
    setSlot(YOU, null);
    setSlot(CPU, null);
    say(`Draw! Pick another card. Same number: ${STATS[game.stat]}.`);
  }
  phase = "pick";
  $("stats").hidden = true;
  $("next").hidden = true;
  drawBar();
  drawHand();
}

// ─── A card, big ────────────────────────────────────────────────────────

function openZoom(card) {
  zoomed = card;
  const me = game.players[YOU];
  $("zoom-picture").src = picture(card);
  $("zoom-picture").alt = cardName(card);
  $("zoom-name").textContent = `${cardName(card)} (stage ${card.stage})`;
  $("zoom-stats").replaceChildren(...STATS.map((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="dot" style="background:${STAT_COLOURS[i]}"></span>${s}<b>${info(card).stats[i]}</b>`;
    return li;
  }));
  $("zoom-play").hidden = phase !== "pick";
  const evolveBtn = $("zoom-evolve");
  evolveBtn.hidden = card.stage >= 3 || phase !== "pick";
  if (card.stage < 3) {
    evolveBtn.disabled = !canEvolve(me, card);
    evolveBtn.innerHTML = `Evolve: ${EVOLVE_COST[card.stage]}&nbsp;<span class="meat"></span>`;
  }
  $("zoom").hidden = false;
}

$("zoom-back").addEventListener("click", () => { $("zoom").hidden = true; });

$("zoom-evolve").addEventListener("click", () => {
  evolve(game, YOU, zoomed.id);
  drawBar();
  drawHand();
  openZoom(zoomed);   // now showing the next stage
  $("zoom-picture").classList.remove("flip");
  void $("zoom-picture").offsetWidth;
  $("zoom-picture").classList.add("flip");
});

$("zoom-play").addEventListener("click", () => {
  $("zoom").hidden = true;
  playYours(zoomed);
});

async function playYours(card) {
  if (phase !== "pick") return;
  playCard(game, YOU, card.id);
  for (const p of waitingFor(game)) playCard(game, p, computerCard(game, p, rng));
  setSlot(YOU, card);
  setSlot(CPU, game.played[CPU], { back: true });
  phase = "stat";
  drawHand();
  if (game.stat !== null) return reveal();
  if (game.picker === YOU) {
    say("Pick a number to battle with!");
    showStats(card);
    return;
  }
  say("The computer is picking a number...");
  await wait(900);
  chooseStat(game, CPU, computerStat(game.played[CPU]));
  say(`The computer picks ${STATS[game.stat]}!`);
  await wait(900);
  reveal();
}

function showStats(card) {
  const box = $("stats");
  box.replaceChildren(...STATS.map((s, i) => {
    const b = document.createElement("button");
    b.className = "stat";
    b.dataset.stat = i;
    b.innerHTML = `<span class="dot" style="background:${STAT_COLOURS[i]}"></span>${s} <b>${info(card).stats[i]}</b>`;
    b.addEventListener("click", () => {
      if (phase !== "stat" || game.stat !== null) return;
      chooseStat(game, YOU, i);
      box.hidden = true;
      reveal();
    });
    return b;
  }));
  box.hidden = false;
}

function reveal() {
  phase = "reveal";
  const r = resolve(game);
  const cpuCard = r.shown.find((s) => s.p === CPU);
  setSlot(CPU, cpuCard.card);
  $("them-slot").querySelector(".card").classList.add("flip");
  for (const s of r.shown) {
    const slot = $(s.p === YOU ? "me-slot" : "them-slot");
    const v = slot.querySelector(".value");
    v.textContent = `${STATS[r.stat]} ${s.value}`;
    v.hidden = false;
    slot.classList.toggle("winner", r.winner === s.p);
  }
  if (r.winner === YOU) {
    say(`You win! You get ${r.won.length === 2 ? cardName(cpuCard.card) : `all ${r.won.length} cards`} and ${WIN_TOKENS} Meat tokens.`);
  } else if (r.winner === CPU) {
    const mine = r.shown.find((s) => s.p === YOU).card;
    say(`The computer wins ${r.won.length === 2 ? `your ${cardName(mine)}` : `all ${r.won.length} cards`}.`);
  } else if (r.giveBack) {
    say("Draw! But someone has no cards left, so everyone takes their cards back.");
  } else {
    say(`Draw! ${STATS[r.stat]} ${r.shown[0].value} each. The cards stay in the middle.`);
  }
  drawBar();
  if (r.draw && !r.giveBack) $("pile").hidden = false;
  drawHand();
  $("next").hidden = false;
}

$("next").addEventListener("click", () => {
  if (phase !== "reveal") return;
  nextGo();
});

// ─── Leaving and the end ────────────────────────────────────────────────

$("leave").addEventListener("click", () => { $("leave-check").hidden = false; });
$("leave-no").addEventListener("click", () => { $("leave-check").hidden = true; });

function endGame() {
  phase = "end";
  const w = winnerOf(game);
  $("end-title").textContent = w === YOU ? "You win! You have all the cards!" : "The computer wins this time!";
  $("end-cards").replaceChildren(...[...game.players[w].hand].sort(byFamily).map((c) => cardEl(c)));
  show("screen-end");
}

// For the tests: look inside.
window.sammy = { get game() { return game; }, get phase() { return phase; } };
