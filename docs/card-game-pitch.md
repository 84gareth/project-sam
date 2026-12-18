# Sam's new game: the card battle game (name to come)

Sam's second game on his home page (the "Coming soon" tile). Chosen
2026-12-18 from a list of 10 kinds of game, after the YouTuber idea
(docs/youtuber-pitch.md) and the superhero idea (docs/superhero-pitch.md)
were put aside. Nothing is built yet: interview, then a spec, then code
(docs/process.md).

## What we know

- A card battle game: collect cards with powers and battle with them.
- Sam has already drawn some cards. They will be photographed and added,
  like his Traitors characters (see docs/characters.md for how).

## Interview answers

**2026-12-18, the cards and who you battle:**

> The creatures are called "Sammy-O's". Each card contains its name,
> picture, and 4 stats with a number: Strength, Smarts, Life, Bite.
> You can battle against both other players and the computer.

- Creatures: **Sammy-O's**.
- Each card: name, picture, and four numbers: **Strength, Smarts, Life,
  Bite**.
- Battle the computer, or other players.

**2026-12-18, the cards Sam drew, and how battles work:**

- 18 cards, photographed together: six rows of three. Each row is one
  Sammy-O **evolving** left to right (stage 1, 2, 3; stages 2 and 3 have
  the number written on the card). The bottom row lies the other way
  round: its right card is stage 1, its left card stage 3.
- Each stat has a coloured dot on the card (blue, yellow, red, orange).

> Battles: you have your cards and you choose one to play each round.
> Then you choose a category and whoever has the higher number wins. You
> take turns picking the category. If you win you get the other person's
> card. Multiplayer: each person has their own device.

- Each round both players pick one of their cards to play.
- One player picks the stat (Strength, Smarts, Life or Bite); higher
  number wins. Players take turns picking the stat.
- The winner takes the loser's card.
- Multiplayer: everyone on their own iPad or phone, like The Traitors.

**Draws** (2026-12-18):

> If it's a draw the cards stay in the middle and you pick another card
> using the same number category, this keeps happening until someone has
> the higher number and gets them all.

- Same number: both cards stay in the middle. Both players play another
  card, compared on the SAME stat. Repeat until someone is higher; they
  win every card in the middle.
- Run out of cards during a draw: everyone takes their own cards back.
- Both modes wanted: against the computer AND multiplayer.

**2026-12-18, winning and evolving:**

> Win when one person has all the cards.
> If you win a battle you get "Meat tokens". You need 10 of them to evolve
> from 1st stage to 2nd stage and 20 tokens from 2nd stage to 3rd stage.
> You get 3 meat tokens for a win.

- The game ends when one player has every card.
- Each battle won earns **3 Meat tokens**.
- Evolving costs **10 tokens** (stage 1 to 2) and **20 tokens** (stage 2
  to 3).

> You keep the tokens and spend them how you want.
> At the start of a game you open a pack of cards and inside are 6 level
> 1s, you have to earn the meat tokens to evolve them.

- Tokens belong to the player, to spend on any of their cards.
- Each player starts by opening a pack: **6 stage-1 cards**. Stage 2 and
  3 come only by evolving.
- Every player's pack has the **same 6** stage-1 cards (one of each
  family). "We might make more cards later."

## The card pictures

`sammy-os/assets/cards/familyN-stageS.png` (N = photo row 1-6 from the
top, S = 1-3), cut from `photo.jpg` beside them by
`tools/image-fix/cards.gd` (table made see-through, each card turned
straight). Re-cut with:

    ~/Downloads/Godot.app/Contents/MacOS/Godot --headless --path tools/image-fix \
        --script res://cards.gd -- "$PWD/sammy-os/assets/cards/photo.jpg" <out folder> 6

then rename card-R-C.png to familyR-stageC.png (row 6 backwards). The
card names are hard to read in the photo: ask Sam for each name.

## The 18 Sammy-O's (names from Sam, 2026-12-18)

Numbers read from the photo by Claude, checked by Sam ("yep numbers are
right", 2026-12-18). Order: Strength, Smarts, Life, Bite (the blue,
yellow, red and orange dots on the cards, top to bottom).

| Family | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|
| 1 | Sak 25/10/25/100 | Silir 50/20/50/150 | Miersllis 100/90/100/90 |
| 2 | Rook 50/10/100/0 | Woll 55/10/150/10 | Call 100/90/190/20 |
| 3 | Fateet 50/10/25/50 | Feeri 100/20/50/55 | Fienn 190/50/100/100 |
| 4 | Virri 50/10/25/100 | Rade 100/20/50/150 | Roor 150/50/100/190 |
| 5 | Pasr 25/10/25/50 | Oncaptipac 30/20/50/100 | Megps 50/50/100/90 |
| 6 | Srookd 50/0/25/0 | Ronw 100/10/30/10 | Bllato 150/20/50/20 |

File names: familyN-stageS.png in sammy-os/assets/cards.

## The pack (2026-12-18)

Sam drew the pack you open at the start: blue, with zigzag ends and "Sam"
in gold. `sammy-os/assets/pack.png`, cut from `pack-photo.jpg` by
`tools/image-fix/pack.gd`.
