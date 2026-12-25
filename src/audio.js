/* Original recorded/generated sound assets. No procedural sound synthesis.
   One master mute, independent channels, bounded low-latency cue playback. */
(function(root){
"use strict";
const FX={
 blaster:[.46,.13,5],hostile:[.24,.22,3],impact:[.48,.12,3],
 explosion:[.68,.16,4],cloak:[.56,.2,2],pulse:[.77,.24,2],
 pickup:[.59,.09,3],alert:[.57,.4,1],click:[.36,.10,1],
 gate:[.69,.25,1],missile:[.93,0,1],detonation:[.97,0,1],
 victory:[.77,0,1],boss:[.76,.6,1],boost:[.44,.22,2]
};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function create(settings,notify=()=>{}){
 let cfg={music:settings.music!==false,effects:settings.effects!==false,volume:settings.volume??45,sfxVolume:settings.sfxVolume??75};
 let enabled=false,paused=false,hidden=false,stage=0,mode="standby",cinematic="",music=null,track="",musicPlaying=false,musicError=false,attempt=0,musicPending=false,ctx=null,bus=null,limiter=null,loading=false,ready=false,unavailable=false,assets={},voices=[],last={},duckUntil=0,fallback={};
 const current=()=>({enabled,paused:paused||hidden,music:cfg.music,effects:cfg.effects,volume:cfg.volume,sfxVolume:cfg.sfxVolume,loading,musicError,effectsUnavailable:unavailable,profile:stage<3?"Patrol":stage<6?"Combat":stage<7?"Siege":stage<8?"Guardian":"Final assault"});
 const changed=()=>notify(current());
 const allowed=()=>enabled&&!paused&&!hidden;
 const effectsAllowed=()=>allowed()&&cfg.effects&&cfg.sfxVolume>0;
 const wantedTrack=()=>mode==="standby"||stage<3?"assets/fusion-underscore.mp3":"assets/battle-score.mp3";
 function stopVoice(v){try{v.src?.stop();v.el?.pause();if(v.el)v.el.currentTime=0;}catch{}voices=voices.filter(x=>x!==v);}
 function stopEffects(){for(const v of [...voices])stopVoice(v);last={};duckUntil=0;}
 function setMusicVolume(){if(!music)return;const base=mode==="standby"?.48:stage<3?.61:stage<6?.82:stage<7?.90:.98;const duck=cinematic==="missile"?.30:cinematic==="exploding"?.19:Date.now()<duckUntil?.50:1;music.volume=clamp(cfg.volume/100*base*duck,0,1);}
 function pauseMusic(){attempt++;musicPending=false;musicPlaying=false;if(music)music.pause();}
 function syncMusic(){
   if(!allowed()||!cfg.music||cfg.volume===0){pauseMusic();changed();return;}
   const next=wantedTrack();
   if(!music||next!==track){pauseMusic();track=next;musicError=false;const el=new Audio(next);music=el;el.loop=true;el.preload="auto";el.addEventListener("error",()=>{if(music===el){musicError=true;musicPlaying=false;musicPending=false;changed()}});}
   setMusicVolume();if(musicPlaying||musicPending)return;
   const token=++attempt,el=music;musicPending=true;
   try{Promise.resolve(el.play()).then(()=>{if(token!==attempt||el!==music||!allowed()||!cfg.music||cfg.volume===0){if(el!==music||!allowed()||!cfg.music||cfg.volume===0)el.pause();return;}musicPending=false;musicPlaying=true;musicError=false;changed();},()=>{if(token===attempt){musicPending=false;musicPlaying=false;musicError=true;changed();}});}catch{musicPending=false;musicError=true;changed();}
 }
 function setupEffects(){
   if(ready||loading){if(ctx?.state==="suspended")ctx.resume().catch(()=>{});return;}
   const AC=root.AudioContext||root.webkitAudioContext;
   if(!AC||typeof fetch!=="function"||root.location?.protocol==="file:"){ready=true;changed();return;}
   try{
     ctx=new AC();bus=ctx.createGain();limiter=ctx.createDynamicsCompressor();
     limiter.threshold.value=-13;limiter.knee.value=18;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.14;
     bus.connect(limiter);limiter.connect(ctx.destination);bus.gain.value=cfg.sfxVolume/100*.78;
     ctx.resume().catch(()=>{});
     loading=true;changed();
     Promise.all(Object.keys(FX).map(async name=>{try{const r=await fetch("assets/sfx/"+name+".mp3");if(!r.ok)throw Error("Audio fetch failed");assets[name]=await ctx.decodeAudioData(await r.arrayBuffer());}catch{ /* media-element fallback for an individual decode failure */ }})).then(()=>{ready=true;loading=false;changed();});
   }catch{ctx=null;ready=true;loading=false;changed();}
 }
 function applySettings(next){const prev=cfg;cfg={...cfg,...next};if(!cfg.effects||cfg.sfxVolume===0)stopEffects();if(bus)bus.gain.value=cfg.sfxVolume/100*.78;if(ctx&&enabled&&cfg.effects&&ctx.state==="suspended")ctx.resume().catch(()=>{});if(enabled&&cfg.effects)setupEffects();if(prev.volume!==cfg.volume||prev.music!==cfg.music)syncMusic();for(const v of voices)if(v.el)v.el.volume=clamp(v.gain*cfg.sfxVolume/100*.78,0,1);changed();}
 function setEnabled(on){enabled=!!on;if(!enabled){stopEffects();pauseMusic();changed();return;}musicError=false;unavailable=false;if(cfg.effects)setupEffects();syncMusic();changed();}
 function setScene(next,index=stage,phase=""){
   const wasPaused=paused,oldStage=stage,oldMode=mode;
   stage=index;mode=next;paused=next==="paused";cinematic=phase;
   if(paused||oldStage!==stage||oldMode!==mode){stopEffects();}
   if(wasPaused&&next==="playing"&&ctx?.state==="suspended")ctx.resume().catch(()=>{});
   syncMusic();changed();
 }
 function setHidden(value){hidden=!!value;if(hidden)stopEffects();syncMusic();changed();}
 function cue(name,options={}){
   if(!(options.preview?enabled&&!hidden&&cfg.effects&&cfg.sfxVolume>0:effectsAllowed())||!FX[name]||!ready)return false;
   const [base,gap,max]=FX[name],now=Date.now(),offset=options.offset||0,key=options.channel||name;
   if(gap&&now-(last[key]??-Infinity)<gap*1000)return false;
   const priority=["missile","detonation","victory","boss","gate"].includes(name);
   if(priority&&["missile","detonation"].includes(name))stopEffects();
   const same=voices.filter(v=>v.name===name);
   if(same.length>=max)stopVoice(same[0]);
   if(voices.length>=16){let v=voices.find(v=>!v.priority);if(!v)return false;stopVoice(v);}
   last[key]=now;
   const tier=stage<3?0:stage<6?1:stage<7?2:3;
   const weight=options.gain??1;
   const gain=clamp(base*weight*(priority?1:1+tier*.10),0,1);
   const rate=options.rate??((name==="blaster"||name==="hostile"||name==="explosion")?1-tier*.045:1);
   const v={name,priority,gain};voices.push(v);
   const remove=()=>{voices=voices.filter(x=>x!==v);};
   if(ctx&&assets[name]&&ctx.state==="running"){
     try{
       if(offset>=assets[name].duration){remove();return false;}
       const src=ctx.createBufferSource(),amp=ctx.createGain();src.buffer=assets[name];src.playbackRate.value=rate;amp.gain.value=gain;
       src.connect(amp);
       if(ctx.createStereoPanner&&Number.isFinite(options.pan)){const pan=ctx.createStereoPanner();pan.pan.value=clamp(options.pan,-.85,.85);amp.connect(pan);pan.connect(bus);}else amp.connect(bus);
       src.onended=remove;v.src=src;src.start(0,offset);
     }catch{remove();return false;}
   }else{
     // Media fallback also supports opening the repo directly using file://.
     try{
       const pool=fallback[name]||(fallback[name]=[]);
       let el=pool.find(el=>!voices.some(v=>v.el===el));
       if(!el){el=new Audio("assets/sfx/"+name+".mp3");el.preload="auto";pool.push(el);}
       el.onended=remove;el.onerror=()=>{remove();unavailable=true;changed();};v.el=el;el.playbackRate=rate;el.volume=clamp(gain*cfg.sfxVolume/100*.78,0,1);el.currentTime=offset;
       Promise.resolve(el.play()).catch(()=>{if(voices.includes(v)){remove();unavailable=true;changed();}});
     }catch{remove();return false;}
   }
   if(priority){duckUntil=now+(name==="detonation"?5500:name==="missile"?2200:1800);setMusicVolume();}
   return true;
 }
 function tick(){if(music&&allowed())setMusicVolume();}
 return {current,setEnabled,applySettings,setScene,setHidden,cue,tick,stopEffects};
}
const api={create,FX};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FusionAudio=api;
})(typeof window!=="undefined"?window:globalThis);
