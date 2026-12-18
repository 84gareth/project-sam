// Sammy-O's, the real page in an iPad-sized frame (?fast=1: no pauses).
import { test, assert, openPage, until } from "../framework.js";
import { VERSION } from "../../js/version.js";

const START = "../index.html?fast=1&seed=7";

async function toBattle(path = START, w = 1024, h = 768) {
  const page = await openPage(path, w, h);
  const doc = page.document;
  await until(() => doc.getElementById("version").textContent === `v${VERSION}`, "the game started", 15000);
  doc.getElementById("play-computer").click();
  doc.getElementById("pack").click();
  assert.eq(doc.querySelectorAll("#pack-cards .card").length, 6, "6 cards in the pack");
  doc.getElementById("to-battle").click();
  assert.ok(!doc.getElementById("screen-battle").hidden);
  return page;
}

// Plays one go through the screens: tap a card, play it, pick a number if
// it's our turn, wait for the cards to be shown.
async function playGo(page) {
  const doc = page.document;
  doc.querySelector("#hand .card").click();
  assert.ok(!doc.getElementById("zoom").hidden, "the card opens big");
  doc.getElementById("zoom-play").click();
  if (!doc.getElementById("stats").hidden) doc.querySelector("#stats .stat:last-child").click();
  await until(() => !doc.getElementById("next").hidden, "the cards are shown");
}

test("index.html is stamped with the current version", async () => {
  const html = await (await fetch("../index.html", { cache: "no-store" })).text();
  const map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]).imports;
  for (const f of ["main", "version", "cards", "rules", "fit"]) assert.eq(map[`./js/${f}.js`], `./js/${f}.js?v=${VERSION}`, f);
  assert.ok(html.includes(`css/style.css?v=${VERSION}`), "the stylesheet too");
  assert.ok(html.includes(`js/main.js?v=${VERSION}"`), "and the first script");
});

test("start, open the pack, play a go: the winner gets the cards and 3 Meat tokens", async () => {
  const page = await toBattle();
  const doc = page.document;
  assert.eq(doc.querySelectorAll("#hand .card").length, 6);
  assert.eq(doc.getElementById("me-meat").textContent, "0");
  await playGo(page);
  const game = page.sammy.game;
  const values = [...doc.querySelectorAll(".slot .value")].filter((v) => !v.hidden);
  assert.eq(values.length, 2, "both numbers shown");
  const mine = game.players[0], theirs = game.players[1];
  const total = mine.hand.length + theirs.hand.length + game.middle.length;
  assert.eq(total, 12, "no cards lost");
  if (mine.hand.length === 7) assert.eq(doc.getElementById("me-meat").textContent, "3");
  if (theirs.hand.length === 7) assert.eq(doc.getElementById("them-meat").textContent, "3");
  assert.eq(doc.getElementById("me-cards").textContent, String(mine.hand.length));
  doc.getElementById("next").click();
  assert.eq(page.sammy.phase, "pick");
});

test("Meat tokens evolve a card into the next one", async () => {
  const page = await toBattle();
  const doc = page.document;
  await playGo(page);
  page.sammy.game.players[0].tokens = 10;
  doc.getElementById("next").click();
  const sak = [...doc.querySelectorAll("#hand .card")].find((c) => c.textContent === "Sak")
    || doc.querySelector("#hand .card");
  assert.ok(sak.classList.contains("can-evolve"), "marked: it can evolve");
  const before = sak.textContent;
  sak.click();
  const evolveBtn = doc.getElementById("zoom-evolve");
  assert.notOk(evolveBtn.disabled);
  evolveBtn.click();
  assert.ne(doc.getElementById("zoom-name").textContent, `${before} (stage 1)`);
  assert.ok(doc.getElementById("zoom-name").textContent.includes("stage 2"));
  assert.eq(doc.getElementById("me-meat").textContent, "0");
  assert.ok(evolveBtn.disabled, "stage 2 to 3 needs 20");
});

test("a whole game to the end, then play again", async () => {
  const page = await toBattle();
  const doc = page.document;
  let goes = 0;
  // Gives up after 400 goes, so a broken rule can't loop forever.
  while (doc.getElementById("screen-end").hidden && goes < 400) {
    await playGo(page);
    doc.getElementById("next").click();
    goes++;
  }
  assert.ok(!doc.getElementById("screen-end").hidden, `ended after ${goes} goes`);
  assert.eq(doc.querySelectorAll("#end-cards .card").length, 12, "the winner shows all 12 cards");
  doc.getElementById("again").click();
  assert.ok(!doc.getElementById("screen-pack").hidden, "a new pack");
});

test("the house button goes home, and leaving in a game asks first", async () => {
  const page = await toBattle();
  const doc = page.document;
  assert.eq(doc.getElementById("home").getAttribute("href"), "../");
  doc.getElementById("leave").click();
  assert.ok(!doc.getElementById("leave-check").hidden);
  assert.eq(doc.getElementById("leave-yes").getAttribute("href"), "../");
  doc.getElementById("leave-no").click();
  assert.ok(doc.getElementById("leave-check").hidden);
});

test("fits a phone held sideways: cards, numbers and buttons on screen", async () => {
  const page = await toBattle(START, 750, 340);
  const doc = page.document;
  doc.querySelector("#hand .card").click();
  doc.getElementById("zoom-play").click();
  const app = doc.getElementById("app");
  const W = app.clientWidth, H = app.clientHeight;
  const inside = (el, what) => {
    let x = 0, y = 0;
    for (let e = el; e && e !== app; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    assert.ok(x >= 0 && y >= 0 && x + el.offsetWidth <= W + 1 && y + el.offsetHeight <= H + 1, `${what} on screen`);
  };
  for (const c of doc.querySelectorAll("#hand .card")) inside(c, "a hand card");
  inside(doc.querySelector("#me-slot .slot-card"), "your card");
  if (!doc.getElementById("stats").hidden) for (const s of doc.querySelectorAll(".stat")) inside(s, "a number button");
  inside(doc.getElementById("leave"), "the house button");
});

test("the pack is Sam's drawing", async () => {
  const page = await openPage(START, 1024, 768);
  const doc = page.document;
  await until(() => doc.getElementById("version").textContent === `v${VERSION}`, "the game started", 15000);
  doc.getElementById("play-computer").click();
  const img = doc.querySelector("#pack img");
  await img.decode();
  assert.ok(img.src.endsWith("assets/pack.png"));
  assert.gt(img.naturalHeight, 300);
  const r = img.getBoundingClientRect();
  assert.gt(r.height, 300, "big on the iPad");
});
