import { readResult, storeResult, clearResult } from './results.js?v=1.2.0';
import { getAccounts, restoreSession, requestScores, parseProfile, parseProfiles } from './accounts.js?v=1.2.0';
const $ = id => document.getElementById(id);
let profile = null;
let user = null;
let form;
let loading;
let saving = false;
let pendingScore = 0;
let generation = 0;
let loadRevision = 0;
let saveMessage = "";
let canSave = () => false;
let pauseGame = () => {};
let restartGame = () => {};
let authState = 'checking';
let profileReady = false;
let scoreError = '';
function resultStorage() {
  try { return window.sessionStorage; }
  catch { return null; }
}
let result = readResult(resultStorage());
let posting = false;
let resultError = "";
function identity() {
  if (!user) return '';
  const name = user.fullName || user.username || user.email || 'Your account';
  return user.email && user.email !== name ? `${name} · ${user.email}` : name;
}
function renderResult() {
  $('post-result').hidden = !result;
  if (!result) return;
  $('result-rounds').textContent = String(result.score);
  $('result-account').textContent = user ? `Signed in as ${identity()}` : 'Sign in with Google to post this result to the leaderboard.';
  const wrongAccount = user && result.ownerId !== null && result.ownerId !== user.id;
  const saved = user && profileReady && profile && profile.score >= result.score;
  $('result-message').textContent = resultError || (wrongAccount ? 'This run belongs to another account. Start a new game to post a score.' : saved ? `Your saved best is ${profile.score} rounds.` : scoreError);
  $('post-score').hidden = Boolean(saved);
  $('post-score').disabled = posting || Boolean(wrongAccount) || authState === 'checking';
  $('post-score').textContent = !user ? 'Sign in with Google to post score' : !profileReady ? 'Retry loading scores' : !profile ? 'Choose a player name to post' : 'Post score';
}
function showResult() { if (result) { renderResult(); $('result-dialog').showModal(); } }


function applyProfile(next) {
  profile = next && profile?.id === next.id ? { ...next, score: Math.max(profile.score, next.score) } : next;
}
function message(text) { $('account-message').textContent = text; }
function render() {
  $('open-account').textContent = user ? profile?.player || 'Your account' : authState === 'checking' ? 'Checking account…' : authState === 'unavailable' ? 'Retry sign-in' : 'Sign in';
  $('account-identity').textContent = user ? `Signed in as ${identity()}` : authState === 'checking' ? 'Checking your shared game account…' : authState === 'unavailable' ? 'Unable to check your account. Try signing in again.' : 'Playing as a guest';
  $('header-sign-out').hidden = !user;
  $('account-summary').textContent = user ? `Signed in as ${identity()}` : 'Use the same Google account as your other games.';
  $('create-player').hidden = !user || !profileReady || Boolean(profile);
  $('sign-out').hidden = !user;
  $('account-signin').hidden = Boolean(user);
  $('saved-score').textContent = scoreError || saveMessage || (profile ? `Your saved best: ${profile.score} completed rounds.` : 'Guest scores stay in this browser. Sign in to save scores across devices.');
  $('retry-score').hidden = !pendingScore || !profile;
  $('retry-score-access').hidden = !user || !scoreError;
  renderResult();
}
async function mountSignIn() {
  if (form) { form.destroy(); form = undefined; }
  const { client, sdk } = await getAccounts();
  form = await sdk.mount($('account-signin'), { client, onSignedIn: () => { invalidateAccount(); return loadAccount(); } });
}
function invalidateAccount() {
  loadRevision++;
  generation++;
  pendingScore = 0;
  saveMessage = "";
  user = null;
  profile = null;
  profileReady = false;
  scoreError = '';
  authState = 'checking';
  render();
}
async function refresh(version) {
  while (version === loadRevision) {
    const session = await restoreSession();
    if (version !== loadRevision) return;
    if (!session.isCurrent()) continue;
    const nextUser = session.user;
    if (user?.id !== nextUser?.id) { generation++; pendingScore = 0; saveMessage = ''; profile = null; }
    user = nextUser;
    authState = user ? 'signed-in' : 'guest';
    profileReady = false;
    scoreError = '';
    render();
    if (!user) return;
    try {
      const rows = parseProfiles(await requestScores(`?portfolioUserId=${encodeURIComponent(user.id)}`, { headers: session.headers }));
      if (version !== loadRevision) return;
      if (!session.isCurrent()) continue;
      applyProfile(rows[0] || null);
      profileReady = true;
      render();
      return;
    } catch (error) {
      if (version !== loadRevision) return;
      if (!session.isCurrent()) continue;
      scoreError = error.message;
      render();
      return;
    }
  }
}
function loadAccount() {
  if (loading?.version === loadRevision) return loading.promise;
  const version = ++loadRevision;
  const promise = refresh(version).catch(error => {
    if (version === loadRevision) { authState = 'unavailable'; message(error.message); render(); throw error; }
  }).finally(() => { if (loading?.version === version) loading = undefined; });
  loading = { version, promise };
  return promise;
}
async function showAccount() {
  pauseGame();
  $('account-dialog').showModal();
  message('Checking your shared account…');
  try { await loadAccount(); message(scoreError); if (!user) await mountSignIn(); }
  catch (error) { message(error.message); }
}
async function saveScore() {
  if (saving || !pendingScore || !profile || !user) return;
  saving = true;
  const owner = user.id;
  const version = generation;
  const score = pendingScore;
  try {
    // Restore before writing, so another game's sign-out also stops score saves.
    const session = await restoreSession();
    const currentUser = session.user;
    if (!currentUser || currentUser.id !== owner || version !== generation) {
      pendingScore = 0;
      await loadAccount();
      throw new Error('Your account changed. Play a new game to save a score.');
    }
    const saved = parseProfile(await requestScores(`/${profile.id}`, { method: 'PUT', body: { score }, headers: session.headers }));
    if (version !== generation || !session.isCurrent()) return;
    applyProfile(saved);
    if (pendingScore <= saved.score) pendingScore = 0;
    saveMessage = `Saved best: ${saved.score} completed rounds.`;
    message('');
  } catch (error) { if (version === generation) saveMessage = `${error.message} Your browser best is still available.`; }
  finally { saving = false; render(); }
  if (pendingScore > score) await saveScore();
}

export function connectAccounts(options) {
  canSave = options.canSave;
  pauseGame = options.onOpen;
  restartGame = options.onRestart;
  $('post-result').addEventListener('click', showResult);
  $('post-score').addEventListener('click', () => { void postResult(); });
  $('play-again').addEventListener('click', () => { $('result-dialog').close(); restartGame(); });
  $('retry-score-access').addEventListener('click', () => { void loadAccount().catch(() => {}); });
  $('open-account').addEventListener('click', showAccount);
  $('retry-account').addEventListener('click', showAccount);
  $('retry-score').addEventListener('click', saveScore);
  for (const button of document.querySelectorAll('[data-close-dialog]')) button.addEventListener('click', () => button.closest('dialog').close());
  $('create-player').addEventListener('submit', async event => {
    event.preventDefault();
    const button = $('create-player').querySelector('button');
    button.disabled = true;
    const version = generation;
    const owner = user?.id;
    try {
      const session = await restoreSession();
      if (version !== generation || !owner || session.user?.id !== owner) return;
      const created = parseProfile(await requestScores('', { method: 'POST', body: { player: $('player-name').value.trim() }, headers: session.headers }));
      if (version !== generation || !session.isCurrent()) return;
      applyProfile(created);
      message(result ? 'Player created. You can now post your result.' : 'Player created. Start a new game to save completed rounds.');
      render();
      if (result) { $('account-dialog').close(); showResult(); }
    } catch (error) { if (version === generation) message(error.message); }
    finally { button.disabled = false; }
  });
  async function signOut() {
    try {
      const { client } = await getAccounts();
      invalidateAccount();
      await client.logout();
      authState = 'guest';
      render();
      if ($('account-dialog').open) await mountSignIn();
      message('Signed out of the shared game session.');
    } catch (error) { message(error.message); }
  }
  $('sign-out').addEventListener('click', signOut);
  $('header-sign-out').addEventListener('click', signOut);
  $('open-leaderboard').addEventListener('click', async () => {
    pauseGame();
    $('leaderboard-dialog').showModal();
    $('leaderboard-message').textContent = 'Loading scores…';
    $('leaderboard-rows').replaceChildren();
    try {
      await loadAccount();
      if (!user) { $('leaderboard-message').textContent = 'Sign in with your shared account to see the leaderboard.'; return; }
      if (scoreError) { $('leaderboard-message').textContent = scoreError; return; }
      const rows = parseProfiles(await requestScores());
      for (const [index, row] of rows.entries()) {
        const tr = document.createElement('tr');
        for (const value of [index + 1, row.player + (row.id === profile?.id ? ' · You' : ''), row.score]) {
          const td = document.createElement('td'); td.textContent = String(value); tr.append(td);
        }
        $('leaderboard-rows').append(tr);
      }
      $('leaderboard-message').textContent = rows.length ? 'Ranked by best completed rounds.' : 'No scores yet. Complete a round to take the first spot.';
    } catch (error) { $('leaderboard-message').textContent = error.message; }
  });
  window.addEventListener('storage', event => {
    // Replace pending refreshes for the SDK-configured session key.
    void getAccounts().then(({ client }) => {
      if (event.key !== null && event.key !== client.storageKey()) return;
      invalidateAccount();
      return loadAccount();
    }).catch(() => {});
  });
  render();
  const callback = window.__simonAuthReturn;
  delete window.__simonAuthReturn;
  if (callback) {
    $('account-dialog').showModal();
    message('Completing Google sign-in…');
    void getAccounts().then(async ({ client }) => {
      const destination = await client.completeGoogle(callback);
      location.replace(destination);
    }).catch(error => { message(error.message); });
  } else { void loadAccount().then(() => { if (result) showResult(); }).catch(() => { if (result) showResult(); }); }
}

export function accountAtStart() {
  return user ? { userId: user.id, profileId: profileReady ? profile?.id : null, generation } : null;
}
export function completedRound(score, owner) {
  if (!owner || !profile || owner.userId !== user?.id || owner.profileId !== profile.id || owner.generation !== generation || !canSave()) return;
  pendingScore = Math.max(pendingScore, score);
  void saveScore();
}

async function postResult() {
  if (!result || posting) return;
  const submitted = result;
  posting = true;
  resultError = "";
  renderResult();
  try {
    await loadAccount();
    if (result !== submitted) return;
    if (!user) {
      storeResult(resultStorage(), submitted);
      const { client } = await getAccounts();
      const destination = await client.startGoogle();
      if (result === submitted) location.assign(destination);
      return;
    }
    if (submitted.ownerId !== null && submitted.ownerId !== user.id) throw new Error('This result belongs to another account. Start a new game.');
    if (!profileReady) throw new Error(scoreError || 'Reload your scores and try again.');
    if (!profile) {
      $('result-dialog').close();
      await showAccount();
      return;
    }
    const version = generation;
    const session = await restoreSession();
    if (version !== generation || !session.isCurrent() || session.user?.id !== user.id) throw new Error('Your account changed. Review your sign-in and try again.');
    if (result !== submitted) return;
    submitted.ownerId = user.id;
    // Keep posting available even when the browser cannot retain the result.
    try { storeResult(resultStorage(), submitted); } catch { /* The result remains in memory. */ }
    const saved = parseProfile(await requestScores(`/${profile.id}`, { method: 'PUT', body: { score: submitted.score }, headers: session.headers }));
    if (result !== submitted || version !== generation || !session.isCurrent()) return;
    applyProfile(saved);
    pendingScore = 0;
    saveMessage = `Saved best: ${saved.score} completed rounds.`;
    clearResult(resultStorage());
    render();
  } catch (error) { resultError = error.message; }
  finally { posting = false; renderResult(); }
}
export function finishedGame(score, owner) {
  if (score < 1) return;
  resultError = "";
  result = { score, ownerId: owner?.userId || null, createdAt: Date.now() };
  clearResult(resultStorage());
  showResult();
}
export function clearFinishedGame() {
  result = null;
  resultError = "";
  clearResult(resultStorage());
  $('result-dialog').close();
  render();
}
