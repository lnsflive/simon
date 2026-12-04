import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idleGame, nextRound, finishPlayback, pressPad } from '../src/game.js';

test('ignores input before starting, during playback and between rounds', () => {
  const idle = idleGame();
  assert.equal(pressPad(idle, 'red'), idle);
  const watching = nextRound(idle, () => 0);
  assert.equal(pressPad(watching, 'green'), watching);
  const complete = pressPad(finishPlayback(watching), 'green');
  assert.equal(pressPad(complete, 'green'), complete);
});

test('keeps the sequence and scores completed rounds rather than taps', () => {
  let state = nextRound(idleGame(), () => 0);
  state = pressPad(finishPlayback(state), 'green');
  assert.equal(state.completed, 1);
  state = finishPlayback(nextRound(state, () => 0.5));
  assert.deepEqual(state.sequence, ['green', 'yellow']);
  state = pressPad(state, 'green');
  assert.equal(state.completed, 1);
  assert.equal(state.cursor, 1);
  state = pressPad(state, 'yellow');
  assert.equal(state.completed, 2);
  assert.equal(state.phase, 'round-complete');
});

test('ends on a mistake without counting a partial round', () => {
  const state = pressPad(finishPlayback(nextRound(idleGame(), () => 0)), 'red');
  assert.equal(state.phase, 'game-over');
  assert.equal(state.completed, 0);
  assert.equal(pressPad(state, 'green'), state);
  assert.equal(nextRound(state), state);
});

test('restart begins an independent sequence with no previous progress', () => {
  const old = nextRound(idleGame(), () => 0);
  const fresh = nextRound(idleGame(), () => 0.99);
  assert.deepEqual(fresh.sequence, ['blue']);
  assert.deepEqual(old.sequence, ['green']);
  assert.equal(fresh.cursor, 0);
  assert.equal(fresh.completed, 0);
});
