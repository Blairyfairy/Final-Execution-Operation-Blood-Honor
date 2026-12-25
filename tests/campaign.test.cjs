const assert=require('node:assert/strict'),C=require('../src/campaign.js');
let save=C.defaults();
assert.equal(C.stages.length,9);assert.equal(C.stages[8].kind,"escape");assert.equal(C.stages[8].count,6);
assert.equal(C.wings.length,4);assert.equal(Object.keys(C.difficulties).length,3);
assert.equal(C.next(save),0);assert.equal(C.complete(save),false);
for(let i=0;i<9;i++)assert.equal(C.unlocked(save,i),i===0);
for(const i of [-1,9,1.5,8,4]){assert.equal(C.unlocked(save,i),false);C.award(save,i,1700);}
assert.deepEqual(save.cleared,[]);
for(let i=0;i<9;i++){
 assert.equal(C.next(save),i);
 for(let j=0;j<9;j++)assert.equal(C.unlocked(save,j),i===j);
 C.award(save,i,i===8?3000:1500,{score:i===8?3000:1500,time:42,kills:12});
 assert.equal(save.cleared.length,i+1);assert.equal(C.unlocked(save,i),false);
}
assert.equal(C.next(save),null);assert.ok(C.complete(save));assert.ok(save.badges.includes("honor"));
assert.equal(save.badges.length,6);assert.equal(save.best,3000);assert.equal(save.finalResult.score,3000);
assert.equal(C.sanitize(save).last,8);assert.ok(C.complete(C.sanitize(save)));assert.equal(C.sanitize(save).finalResult.time,42);
C.award(save,0,9000);assert.equal(save.best,3000);
assert.equal(C.sanitize({cleared:[0,0,9,-1,'a'],wing:'bad',volume:200}).volume,100);
assert.deepEqual(C.sanitize({cleared:[0,0,9,-1,'a']}).cleared,[0]);
assert.equal(C.sanitize(null).wing,'alpha');
let legacy=C.sanitize({cleared:[0,2,8],last:8,best:4000,volume:60});
assert.deepEqual(legacy.cleared,[0]);assert.deepEqual(legacy.legacyCleared,[2,8]);assert.equal(legacy.last,1);assert.equal(legacy.best,4000);assert.equal(legacy.volume,60);
let extraction=C.sanitize({cleared:[0,1,2,3,4,5,6,7],extraction:{score:7500,time:30,kills:10}});
assert.equal(C.next(extraction),8);assert.equal(extraction.extraction.score,7500);
assert.equal(C.sanitize({cleared:[0],extraction:{score:7500}}).extraction,null);
console.log('Strict sequential progression, no wraparound, legacy save migration, terminal records and extraction checkpoints passed.');
