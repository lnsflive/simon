export const pads = ['green', 'red', 'yellow', 'blue'];

export function idleGame() {
  return { phase: 'idle', sequence: [], cursor: 0, completed: 0, mistake: null };
}

export function nextRound(state, random = Math.random) {
  if (state.phase !== 'idle' && state.phase !== 'round-complete') return state;
  const pad = pads[Math.min(3, Math.max(0, Math.floor(random() * pads.length)))];
  return { ...state, phase: 'watching', sequence: [...state.sequence, pad], cursor: 0, mistake: null };
}

export function finishPlayback(state) {
  return state.phase === 'watching' ? { ...state, phase: 'input' } : state;
}

export function pressPad(state, pad) {
  if (state.phase !== 'input' || !pads.includes(pad)) return state;
  if (pad !== state.sequence[state.cursor]) return { ...state, phase: 'game-over', mistake: pad };
  const cursor = state.cursor + 1;
  return { ...state, cursor, phase: cursor === state.sequence.length ? 'round-complete' : 'input',
    completed: cursor === state.sequence.length ? state.completed + 1 : state.completed };
}
