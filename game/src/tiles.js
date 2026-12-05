// STEPWORDS tile bag + rack: Scrabble-style tiles the player spends
// to change letters. Every ladder step costs the new letter's tile.
import { BAG_COUNTS, LETTER_VALUES } from './dictionary.js';

export function makeBag(random) {
  const tiles = [];
  for (const [letter, count] of Object.entries(BAG_COUNTS)) {
    for (let i = 0; i < count; i++) tiles.push(letter);
  }
  // Fisher-Yates shuffle with the game's own random source.
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

// Re-shuffle the bag in place (needed after tiles go back in on a redraw,
// or the same tiles would just be drawn straight back out again).
export function shuffleBag(bag, random) {
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
}

// Draw n tiles from the bag (mutates the bag). Returns what was drawn.
export function drawTiles(bag, n) {
  const drawn = [];
  while (n > 0 && bag.length > 0) {
    drawn.push(bag.pop());
    n--;
  }
  return drawn;
}

export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}

// Count how many of each letter a rack holds.
export function rackCounts(rack) {
  const counts = {};
  for (const t of rack) counts[t] = (counts[t] ?? 0) + 1;
  return counts;
}

// Can this rack pay for `letter`? (One tile of that letter.)
export function rackHas(rack, letter) {
  return rack.includes(letter);
}

// Spend one tile of `letter` from the rack (mutates it). Returns true/false.
export function spendTile(rack, letter) {
  const i = rack.indexOf(letter);
  if (i < 0) return false;
  rack.splice(i, 1);
  return true;
}

// Wild payment: spend any two tiles (the two cheapest, so rare tiles are
// kept) to stand in for a letter the rack does not hold. Returns the
// spent tiles, or null when the rack is too small to pay.
export function spendWild(rack) {
  if (rack.length < 2) return null;
  const byValue = rack
    .map((letter, i) => ({ letter, i, value: letterValue(letter) }))
    .sort((a, b) => a.value - b.value || a.i - b.i);
  const spent = [byValue[0], byValue[1]].sort((a, b) => b.i - a.i);
  const letters = [];
  for (const t of spent) letters.push(rack.splice(t.i, 1)[0]);
  return letters;
}
