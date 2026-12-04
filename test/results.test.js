import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseResult, readResult, storeResult, resultKey } from '../src/results.js';
test('posting intent retains only a recent completed run and its account binding',()=>{
 const now=Date.now();const result={score:3,ownerId:null,createdAt:now};
 assert.deepEqual(parseResult({...result,token:'never-retained'},now),result);
 assert.equal(parseResult({...result,createdAt:now-16*60*1000},now),null);
 assert.equal(parseResult({...result,createdAt:now+1},now),null);
 assert.equal(parseResult({...result,score:0},now),null);
 assert.equal(parseResult({...result,ownerId:'7'},now),null);
 const values=new Map();const storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
 storeResult(storage,{...result,ownerId:7});assert.deepEqual(readResult(storage,now),{...result,ownerId:7});
 values.set(resultKey,'invalid');assert.equal(readResult(storage),null);
});
