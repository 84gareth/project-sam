// Sam's 18 Sammy-O's: six families, each evolving through three stages.
// Names from Sam; numbers read off his cards and checked by him
// (2026-12-18, docs/card-game-pitch.md). Pictures:
// assets/cards/family<N>-stage<S>.png.

// The four numbers on every card, in the order of the dots on the cards
// (blue, yellow, red, orange).
export const STATS = ["Strength", "Smarts", "Life", "Bite"];
export const STAT_COLOURS = ["#3a7bd5", "#f2c94c", "#e0453a", "#f08a3c"];

export const FAMILIES = [
  [{ name: "Sak", stats: [25, 10, 25, 100] }, { name: "Silir", stats: [50, 20, 50, 150] }, { name: "Miersllis", stats: [100, 90, 100, 90] }],
  [{ name: "Rook", stats: [50, 10, 100, 0] }, { name: "Woll", stats: [55, 10, 150, 10] }, { name: "Call", stats: [100, 90, 190, 20] }],
  [{ name: "Fateet", stats: [50, 10, 25, 50] }, { name: "Feeri", stats: [100, 20, 50, 55] }, { name: "Fienn", stats: [190, 50, 100, 100] }],
  [{ name: "Virri", stats: [50, 10, 25, 100] }, { name: "Rade", stats: [100, 20, 50, 150] }, { name: "Roor", stats: [150, 50, 100, 190] }],
  [{ name: "Pasr", stats: [25, 10, 25, 50] }, { name: "Oncaptipac", stats: [30, 20, 50, 100] }, { name: "Megps", stats: [50, 50, 100, 90] }],
  [{ name: "Srookd", stats: [50, 0, 25, 0] }, { name: "Ronw", stats: [100, 10, 30, 10] }, { name: "Bllato", stats: [150, 20, 50, 20] }],
];

// What a card is: its family (0-5) and stage (1-3).
export const info = (card) => FAMILIES[card.family][card.stage - 1];
export const cardName = (card) => info(card).name;
export const statOf = (card, stat) => info(card).stats[stat];
export const picture = (card) => `assets/cards/family${card.family + 1}-stage${card.stage}.png`;
