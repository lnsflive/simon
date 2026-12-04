export const apiBase = 'https://api.jaimegonzalezjr.com';
let clientPromise;
let sdkPromise;

export function getAccounts() {
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      if (window.SharedAccounts) return resolve(window.SharedAccounts);
      const script = document.createElement('script');
      const timeout = setTimeout(fail, 15000);
      function fail() {
        clearTimeout(timeout);
        script.remove();
        sdkPromise = undefined;
        reject(new Error('Account service unavailable. You can still play as a guest.'));
      }
      script.src = `${apiBase}/auth/client.v1.js?simon=1.2.0`;
      script.async = true;
      script.onerror = fail;
      script.onload = () => {
        if (!window.SharedAccounts) return fail();
        clearTimeout(timeout);
        resolve(window.SharedAccounts);
      };
      document.head.append(script);
    });
  }
  if (!clientPromise) clientPromise = sdkPromise.then(async sdk => {
    const client = sdk.create({ app: 'simon', apiBase, brokerBase: apiBase });
    await client.initialize();
    return { client, sdk };
  }).catch(error => { clientPromise = undefined; throw error; });
  return clientPromise;
}

// Restore identity and capture credentials from the same SDK-configured session.
export async function restoreSession() {
  const { client } = await getAccounts();
  for (;;) {
    const key = client.storageKey();
    const token = localStorage.getItem(key);
    const isCurrent = () => localStorage.getItem(key) === token;
    const user = await client.restore();
    if (!isCurrent()) continue;
    const headers = await client.headers();
    if (isCurrent()) return { user, headers, isCurrent };
  }
}

export async function requestScores(path = '', { method = 'GET', body, headers } = {}) {
  if (!headers) {
    const { client } = await getAccounts();
    headers = await client.headers();
  }
  if (!headers.Authorization) throw Object.assign(new Error('Sign in to save your score.'), { status: 401 });
  const response = await fetch(`${apiBase}/simongames${path}`, {
    method, credentials: 'omit', headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  if (!response.ok) throw Object.assign(new Error(response.status === 401 ? 'Your session expired. Sign in again.' : response.status === 403 ? 'You are signed in, but score access is not enabled for this account.' : response.status === 409 ? 'That name is taken, or your profile already exists. Try another name or reload your account.' : 'Scores are unavailable. Please try again.'), { status: response.status });
  return response.json();
}

export function parseProfile(value) {
  if (!value || !Number.isSafeInteger(value.id) || value.id <= 0 || typeof value.player !== 'string' || !value.player.trim()) throw new Error('Invalid player response.');
  const score = typeof value.score === 'number' || typeof value.score === 'string' && value.score.trim() ? Number(value.score) : NaN;
  if (!Number.isSafeInteger(score) || score < 0 || score > 1e9) throw new Error('Invalid score response.');
  return { id: value.id, player: value.player, score };
}

export function parseProfiles(value) {
  if (!Array.isArray(value)) throw new Error('Invalid leaderboard response.');
  return value.map(parseProfile);
}
