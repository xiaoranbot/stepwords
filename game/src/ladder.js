// STEPWORDS ladder rules: what makes a step legal, and the hint finder.
// One step = change exactly one letter of the current word into a real
// dictionary word you have not used yet in this level.
import { isWord, WORDS_4, WORDS_5 } from './dictionary.js';

export function wordSet(length) {
  return length === 4 ? WORDS_4 : WORDS_5;
}

// How many letters differ between two same-length words.
export function diffCount(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
}

// The letter that changed (index + new letter), or null if not exactly one.
export function changedLetter(from, to) {
  let idx = -1;
  for (let i = 0; i < from.length; i++) {
    if (from[i] !== to[i]) {
      if (idx >= 0) return null;
      idx = i;
    }
  }
  if (idx < 0) return null;
  return { index: idx, letter: to[idx] };
}

// Validate a proposed step. Returns { ok: true, change } or { ok: false, why }.
export function validateStep(current, next, usedWords) {
  if (next.length !== current.length) {
    return { ok: false, why: `That word is ${next.length} letters — this ladder needs ${current.length}.` };
  }
  if (next === current) {
    return { ok: false, why: 'That is the word you already have. Change one letter!' };
  }
  if (diffCount(current, next) !== 1) {
    return { ok: false, why: 'Change exactly ONE letter per step.' };
  }
  if (!isWord(next)) {
    const sug = suggestClosest(next, next.length);
    return { ok: false, why: `"${next}" is not in the word list. Try another word.${sug ? ` Did you mean "${sug}"?` : ''}` };
  }
  if (usedWords.has(next)) {
    return { ok: false, why: `"${next}" is already on your ladder. No repeats!` };
  }
  return { ok: true, change: changedLetter(current, next) };
}

// Suggest a close dictionary word (one letter away from the attempt) so a
// rejection reads like help, not a wall: "did you mean ...?"
export function suggestClosest(word, length) {
  const set = wordSet(length);
  for (let i = 0; i < word.length; i++) {
    for (let c = 65; c <= 90; c++) {
      const ch = String.fromCharCode(c);
      if (ch === word[i]) continue;
      const cand = word.slice(0, i) + ch + word.slice(i + 1);
      if (set.has(cand)) return cand;
    }
  }
  return null;
}

// BFS hint: the next word on a shortest path from `current` to `target`,
// avoiding words already on the ladder. Returns the word, or null.
export function hintNextWord(current, target, length, usedWords) {
  const set = wordSet(length);
  if (!set.has(current) || !set.has(target)) return null;
  const prev = new Map([[current, null]]);
  const queue = [current];
  while (queue.length > 0) {
    const word = queue.shift();
    if (word === target) break;
    for (let i = 0; i < word.length; i++) {
      for (let c = 65; c <= 90; c++) {
        const ch = String.fromCharCode(c);
        if (ch === word[i]) continue;
        const next = word.slice(0, i) + ch + word.slice(i + 1);
        if (set.has(next) && !prev.has(next) && !usedWords.has(next)) {
          prev.set(next, word);
          queue.push(next);
        }
      }
    }
  }
  if (!prev.has(target)) return null;
  let step = target;
  while (prev.get(step) !== current) step = prev.get(step);
  return step;
}
