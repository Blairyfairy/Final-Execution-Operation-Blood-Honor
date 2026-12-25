/* Original game campaign data. All technology, targets and effects inside the
   simulation are imaginary arcade mechanics, not physical systems. */
(function(root){
"use strict";
const stages=[
 {title:"Assemble & prepare",short:"Assembly",brief:"Recover three supply caches and demonstrate your combat readiness. Collect the golden caches while avoiding hostile station interceptor patrols.",goal:"Recover supply caches",kind:"collect",count:3,spawn:4.8,enemy:"scout",color:"#f6cc86",intel:"Formation ready",hint:"Fly into the three gold supply glyphs."},
 {title:"Approach & cloak",short:"Cloaked approach",brief:"Navigate a storm of Deathstar interceptor patrols and scan four spectral gates while cloaked. The gates only respond to a cloaked ship.",goal:"Scan spectral gates",kind:"cloak",count:4,spawn:3.8,enemy:"scout",color:"#74e2db",intel:"Spectral route mapped",hint:"Hold C and fly through each glowing cyan gate."},
 {title:"Colony liberation",short:"Liberation",brief:"Escort the resistance out of the Deathstar's captive sector. Collect five rescue pods before the arena is overrun.",goal:"Rescue colonists",kind:"rescue",count:5,spawn:3.2,enemy:"hunter",color:"#72e0e7",intel:"Colonists evacuated",hint:"Collect the cyan pods. No friendly fire is possible."},
 {title:"Disrupt & blind",short:"Disruption",brief:"Break the Deathstar's fictional sensor lattice by defeating four floating guardian nodes. Each node releases a harmless resonance flash.",goal:"Defeat guardian nodes",kind:"nodes",count:4,spawn:3.7,enemy:"scout",color:"#fd8d78",intel:"Sensor lattice offline",hint:"Aim at red diamond nodes and fire; use pulses on nearby groups."},
 {title:"Breach the barrier",short:"Barrier breach",brief:"Match the arena's resonance rings by collecting four amber keys, then enter the violet portal.",goal:"Collect keys + reach portal",kind:"breach",count:5,spawn:3.3,enemy:"hunter",color:"#bd9cfa",intel:"Barrier unlocked",hint:"Collect all four keys; the portal will materialize at center."},
 {title:"Fusion salvo",short:"Fusion salvo",brief:"Survive the Deathstar's defense fighters and overload five imaginary prism sentinels using your ship's fantasy fusion pulse or blasters.",goal:"Defeat prism sentinels",kind:"nodes",count:5,spawn:2.8,enemy:"heavy",color:"#ff8c62",intel:"Prism sentinels defeated",hint:"Prisms have substantial health. E releases a powerful nearby area pulse."},
 {title:"Resonance cascade",short:"Cascade",brief:"Collect the five energy sigils in illuminated numerical order to complete the fictional cascade puzzle. A wrong sigil sends a brief shockwave.",goal:"Complete sigil sequence",kind:"sequence",count:5,spawn:3.4,enemy:"hunter",color:"#ffdf79",intel:"Resonance complete",hint:"Collect the highlighted numbered sigil from 1 to 5."},
 {title:"Chain reaction",short:"Deathstar reckoning",brief:"Confront the Deathstar's multi-form guardian. Damage the exposed orb; avoid radial patterns and telegraphed shock rings.",goal:"Defeat Deathstar guardian",kind:"boss",count:1,spawn:4.9,enemy:"heavy",color:"#ff666f",intel:"Guardian defeated",hint:"Keep moving. Aim at the central guardian and dodge the warning rings."},
 {title:"Deathstar destruction & escape",short:"Final destruction",brief:"Rescue four remaining allies, then launch the fictional China Syndrome Fusion Missile at the illuminated arcade target. Watch its flight, impact and the entire station exploding, then evacuate through the jump gate.",goal:"Rescue, fusion missile + escape",kind:"escape",count:6,spawn:2.6,enemy:"hunter",color:"#74e8b2",intel:"Deathstar destroyed by China Syndrome Fusion Missile; all allies safe",hint:"Rescue four cyan pods. Then press E or click Launch fusion missile. Fly through the jump gate only after the station explodes.",limit:95}
];
const wings=[
 {id:"alpha",name:"Alpha",role:"Recon / evasion",color:"#76dcd7",hp:90,speed:1.19,damage:.95,shield:105,ability:"Ghost field",description:"Rapid Bird-of-Prey scout with a temporary invulnerable cloak and energy refill.",cooldown:15},
 {id:"beta",name:"Beta",role:"Control / defense",color:"#79a9f8",hp:105,speed:1,damage:1,shield:125,ability:"Stasis field",description:"Disrupts nearby enemy projectiles and stuns nearby hostile fighters.",cooldown:14},
 {id:"gamma",name:"Gamma",role:"Assault / fusion",color:"#f4b06d",hp:95,speed:1.05,damage:1.28,shield:90,ability:"Prism strike",description:"Heavy damage to nearby foes; replenishes one fusion charge.",cooldown:17},
 {id:"delta",name:"Delta",role:"Rescue / endurance",color:"#d79af6",hp:130,speed:.88,damage:1,shield:112,ability:"Emergency repair",description:"Restores hull and shields with a brief defensive barrier.",cooldown:18}
];
const difficulties={recruit:{name:"Recruit",damage:.65,enemyHP:.78,spawn:1.25,speed:.85,mult:.8},veteran:{name:"Veteran",damage:1,enemyHP:1,spawn:1,speed:1,mult:1},legend:{name:"Legend",damage:1.32,enemyHP:1.27,spawn:.77,speed:1.14,mult:1.5}};
const badges=[{id:"first",label:"First flight",desc:"Clear any mission"},{id:"ghost",label:"Shadow pilot",desc:"Clear cloaked approach"},{id:"rescue",label:"Liberator",desc:"Clear colony liberation"},{id:"ace",label:"Ace",desc:"Reach 2,500 sortie points"},{id:"guardian",label:"Guardian breaker",desc:"Clear Deathstar reckoning"},{id:"honor",label:"Blood honor",desc:"Clear the full campaign"}];
const defaults=()=>({version:1,cleared:[],best:0,wing:"alpha",difficulty:"veteran",fx:"full",touch:"auto",volume:45,music:true,effects:true,sfxVolume:75,badges:[],last:0,legacyCleared:[],extraction:null,finalResult:null});
const validClears=raw=>Array.isArray(raw)?[...new Set(raw.filter(x=>Number.isInteger(x)&&x>=0&&x<stages.length))].sort((a,b)=>a-b):[];
function result(raw){if(!raw||typeof raw!=="object")return null;const number=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;return {score:Math.floor(number(raw.score,1e9)),time:number(raw.time,1e6),kills:Math.floor(number(raw.kills,1e6))};}
function sanitize(raw){
 const d=defaults();if(!raw||typeof raw!=="object")return d;
 const records=validClears(raw.cleared);
 // Preserve legacy skip-mode records privately, but only a consecutive prefix
 // counts toward the new strictly ordered campaign.
 for(let i=0;i<stages.length&&records.includes(i);i++)d.cleared.push(i);
 d.legacyCleared=validClears([...validClears(raw.legacyCleared),...records.filter(i=>!d.cleared.includes(i))]);
 d.best=Number.isFinite(raw.best)?Math.max(0,Math.floor(raw.best)):0;d.wing=wings.some(w=>w.id===raw.wing)?raw.wing:d.wing;d.difficulty=difficulties[raw.difficulty]?raw.difficulty:d.difficulty;d.fx=raw.fx==="reduced"?"reduced":"full";d.touch=["auto","on","off"].includes(raw.touch)?raw.touch:"auto";d.volume=Number.isFinite(raw.volume)?Math.min(100,Math.max(0,raw.volume)):45;d.music=raw.music!==false;d.effects=raw.effects!==false;d.sfxVolume=Number.isFinite(raw.sfxVolume)?Math.min(100,Math.max(0,raw.sfxVolume)):75;d.badges=Array.isArray(raw.badges)?raw.badges.filter(x=>badges.some(b=>b.id===x)):[];
 d.last=next(d)??stages.length-1;
 if(complete(d))d.finalResult=result(raw.finalResult);else if(next(d)===stages.length-1)d.extraction=result(raw.extraction);
 return d;
}
function next(save){for(let i=0;i<stages.length;i++)if(!save.cleared.includes(i))return i;return null;}
function complete(save){return next(save)===null;}
function unlocked(save,i){return Number.isInteger(i)&&i>=0&&i<stages.length&&i===next(save);}
function award(save,i,score,stats=null){
 if(!unlocked(save,i))return save;
 save.cleared.push(i);save.cleared.sort((a,b)=>a-b);save.best=Math.max(save.best,Math.floor(score));let get=id=>{if(!save.badges.includes(id))save.badges.push(id);};get("first");if(i===1)get("ghost");if(i===2)get("rescue");if(score>=2500)get("ace");if(i===7)get("guardian");
 if(complete(save)){get("honor");save.extraction=null;save.finalResult=result(stats||{score});}
 save.last=next(save)??stages.length-1;return save;
}
const api={stages,wings,difficulties,badges,defaults,sanitize,unlocked,next,complete,award}; if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.Campaign=api;
})(typeof window!=="undefined"?window:globalThis);
