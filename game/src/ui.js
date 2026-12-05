// STEPWORDS UI: every pixel the player sees. Renders three screens —
// start (title + how-to-play + level list), play (ladder, editor, rack),
// end (stars + score breakdown) — from plain state, no framework.
import { letterValue } from './tiles.js';

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const s of ['start', 'play', 'end']) {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
}

// ---------- start screen ----------

export function renderStart(levels, unlocked, bestTotal) {
  const list = $('level-list');
  list.innerHTML = '';
  levels.forEach((lv, i) => {
    const locked = i > unlocked;
    const btn = document.createElement('button');
    btn.className = 'level-btn' + (locked ? ' locked' : '');
    btn.dataset.level = String(i);
    btn.disabled = locked;
    btn.innerHTML =
      `<span class="level-num">Level ${i + 1}</span>` +
      `<span class="level-name">${lv.name}</span>` +
      `<span class="level-route">${lv.start} &rarr; ${lv.target}</span>` +
      `<span class="level-par">par ${lv.par} steps &middot; ${lv.seconds}s</span>`;
    list.appendChild(btn);
  });
  $('best-total').textContent = bestTotal > 0
    ? `Best total score: ${bestTotal}`
    : 'No climbs yet — pick a level and start stepping!';
}

// ---------- play screen ----------

function ladderRow(word, i, isCurrent) {
  return `<div class="ladder-row${isCurrent ? ' current' : ''}">` +
    `<span class="step-no">${i === 0 ? 'START' : i}</span>` +
    `<span class="ladder-word">${word.split('').map((ch) => `<span class="ladder-letter">${ch}</span>`).join('')}</span>` +
    `</div>`;
}

export function renderPlay(state) {
  const lv = state.level;
  $('play-level-name').textContent = `Level ${state.levelIndex + 1} · ${lv.name}`;
  $('play-target').innerHTML =
    `Climb from <b>${lv.start}</b> to <b>${lv.target}</b> — par ${lv.par} steps`;
  $('play-score').textContent = `Score ${state.totalScore + state.levelScore}`;
  $('play-steps').textContent = `Steps ${state.stepsUsed} / par ${lv.par}`;
  $('play-hints').textContent = `Hints left: ${state.hintsLeft}`;

  // Ladder: every word so far, newest at the bottom.
  const ladder = $('ladder');
  ladder.innerHTML = state.words.map((w, i) => ladderRow(w, i, false)).join('') +
    ladderRow(state.current, state.words.length, true);

  // Editor: the word being built, one slot per letter.
  const editor = $('editor');
  editor.innerHTML = '';
  state.current.split('').forEach((ch, i) => {
    const slot = document.createElement('button');
    slot.className = 'slot' + (i === state.selectedPos ? ' selected' : '');
    if (ch !== state.words[state.words.length - 1][i]) slot.classList.add('changed');
    slot.textContent = ch;
    slot.dataset.pos = String(i);
    editor.appendChild(slot);
  });

  // Rack: tiles with letter values.
  const rack = $('rack');
  rack.innerHTML = '';
  state.rack.forEach((letter, i) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.dataset.tile = String(i);
    tile.innerHTML = `<span class="tile-letter">${letter}</span><span class="tile-value">${letterValue(letter)}</span>`;
    rack.appendChild(tile);
  });

  $('btn-hint').disabled = state.hintsLeft <= 0;
  $('btn-undo').disabled = state.history.length === 0;
  $('btn-redraw').disabled = state.bag.length === 0;
  // Nothing to climb with until a letter actually changes.
  $('btn-submit').disabled = state.current === state.words[state.words.length - 1];
}

export function setFeedback(msg, kind = 'info') {
  const el = $('feedback');
  el.textContent = msg;
  el.className = `feedback ${kind}`;
}

export function setTimer(seconds) {
  const el = $('play-timer');
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  el.textContent = `${m}:${String(s).padStart(2, '0')}`;
  el.classList.toggle('low', seconds <= 30);
}

// ---------- end screen ----------

export function renderEnd(result) {
  // result: { title, stars (0-3), lines: [strings], nextLabel, showNext, showReplay }
  $('end-title').textContent = result.title;
  $('end-stars').textContent = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
  $('end-stars').className = 'stars' + (result.stars === 0 ? ' none' : '');
  const lines = $('end-lines');
  lines.innerHTML = '';
  for (const line of result.lines) {
    const li = document.createElement('li');
    li.textContent = line;
    lines.appendChild(li);
  }
  $('btn-next').classList.toggle('hidden', !result.showNext);
  $('btn-next').textContent = result.nextLabel || 'Next level';
  $('btn-replay').classList.toggle('hidden', !result.showReplay);
}

export function setMutedLabel(muted) {
  $('btn-mute').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
}
