import { getAccounts, restoreSession, requestScores, parseProfile, parseProfiles } from './accounts.js?v=1.1.0';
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

function message(text) { $('account-message').textContent = text; }
function render() {
  $('open-account').textContent = user ? profile?.player || 'Your account' : 'Sign in';
  $('account-summary').textContent = user ? 'Signed in with your shared game account.' : 'Use the same Google account as your other games.';
  $('create-player').hidden = !user || Boolean(profile);
  $('sign-out').hidden = !user;
  $('account-signin').hidden = Boolean(user);
  $('saved-score').textContent = saveMessage || (profile ? `Your saved best: ${profile.score} completed rounds.` : 'Guest scores stay in this browser. Sign in to save scores across devices.');
  $('retry-score').hidden = !pendingScore || !profile;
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
  render();
}
async function refresh(version) {
  while (version === loadRevision) {
    const session = await restoreSession();
    if (version !== loadRevision) return;
    const nextUser = session.user;
    const rows = nextUser ? parseProfiles(await requestScores(`?portfolioUserId=${encodeURIComponent(nextUser.id)}`, { headers: session.headers })) : [];
    if (version !== loadRevision) return;
    if (!session.isCurrent()) continue;
    // A score queued under another session must never attach to a new account.
    if (user?.id !== nextUser?.id) { generation++; pendingScore = 0; saveMessage = ""; }
    user = nextUser;
    profile = rows[0] || null;
    render();
    return;
  }
}
function loadAccount() {
  if (loading?.version === loadRevision) return loading.promise;
  const version = ++loadRevision;
  const promise = refresh(version).catch(error => {
    if (version === loadRevision) { message(error.message); throw error; }
  }).finally(() => { if (loading?.version === version) loading = undefined; });
  loading = { version, promise };
  return promise;
}
async function showAccount() {
  pauseGame();
  $('account-dialog').showModal();
  message('Checking your shared account…');
  try { await loadAccount(); message(''); if (!user) await mountSignIn(); }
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
    profile = saved;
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
      profile = created;
      message('Player created. Start a new game to save completed rounds.');
      render();
    } catch (error) { if (version === generation) message(error.message); }
    finally { button.disabled = false; }
  });
  $('sign-out').addEventListener('click', async () => {
    try {
      const { client } = await getAccounts();
      invalidateAccount();
      await client.logout();
      await mountSignIn();
      message('Signed out of the shared game session.');
    } catch (error) { message(error.message); }
  });
  $('open-leaderboard').addEventListener('click', async () => {
    pauseGame();
    $('leaderboard-dialog').showModal();
    $('leaderboard-message').textContent = 'Loading scores…';
    $('leaderboard-rows').replaceChildren();
    try {
      await loadAccount();
      if (!user) { $('leaderboard-message').textContent = 'Sign in with your shared account to see the leaderboard.'; return; }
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
  } else { void loadAccount().catch(() => {}); }
}

export function accountAtStart() {
  return user && profile ? { userId: user.id, profileId: profile.id, generation } : null;
}
export function completedRound(score, owner) {
  if (!owner || !profile || owner.userId !== user?.id || owner.profileId !== profile.id || owner.generation !== generation || !canSave()) return;
  pendingScore = Math.max(pendingScore, score);
  void saveScore();
}
