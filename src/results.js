export const resultKey = 'simon.post-result.v1';
export function parseResult(value, now = Date.now()) {
  if (!value || !Number.isSafeInteger(value.score) || value.score < 1 || value.score > 1e9
    || !(value.ownerId === null || Number.isSafeInteger(value.ownerId) && value.ownerId > 0)
    || !Number.isFinite(value.createdAt) || value.createdAt > now || now - value.createdAt > 15 * 60 * 1000) return null;
  return { score: value.score, ownerId: value.ownerId, createdAt: value.createdAt };
}
export function readResult(storage, now = Date.now()) {
  try { const result = parseResult(JSON.parse(storage.getItem(resultKey)), now); if (!result) storage.removeItem(resultKey); return result; }
  catch { return null; }
}
export function storeResult(storage, result) {
  const valid = parseResult(result);
  if (!valid) throw new Error('This result has expired. Play another game to post a score.');
  try { storage.setItem(resultKey, JSON.stringify(valid)); }
  catch { throw new Error('Unable to preserve this result for sign-in. Please try again.'); }
}
export function clearResult(storage) { try { storage.removeItem(resultKey); } catch { /* Posting is still available in memory. */ } }
