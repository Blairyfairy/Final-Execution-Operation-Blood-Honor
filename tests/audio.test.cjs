const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const audioCode=fs.readFileSync(path.join(__dirname,"../src/audio.js"),"utf8");
let audios=[],sources=[],pending=[],clock=1000;
class Audio {
 constructor(src){this.src=src;this.paused=true;this.volume=1;this.currentTime=0;this.events={};audios.push(this);}
 addEventListener(k,fn){this.events[k]=fn;}
 play(){this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
}
class Context {
 constructor(){this.state="suspended";this.destination={};}
 resume(){this.state="running";return Promise.resolve();}
 createGain(){return {gain:{value:0},connect(){}};}
 createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},connect(){}};}
 createStereoPanner(){return {pan:{},connect(){}};}
 decodeAudioData(){return Promise.resolve({duration:6});}
 createBufferSource(){const src={playbackRate:{},connect(){},start(_when,offset){this.offset=offset;this.active=true;},stop(){this.active=false;this.onended?.();}};sources.push(src);return src;}
}
function setup(web=true){
 audios=[];sources=[];pending=[];
 const window={location:{protocol:web?"https:":"file:"},AudioContext:web?Context:undefined};
 const fsroot=path.join(__dirname,"..");
 const box={window,Audio,Date:{now:()=>clock},fetch:async file=>{assert.ok(fs.existsSync(path.join(fsroot,file)));return{ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}},console};
 vm.runInNewContext(audioCode,box);return window.FusionAudio;
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 let API=setup(),last,a=API.create({music:true,effects:true,volume:45,sfxVolume:75},s=>last=s);
 assert.equal(a.current().enabled,false);assert.equal(a.cue("blaster"),false);assert.equal(audios.length,0);
 a.setEnabled(true);await settle();assert.equal(last.enabled,true);assert.equal(last.loading,false);
 assert.equal(audios[0].src,"assets/fusion-underscore.mp3");assert.equal(audios[0].paused,false);
 assert.equal(a.cue("blaster"),true);assert.equal(a.cue("blaster"),false);assert.equal(sources.filter(s=>s.active).length,1);
 a.applySettings({effects:false});assert.equal(sources.some(s=>s.active),false);assert.equal(a.cue("pulse"),false);assert.equal(audios[0].paused,false);
 a.applySettings({effects:true,music:false});assert.equal(audios[0].paused,true);assert.equal(a.cue("pulse"),true);
 a.setEnabled(false);assert.equal(sources.some(s=>s.active),false);assert.equal(a.cue("detonation"),false);
 a.applySettings({music:true});assert.equal(audios[0].paused,true);
 a.setEnabled(true);await settle();a.setScene("playing",8);await settle();
 assert.equal(a.current().profile,"Final assault");assert.equal(audios.at(-1).src,"assets/battle-score.mp3");
 assert.equal(audios[0].paused,true);assert.equal(audios.at(-1).paused,false);
 a.setScene("playing",8,"missile");assert.equal(a.cue("missile"),true);
 assert.equal(sources.at(-1).active,true);
 a.setScene("paused",8,"missile");assert.equal(sources.some(s=>s.active),false);assert.equal(audios.at(-1).paused,true);assert.equal(a.cue("blaster"),false);
 assert.equal(a.cue("blaster",{preview:true}),true);
 a.setScene("playing",8,"missile");await settle();assert.equal(sources.some(s=>s.active),false);assert.equal(a.cue("missile",{offset:1.2}),true);assert.equal(sources.at(-1).offset,1.2);
 a.setScene("playing",8,"exploding");assert.equal(a.cue("detonation"),true);assert.equal(sources.filter(s=>s.active).length,1);
 a.setEnabled(false);assert.equal(sources.some(s=>s.active),false);assert.ok(audios.every(x=>x.paused));
 a.setEnabled(true);a.setEnabled(false);await settle();assert.ok(audios.every(x=>x.paused));assert.equal(a.current().enabled,false);
 a.setEnabled(true);await settle();a.applySettings({volume:0,sfxVolume:0});assert.ok(audios.every(x=>x.paused));assert.equal(a.cue("pulse"),false);
 a.applySettings({volume:40,sfxVolume:80});await settle();assert.equal(a.cue("pulse"),true);a.setHidden(true);assert.ok(audios.every(x=>x.paused));assert.equal(sources.some(s=>s.active),false);
 a.setHidden(false);await settle();a.setScene("playing",0);await settle();assert.equal(audios.at(-1).src,"assets/fusion-underscore.mp3");
 // Offline/direct-file media fallback and master mute still stop every active element.
 API=setup(false);a=API.create({music:false,effects:true,volume:50,sfxVolume:70});a.setEnabled(true);assert.equal(a.cue("blaster"),true);assert.equal(audios[0].src,"assets/sfx/blaster.mp3");assert.equal(audios[0].paused,false);a.setEnabled(false);assert.ok(audios.every(x=>x.paused));
 // Cue registry and installed asset coverage.
 assert.equal(Object.keys(API.FX).length,15);for(const name of Object.keys(API.FX))assert.ok(fs.statSync(path.join(__dirname,"../assets/sfx",name+".mp3")).size>1000);
 console.log("Audio mixer tests passed: master mute, independent music/effects, zero volume, rapid toggles, phase intensity, pause/resume, cinematic offsets, visibility and direct-file fallback.");
})().catch(e=>{console.error(e);process.exitCode=1});
