/* Headless deterministic engine integration test with DOM/canvas adapters.
   This is not a substitute for the optional Chromium browser smoke test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const Campaign=require('../src/campaign.js');
let now=0,frameCb,seed=12345678;
const mockMath=Object.create(Math);mockMath.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const grad={addColorStop(){}},draw=new Proxy({createRadialGradient:()=>grad,createLinearGradient:()=>grad},{get:(o,k)=>k in o?o[k]:()=>{}});
class El{
 constructor(){this.style={};this.children=[];this.listeners={};this.classList={add(){},remove(){},toggle(){}};this.dataset={};this.hidden=false;this.value='';this.textContent='';}
 addEventListener(k,f){this.listeners[k]=f} setAttribute(){} getContext(){return draw} focus(){} scrollIntoView(){} getBoundingClientRect(){return{left:0,top:0,width:1000,height:620}} setPointerCapture(){}
 prepend(e){this.children.unshift(e)} replaceChildren(){this.children=[]} get lastElementChild(){return{remove:()=>this.children.pop()}} showModal(){} close(){} closest(){return this}
}
class HTMLInputElement extends El{}class HTMLSelectElement extends El{}class HTMLButtonElement extends El{}
const elements={},doc={getElementById:id=>elements[id]??(elements[id]=new El),createElement:()=>new El,querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},hidden:false};
let stored=JSON.stringify({...Campaign.defaults(),difficulty:'recruit',wing:'delta'});
const events={};const win={Campaign,addEventListener:(k,f)=>events[k]=f,confirm:()=>true};
const sandbox={window:win,document:doc,navigator:{getGamepads:()=>[]},localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v},performance:{now:()=>now},requestAnimationFrame:f=>frameCb=f,Math:mockMath,matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout:()=>1,clearTimeout(){},HTMLInputElement,HTMLSelectElement,HTMLButtonElement,Audio:class{},console,confirm:()=>true};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/audio.js'),'utf8'),sandbox,{filename:'audio.js'});const observedCues=[];const createAudio=win.FusionAudio.create;win.FusionAudio.create=(...args)=>{const audio=createAudio(...args),cue=audio.cue;audio.cue=(name,options)=>{observedCues.push(name);return cue(name,options)};return audio};vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8'),sandbox,{filename:'game.js'});
const snap=()=>win.BloodHonor.snapshot();
let observedSupportFire=false,observedHostileFire=false,observedHostiles=new Set(),checkedFrames=0;
function inspectFactions(){
 const s=snap();if(!s.ship)return;
 assert.equal(s.ship.faction,"fleet");assert.equal(s.ship.craft,"bird-of-prey");
 assert.equal(s.allies.length,3);
 for(const a of s.allies){assert.equal(a.faction,"fleet");assert.equal(a.craft,"bird-of-prey");assert.equal(a.cloak,s.ship.cloak);}
 for(const e of s.enemies){assert.equal(e.faction,"station");assert.notEqual(e.craft,"bird-of-prey");observedHostiles.add(e.craft);}
 for(const b of s.projectiles.fleet){assert.equal(b.faction,"fleet");assert.ok(["player","ally"].includes(b.owner));if(b.owner==="ally")observedSupportFire=true;}
 for(const b of s.projectiles.station){assert.equal(b.faction,"station");observedHostileFire=true;}
}
const tick=(n=1)=>{for(let i=0;i<n;i++){now+=1000/60;frameCb(now);if(++checkedFrames%12===0&&snap().state==="playing")inspectFactions()}};
const key=(k,down=true)=>events[down?'keydown':'keyup']({key:k,target:new El,preventDefault(){},repeat:false});
const click=(id)=>elements[id].onclick();
const overlay=a=>elements.gameOverlay.listeners.click({target:{closest:()=>({dataset:{act:a}})}});
const select=i=>elements.phaseList.listeners.click({target:{closest:()=>({dataset:{phase:String(i)}})}});
function release(){for(let k of ['w','a','s','d','c','q','e',' '])key(k,false)}
function travel(target,cloak=false){for(let i=0;i<1000;i++){let s=snap();if(s.state!=='playing')return;let o=s.objects.find(x=>x.kind===target.kind&&x.n===target.n);if(!o||o.done)return;const p=s.ship;release();if(target.x-p.x>9)key('d');if(target.x-p.x< -9)key('a');if(target.y-p.y>9)key('s');if(target.y-p.y< -9)key('w');if(cloak)key('c');key(' ');if(i%180===0)key('q');tick(3);}throw new Error('Travel did not reach target '+JSON.stringify(target));}
assert.equal(snap().state,'standby');assert.deepEqual(Array.from(snap().unlocked),[true,false,false,false,false,false,false,false,false]);for(let i=1;i<9;i++)select(i);assert.equal(snap().selected,0);assert.equal(snap().state,'standby');overlay('next');assert.equal(snap().selected,0);click('launchBtn');tick(5);
assert.equal(snap().state,'playing');for(let i=1;i<9;i++)select(i);overlay('next');assert.equal(snap().selected,0);inspectFactions();let x=snap().ship.x;key('a');tick(15);key('a',false);assert.ok(snap().ship.x<x);
key('c');tick(2);assert.ok(snap().ship.cloak);assert.ok(snap().allies.every(a=>a.cloak));key('c',false);key('e');tick();key('e',false);assert.equal(snap().ship.pulses,2);key('p');assert.equal(snap().state,'paused');select(8);assert.equal(snap().state,'paused');assert.equal(snap().selected,0);let time=snap().time;tick(15);assert.equal(snap().time,time);key('p');
for(const o of snap().objects)travel(o);
release();assert.equal(snap().state,'victory');assert.deepEqual(Array.from(snap().cleared),[0]);assert.ok(snap().unlocked[1]);select(1);select(8);assert.equal(snap().selected,0);assert.equal(snap().state,'victory');click('restartBtn');assert.equal(snap().state,'victory');
overlay('next');assert.equal(snap().selected,1);
for(const o of snap().objects)travel(o,true);
release();assert.equal(snap().state,'victory');assert.ok(snap().unlocked[2]);
overlay('next');for(const o of snap().objects)travel(o);
release();assert.equal(snap().state,'victory');assert.ok(snap().unlocked[3]);
assert.ok(JSON.parse(stored).cleared.length===3);
console.log('Engine integration passed: real simulated movement, cloak, pulse, pause, 3 full objectives/missions, persistence, next-stage unlocks.');
// Complete the remaining campaign via the same simulated controls.
function aim(target){elements.gameCanvas.listeners.pointermove({pointerType:'mouse',clientX:target.x,clientY:target.y});}
function clearNodes(){for(let i=0;i<3000;i++){const s=snap();if(s.state!=='playing')break;const target=s.objects.find(o=>!o.done&&o.kind==='node');if(!target)break;const p=s.ship;release();const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);if(d>150){if(dx>14)key('d');if(dx< -14)key('a');if(dy>14)key('s');if(dy< -14)key('w');}aim(target);key(' ');if(i%40===0&&d<200)key('e');if(i%100===0)key('q');tick(3)}release();elements.gameCanvas.listeners.pointerleave();assert.equal(snap().state,'victory',JSON.stringify(snap()));}
function clearCollection(){for(let i=0;i<10&&snap().state==='playing';i++){const s=snap(),o=s.objects.find(o=>!o.done);if(o)travel(o);else tick(10)}release();assert.equal(snap().state,'victory',JSON.stringify(snap()))}
function clearFinale(viaButton=false){
 assert.equal(snap().finalStation.phase,"shielded");
 assert.ok(!snap().objects.some(o=>o.kind==="portal"||o.kind==="stationCore"));
 assert.equal(click("missileLaunch"),false);
 assert.ok(!snap().finalStation.missileFired);
 for(const o of snap().objects.filter(o=>o.kind==="rescue"))travel(o);
 release();tick(3);
 assert.equal(snap().progress,4);assert.equal(snap().finalStation.phase,"exposed");
 assert.ok(!snap().finalStation.portal);assert.equal(elements.missileLaunch.disabled,false);
 let target=snap().objects.find(o=>o.kind==="stationCore");
 assert.ok(target&&!target.done&&target.hp>0);
 // Fly toward the target and fire ordinary blasters. They must never destroy the station.
 for(let i=0;i<180;i++){
   const p=snap().ship,dx=target.x-p.x,dy=target.y-p.y;
   release();aim(target);if(Math.hypot(dx,dy)>145){
     if(dx>12)key("d");if(dx< -12)key("a");if(dy>12)key("s");if(dy< -12)key("w");
   }
   key(" ");if(i%90===0)key("q");tick(2);
 }
 release();elements.gameCanvas.listeners.pointerleave();
 assert.equal(snap().finalStation.phase,"exposed");
 assert.equal(snap().objects.find(o=>o.kind==="stationCore").hp,target.hp);
 assert.ok(!snap().finalStation.missileFired);assert.equal(snap().progress,4);
 // Either the visible launch control or the ordinary E control must fire the one mission payload.
 if(viaButton)assert.equal(click("missileLaunch"),true);else{key("e");tick(1);key("e",false)}
 assert.equal(snap().finalStation.phase,"missile");assert.ok(snap().finalStation.missileFired);
 assert.ok(!snap().finalStation.missileImpact);assert.equal(click("missileLaunch"),false);
 const frozen=snap().time,m=snap().finalStation.missile;
 tick(60);assert.equal(snap().finalStation.phase,"missile");assert.equal(snap().time,frozen);
 assert.ok(Math.hypot(snap().finalStation.missile.x-m.x,snap().finalStation.missile.y-m.y)>1);
 tick(80);assert.equal(snap().finalStation.phase,"exploding");
 assert.ok(snap().finalStation.missileImpact);assert.equal(snap().progress,5);
 assert.ok(!snap().finalStation.portal);assert.ok(snap().objects.find(o=>o.kind==="stationCore").done);
 assert.ok(snap().finalStation.fragmentCount>0);assert.equal(snap().state,"playing");
 tick(100);assert.equal(snap().finalStation.phase,"exploding");assert.equal(snap().time,frozen);
 tick(280);assert.equal(snap().finalStation.phase,"destroyed");assert.ok(snap().finalStation.portal);
 assert.ok(snap().objects.some(o=>o.kind==="portal"));assert.equal(snap().state,"playing");
 assert.ok(JSON.parse(stored).extraction);assert.equal(elements.restartBtn.disabled,true);
 for(let i=0;i<9;i++)select(i);overlay("next");click("restartBtn");assert.equal(snap().selected,8);assert.equal(snap().finalStation.phase,"destroyed");
 if(viaButton){
   vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8'),sandbox,{filename:'game.js'});
   assert.equal(snap().selected,8);assert.equal(snap().state,"paused");assert.equal(snap().finalStation.phase,"destroyed");
   assert.equal(snap().progress,5);assert.equal(snap().enemies.length,0);overlay("resume");assert.equal(snap().state,"playing");
 }
 travel(snap().objects.find(o=>o.kind==="portal"));release();
 assert.equal(snap().state,"victory");assert.equal(snap().progress,6);assert.equal(snap().finalStation.phase,"destroyed");
 assert.ok(snap().finalStation.missileImpact);
}
overlay('next');clearNodes(); // guardians
overlay('next');clearCollection(); // keys + portal
overlay('next');clearNodes(); // prism sentinels
overlay('next');clearCollection(); // ordered sigils
overlay('next');for(let i=0;i<1000&&snap().state==='playing';i++){let s=snap(),t=s.time;release();aim({x:500+Math.sin(t*.55)*82,y:255+Math.cos(t*.48)*45});key(' ');const p=s.ship,theta=t*.75;let dx=500+Math.cos(theta)*280-p.x,dy=310+Math.sin(theta)*200-p.y;if(dx>15)key('d');else if(dx< -15)key('a');if(dy>15)key('s');else if(dy< -15)key('w');if(i%80===0)key('q');if(i%45===0)key('e');tick(4)}
release();elements.gameCanvas.listeners.pointerleave();assert.equal(snap().state,'victory',JSON.stringify(snap()));overlay('next');clearFinale();assert.equal(snap().cleared.length,9);assert.ok(JSON.parse(stored).badges.includes('honor'));console.log('Entire nine-stage campaign cleared in deterministic engine integration, including guardian boss, exclusive missile launch, visible missile flight, full station detonation and final escape.');
// Terminal state is immutable until an explicitly confirmed reset.
function assertTerminal(){
 assert.equal(snap().selected,8);assert.equal(snap().state,"victory");assert.ok(snap().campaignComplete);
 assert.equal(snap().finalStation.phase,"destroyed");assert.ok(snap().unlocked.every(x=>!x));
 assert.equal(elements.launchBtn.disabled,true);assert.equal(elements.restartBtn.disabled,true);
 assert.equal(elements.launchHero.disabled,true);
 assert.ok(elements.overlayContent.innerHTML.includes("CAMPAIGN COMPLETE"));
 assert.ok(!/data-act="(?:next|replay|retry|start)"/.test(elements.overlayContent.innerHTML));
 const before=snap().time;for(let i=0;i<9;i++)select(i);
 for(const act of ["next","replay","retry","start","quit","resume"])overlay(act);
 for(const id of ["launchBtn","restartBtn","launchHero"])click(id);
 tick(120);assert.equal(snap().selected,8);assert.equal(snap().state,"victory");assert.equal(snap().time,before);
 assert.equal(snap().finalStation.phase,"destroyed");assert.equal(snap().enemies.length,0);
}
assertTerminal();
// A completed record restores the ending, rather than launching level one.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8'),sandbox,{filename:'game.js'});
assertTerminal();
// A legitimate mission-nine checkpoint exercises the visible launch button and
// restoration of the post-destruction arena before, then after, extraction.
stored=JSON.stringify({...Campaign.defaults(),cleared:[0,1,2,3,4,5,6,7],difficulty:"recruit",wing:"delta"});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8'),sandbox,{filename:'game.js'});
assert.equal(snap().selected,8);assert.ok(snap().unlocked[8]);assert.equal(snap().state,"standby");
for(let i=0;i<8;i++)select(i);assert.equal(snap().state,"standby");click("launchBtn");clearFinale(true);assertTerminal();
console.log("Strict progression, final extraction checkpoint restore, permanent completion and blocked stale control events passed.");
assert.ok(observedSupportFire,'Expected autonomous allied support projectiles');
assert.ok(observedHostileFire,'Expected distinct hostile station projectiles');
assert.ok(observedHostiles.has("station-interceptor"));
assert.ok(observedHostiles.has("station-pursuit"));
assert.ok(observedHostiles.has("station-bomber"));
assert.ok(observedHostiles.has("station-guardian"));
console.log("Faction checks passed: three friendly Birds of Prey, distinct hostile classes, shared cloak, segregated projectiles and autonomous support fire.");

for(const cue of ["blaster","hostile","impact","explosion","cloak","pulse","pickup","alert","gate","boss","missile","detonation","victory"])assert.ok(observedCues.includes(cue),"Missing gameplay audio event: "+cue);
assert.ok(observedCues.indexOf("missile")<observedCues.indexOf("detonation"));
console.log("Gameplay audio event routing passed, including missile-before-detonation order.");
