import { connectAccounts, accountAtStart, completedRound, finishedGame, clearFinishedGame } from './src/accounts-ui.js?v=1.2.0';
import { pads, idleGame, nextRound, finishPlayback, pressPad } from './src/game.js';

const $ = id => document.getElementById(id);
const buttons = new Map([...document.querySelectorAll('[data-pad]')].map(button => [button.dataset.pad, button]));
const timers = new Set();
const pulses = new Map();
let state = idleGame();
let runAccount = null;
let best = 0;
let sound = true;
let audio;
const voices = new Set();
try { best = Math.max(0, Number.parseInt(localStorage.getItem('simon.best.v1'), 10) || 0); } catch { /* Storage can be unavailable in private browsing. */ }

function schedule(callback, delay) {
  const timer = setTimeout(() => { timers.delete(timer); callback(); }, delay);
  timers.add(timer);
  return timer;
}

function cancelTimers() {
  for (const timer of timers) clearTimeout(timer);
  timers.clear();
  pulses.clear();
  for (const button of buttons.values()) button.classList.remove('is-lit');
  stopVoices();
}

function stopVoices() {
  for (const oscillator of voices) {
    try { oscillator.stop(); } catch { /* A note may already have ended. */ }
  }
  voices.clear();
}

function unlockAudio() {
  if (!sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ||= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Visual cues remain playable if audio is unavailable. */ }
}

function tone(pad, wrong = false) {
  if (!sound || !audio || audio.state !== 'running') return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime;
  oscillator.frequency.value = wrong ? 110 : { green: 329.63, red: 440, yellow: 261.63, blue: 392 }[pad];
  oscillator.type = wrong ? 'triangle' : 'sine';
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.1, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
  oscillator.connect(gain).connect(audio.destination);
  voices.add(oscillator);
  oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
  oscillator.start(start);
  oscillator.stop(start + 0.3);
}

function pulse(pad, duration = 330, wrong = false) {
  const button = buttons.get(pad);
  const previous = pulses.get(pad);
  if (previous) { clearTimeout(previous); timers.delete(previous); }
  button.classList.add('is-lit');
  tone(pad, wrong);
  pulses.set(pad, schedule(() => { button.classList.remove('is-lit'); pulses.delete(pad); }, duration));
}

function render() {
  document.body.dataset.phase = state.phase;
  $('board').dataset.phase = state.phase;
  $('score').textContent = String(state.completed).padStart(2, '0');
  $('best').textContent = String(best).padStart(2, '0');
  $('round').textContent = String(state.sequence.length || 1).padStart(2, '0');
  $('start-label').textContent = state.phase === 'idle' ? 'Start a game' : state.phase === 'game-over' ? 'Try again' : 'Restart game';
  const labels = {
    idle: ["LET'S PLAY", 'STAY SHARP', 'Ready when you are.', 'Start a game to see the first color.'],
    watching: ['ROUND', 'WATCH', 'Watch the sequence.', `${state.sequence.length} ${state.sequence.length === 1 ? 'color' : 'colors'}. Your turn comes next.`],
    input: ['ROUND', 'YOUR TURN', 'Your turn. Repeat the sequence.', `${state.cursor} of ${state.sequence.length} colors entered.`],
    'round-complete': ['NICE WORK', 'COMPLETE', 'You got it. One more color.', `Round ${state.completed} complete. Get ready for the next sequence.`],
    'game-over': ['TRY AGAIN', 'GAME OVER', 'Good run. Go again?', `${state.completed} ${state.completed === 1 ? 'round' : 'rounds'} completed. Your best is ${best}.`]
  };
  const [label, foot, status, detail] = labels[state.phase];
  $('hub-label').textContent = label;
  $('hub-foot').textContent = foot;
  $('status').textContent = status;
  $('detail').textContent = detail;
  // aria-disabled keeps the last pressed pad focused when the phase changes.
  for (const button of buttons.values()) {
    button.disabled = false;
    button.setAttribute('aria-disabled', String(state.phase !== 'input'));
  }
}

function playback() {
  render();
  state.sequence.forEach((pad, index) => schedule(() => pulse(pad), 450 + index * 620));
  schedule(() => { state = finishPlayback(state); render(); }, 450 + state.sequence.length * 620);
}

function start() {
  clearFinishedGame();
  unlockAudio();
  cancelTimers();
  state = nextRound(idleGame());
  runAccount = accountAtStart();
  playback();
}

function input(pad) {
  if (state.phase !== 'input') return;
  unlockAudio();
  state = pressPad(state, pad);
  pulse(pad, 220, state.phase === 'game-over');
  if (state.completed > best) {
    best = state.completed;
    try { localStorage.setItem('simon.best.v1', String(best)); } catch { /* Best scores are optional. */ }
  }
  render();
  if (state.phase === 'game-over') finishedGame(state.completed, runAccount);
  if (state.phase === 'round-complete') completedRound(state.completed, runAccount);
  if (state.phase === 'round-complete') schedule(() => { state = nextRound(state); playback(); }, 950);
}

$('start').addEventListener('click', start);
for (const [pad, button] of buttons) button.addEventListener('click', () => input(pad));
$('sound').addEventListener('click', () => {
  sound = !sound;
  if (sound) unlockAudio(); else stopVoices();
  $('sound').textContent = sound ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', String(sound));
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
  const index = ['1', '2', '3', '4'].indexOf(event.key);
  if (index < 0) return;
  event.preventDefault();
  input(pads[index]);
});
// Pause an interrupted run rather than accepting unseen playback after returning.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || ['idle', 'game-over'].includes(state.phase)) return;
  cancelTimers();
  state = idleGame();
  render();
  $('status').textContent = 'Welcome back. Start a fresh game.';
  $('detail').textContent = 'Your personal best is unchanged.';
});
render();

connectAccounts({
  onRestart: start,
  canSave: () => state.phase === 'round-complete',
  onOpen: () => {
    if (['idle', 'game-over'].includes(state.phase)) return;
    cancelTimers();
    state = idleGame();
    runAccount = null;
    render();
    $('status').textContent = 'Your next game is ready.';
    $('detail').textContent = 'Start again when you close the panel.';
  }
});
