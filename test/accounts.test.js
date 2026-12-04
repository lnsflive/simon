import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseProfile, parseProfiles } from '../src/accounts.js';
test('score responses are bounded and expose only the player presentation', () => {
  assert.deepEqual(parseProfile({id:7,player:'Player',score:'12',email:'not-returned',portfolioUserId:99}),{id:7,player:'Player',score:12});
  for (const score of [-1,0.5,null,'',true,Infinity,1e9+1]) assert.throws(()=>parseProfile({id:7,player:'Player',score}));
  assert.throws(()=>parseProfile({id:'7',player:'Player',score:1}));
  assert.throws(()=>parseProfiles({}));
});
