// STEPWORDS main: game state, rules glue, keyboard + mouse input, timer.
// The twist: a word ladder where every step costs a letter tile from your
// rack. Change one letter, spend its tile, draw a fresh one, climb on.
import { LEVELS } from './levels.js';
import { isWord } from './dictionary.js';
import { makeBag, drawTiles, spendTile, spendWild, letterValue, shuffleBag } from './tiles.js';
import { validateStep, hintNextWord } from './ladder.js';
import { sfx, setMuted, isMuted } from './sound.js';
import * as ui from './ui.js';

const RACK_REFILL = 7;
const HINT_COST = 15;
const REDRAW_COST = 15;

// ---- persistent progress (best effort; the game works without it) ----
const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(`stepwords:${key}`);
      return v === null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(`stepwords:${key}`, JSON.stringify(value)); } catch { /* offline-safe */ }
  },
};

let unlocked = store.get('unlocked', 0);
let bestTotal = store.get('bestTotal', 0);
let totalScore = 0;
let state = null;
let timerId = null;

function random() {
  return Math.random();
}

function newLevelState(levelIndex) {
  const level = LEVELS[levelIndex];
  const bag = makeBag(random);
  const rack = drawTiles(bag, RACK_REFILL);
  return {
    levelIndex,
    level,
    words: [level.start],
    current: level.start,
    selectedPos: 0,
    rack,
    bag,
    levelScore: 0,
    stepsUsed: 0,
    hintsLeft: level.hints,
    timeLeft: level.seconds,
    history: [],
  };
}

function startLevel(levelIndex) {
  stopTimer();
  state = newLevelState(levelIndex);
  state.totalScore = totalScore;
  ui.showScreen('play');
  ui.renderPlay(state);
  ui.setTimer(state.timeLeft);
  ui.setFeedback(`Change one letter at a time to reach ${state.level.target}. Pick a letter, then a tile!`, 'info');
  timerId = setInterval(tick, 1000);
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function tick() {
  if (!state) return;
  state.timeLeft -= 1;
  ui.setTimer(state.timeLeft);
  if (state.timeLeft <= 0) {
    stopTimer();
    sfx.bad();
    const gained = state.levelScore;
    totalScore += gained;
    ui.renderEnd({
      title: `Time's up on ${state.level.name}!`,
      stars: 0,
      lines: [
        `You reached ${state.words[state.words.length - 1]} — the target was ${state.level.target}.`,
        `Level score banked: ${gained}. Total: ${totalScore}.`,
        'Tip: hints show the next rung for 15 points. Redrawing the rack is 15 too.',
      ],
      showNext: false,
      showReplay: true,
    });
    ui.showScreen('end');
  }
}

// ---- editing the word being built ----

function placeLetter(letter) {
  if (!state) return;
  const top = state.words[state.words.length - 1];
  const pos = state.selectedPos;
  if (letter === top[pos]) {
    ui.setFeedback('That letter is already there — pick a different one.', 'info');
    return;
  }
  state.current = state.current.slice(0, pos) + letter + state.current.slice(pos + 1);
  state.selectedPos = Math.min(pos + 1, state.current.length - 1);
  sfx.place();
  // Tell the player what this step will cost before they commit it.
  const change = state.current === top ? null : changedLetterOf(top, state.current);
  if (change) {
    if (state.rack.includes(change.letter)) {
      ui.setFeedback(`${state.current} — costs your ${change.letter} tile. Enter to climb!`, 'info');
    } else if (state.rack.length >= 2) {
      ui.setFeedback(`${state.current} — no ${change.letter} tile, so this is a wild climb: any 2 tiles. Enter to climb!`, 'info');
    } else {
      ui.setFeedback(`${state.current} — no ${change.letter} tile and too few tiles for a wild climb. Redraw your rack!`, 'bad');
    }
  }
  ui.renderPlay(state);
}

function changedLetterOf(from, to) {
  for (let i = 0; i < from.length; i++) {
    if (from[i] !== to[i]) return { index: i, letter: to[i] };
  }
  return null;
}

function submitStep() {
  if (!state) return;
  const top = state.words[state.words.length - 1];
  const next = state.current;
  const check = validateStep(top, next, new Set(state.words));
  if (!check.ok) {
    ui.setFeedback(check.why, 'bad');
    sfx.bad();
    return;
  }
  // Pay for the new letter: its own tile, or any 2 tiles as a wild.
  let paidWild = false;
  if (!spendTile(state.rack, check.change.letter)) {
    if (!spendWild(state.rack)) {
      ui.setFeedback(`No ${check.change.letter} tile, and fewer than 2 tiles for a wild climb — redraw your rack!`, 'bad');
      sfx.bad();
      return;
    }
    paidWild = true;
  }
  // Snapshot for undo, then commit the step.
  state.history.push({
    words: [...state.words],
    rack: [...state.rack],
    bag: [...state.bag],
    levelScore: state.levelScore,
    stepsUsed: state.stepsUsed,
  });
  state.words.push(next);
  state.current = next;
  state.selectedPos = 0;
  state.stepsUsed += 1;
  const gained = 10 + 2 * letterValue(check.change.letter);
  state.levelScore += gained;
  drawTiles(state.bag, RACK_REFILL - state.rack.length).forEach((t) => state.rack.push(t));
  if (next === state.level.target) {
    levelComplete();
    return;
  }
  sfx.good();
  ui.setFeedback(`Nice! ${next} is a real word. +${gained} points${paidWild ? ' (wild climb — 2 tiles spent)' : ''} — keep climbing to ${state.level.target}.`, 'good');
  ui.renderPlay(state);
}

function levelComplete() {
  stopTimer();
  const lv = state.level;
  const underPar = Math.max(0, lv.par - state.stepsUsed);
  const timeBonus = state.timeLeft;
  const bonus = 50 + 25 * underPar + timeBonus;
  state.levelScore += bonus;
  totalScore += state.levelScore;
  const stars = state.stepsUsed <= lv.par && state.hintsLeft === lv.hints
    ? 3
    : state.stepsUsed <= lv.par + 2 ? 2 : 1;
  if (state.levelIndex === unlocked && state.levelIndex + 1 < LEVELS.length) {
    unlocked = state.levelIndex + 1;
    store.set('unlocked', unlocked);
  }
  if (totalScore > bestTotal) {
    bestTotal = totalScore;
    store.set('bestTotal', bestTotal);
  }
  const isLast = state.levelIndex === LEVELS.length - 1;
  sfx.win();
  ui.renderEnd({
    title: isLast
      ? 'You climbed every ladder — STEPWORDS complete!'
      : `${lv.name} complete! ${lv.start} → ${lv.target}`,
    stars,
    lines: [
      `Finished in ${state.stepsUsed} steps (par ${lv.par}).`,
      `Step points: ${state.levelScore - bonus} · Completion bonus: ${bonus} (par ${underPar} under, ${timeBonus}s left).`,
      `Level score: ${state.levelScore}. Total score: ${totalScore}.`,
      isLast ? `Final total: ${totalScore} — best ever: ${bestTotal}.` : `Best total ever: ${bestTotal}.`,
    ],
    nextLabel: isLast ? 'Play again' : 'Next level',
    showNext: true,
    showReplay: true,
  });
  ui.showScreen('end');
}

function useHint() {
  if (!state || state.hintsLeft <= 0) return;
  const top = state.words[state.words.length - 1];
  const hint = hintNextWord(top, state.level.target, state.level.length, new Set(state.words));
  if (!hint) {
    ui.setFeedback('No path from here in the word list — undo a step and try another rung.', 'bad');
    sfx.bad();
    return;
  }
  state.hintsLeft -= 1;
  state.levelScore = Math.max(0, state.levelScore - HINT_COST);
  state.current = hint;
  sfx.hint();
  ui.setFeedback(`Hint (−${HINT_COST} pts): try ${hint} next.`, 'info');
  ui.renderPlay(state);
}

function redrawRack() {
  if (!state || state.bag.length === 0) return;
  state.levelScore = Math.max(0, state.levelScore - REDRAW_COST);
  // Old tiles go back in the bag; shuffle, then draw a fresh rack.
  state.bag.push(...state.rack);
  shuffleBag(state.bag, random);
  state.rack = drawTiles(state.bag, RACK_REFILL);
  sfx.click();
  ui.setFeedback(`Fresh rack (−${REDRAW_COST} pts). Your old tiles went back in the bag.`, 'info');
  ui.renderPlay(state);
}

function undoStep() {
  if (!state || state.history.length === 0) return;
  const snap = state.history.pop();
  state.words = snap.words;
  state.rack = snap.rack;
  state.bag = snap.bag;
  state.levelScore = snap.levelScore;
  state.stepsUsed = snap.stepsUsed;
  state.current = state.words[state.words.length - 1];
  state.selectedPos = 0;
  sfx.click();
  ui.setFeedback('Undid the last step — tile refunded.', 'info');
  ui.renderPlay(state);
}

function quitToMenu() {
  stopTimer();
  state = null;
  totalScore = 0;
  ui.renderStart(LEVELS, unlocked, bestTotal);
  ui.showScreen('start');
}

// ---- wiring ----

function bind() {
  document.getElementById('level-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-level]');
    if (!btn || btn.disabled) return;
    sfx.click();
    startLevel(Number(btn.dataset.level));
  });

  document.getElementById('editor').addEventListener('click', (e) => {
    const slot = e.target.closest('[data-pos]');
    if (!slot || !state) return;
    state.selectedPos = Number(slot.dataset.pos);
    sfx.click();
    ui.renderPlay(state);
  });

  document.getElementById('rack').addEventListener('click', (e) => {
    const tile = e.target.closest('[data-tile]');
    if (!tile || !state) return;
    placeLetter(state.rack[Number(tile.dataset.tile)]);
  });

  document.getElementById('btn-submit').addEventListener('click', () => submitStep());
  document.getElementById('btn-hint').addEventListener('click', () => useHint());
  document.getElementById('btn-redraw').addEventListener('click', () => redrawRack());
  document.getElementById('btn-undo').addEventListener('click', () => undoStep());
  document.getElementById('btn-quit').addEventListener('click', () => quitToMenu());
  document.getElementById('btn-next').addEventListener('click', () => {
    sfx.click();
    if (!state) return;
    const next = state.levelIndex + 1;
    if (next < LEVELS.length) startLevel(next);
    else { totalScore = 0; quitToMenu(); }
  });
  document.getElementById('btn-replay').addEventListener('click', () => {
    sfx.click();
    if (!state) return;
    totalScore -= state.levelScore;
    if (totalScore < 0) totalScore = 0;
    startLevel(state.levelIndex);
  });
  document.getElementById('btn-menu').addEventListener('click', () => { sfx.click(); quitToMenu(); });
  document.getElementById('btn-mute').addEventListener('click', () => {
    setMuted(!isMuted());
    ui.setMutedLabel(isMuted());
  });

  document.addEventListener('keydown', (e) => {
    if (!state || document.getElementById('screen-play').classList.contains('hidden')) return;
    const key = e.key.toUpperCase();
    if (key === 'ENTER') {
      // Enter on a focused button would ALSO fire that button's click:
      // swallow the button's own activation and submit exactly once.
      if (e.target && e.target.tagName === 'BUTTON') e.preventDefault();
      submitStep();
    } else if (/^[A-Z]$/.test(key)) {
      placeLetter(key);
    } else if (key === 'BACKSPACE') {
      const top = state.words[state.words.length - 1];
      state.current = state.current.slice(0, state.selectedPos) + top[state.selectedPos] +
        state.current.slice(state.selectedPos + 1);
      state.selectedPos = Math.max(0, state.selectedPos - 1);
      ui.renderPlay(state);
    } else if (key === 'ARROWLEFT') {
      state.selectedPos = Math.max(0, state.selectedPos - 1);
      ui.renderPlay(state);
    } else if (key === 'ARROWRIGHT') {
      state.selectedPos = Math.min(state.current.length - 1, state.selectedPos + 1);
      ui.renderPlay(state);
    }
  });
}

ui.setMutedLabel(isMuted());
ui.renderStart(LEVELS, unlocked, bestTotal);
ui.showScreen('start');
bind();
