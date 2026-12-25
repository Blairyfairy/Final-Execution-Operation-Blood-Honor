/* Blood Honor: Fusion Command — dependency-free arcade engine */
(()=>{"use strict";
const C=window.Campaign,$=id=>document.getElementById(id),canvas=$("gameCanvas"),ctx=canvas.getContext("2d"),radar=$("radar").getContext("2d"),W=1000,H=620,TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),fmtTime=t=>{let s=Math.max(0,Math.floor(t));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")},esc=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const STORE="blood-honor-fusion-v1";
let save;try{save=C.sanitize(JSON.parse(localStorage.getItem(STORE)||"null"))}catch{save=C.defaults()}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(save));return true}catch{return false}}
let selected=C.next(save)??8,state="standby",g=null,keys=new Set(),pressed=new Set(),mouse={x:500,y:310,active:false,down:false},gamepad={},previousPad={},last=performance.now(),hudTick=0,toastTimer;
const stars=Array.from({length:235},()=>({x:rnd(0,W),y:rnd(0,H),r:rnd(.3,1.65),a:rnd(.15,.9),v:rnd(.7,10)}));
const planetCells=Array.from({length:150},()=>({a:rnd(0,TAU),r:rnd(0,1),w:rnd(.5,3),a2:rnd(.08,.28)}));
let audioWasLoading=false;
const audio=window.FusionAudio.create(save,updateAudioUI);
function updateAudioUI(status=audio.current()){
  const {enabled,paused,music,effects,loading,musicError,effectsUnavailable,profile}=status;
  for(const id of ["audioToggle","audioMaster"]){$(id).setAttribute("aria-pressed",String(enabled));$(id).textContent="Sound: "+(enabled?"ON":"OFF");}
  for(const [id,on] of [["musicToggle",music],["effectsToggle",effects]]){$(id).setAttribute("aria-pressed",String(on));$(id).textContent=on?"ON":"OFF";}
  $("volumeValue").textContent=save.volume+"%";$("sfxVolumeValue").textContent=save.sfxVolume+"%";
  $("audioProfile").textContent=profile;
  $("audioPreview").disabled=!enabled||!effects||save.sfxVolume===0||loading;
  const justReady=audioWasLoading&&!loading;audioWasLoading=loading;
  $("audioStatus").textContent=!enabled?"Sound is off — all music and effects muted.":loading?"Loading sound effects…":!music&&!effects?"Sound is on, but both channels are muted.":musicError?"Music could not start. Sound effects remain independent. Toggle sound off and on to try again.":effectsUnavailable?"Some effects could not play on this device.":paused?"Game paused. Music and gameplay effects are paused. Test effects below.":"Sound enabled · "+profile+" audio profile.";
  if(justReady&&enabled&&effects)resumeCinematic();
}
function sfx(name,options){return audio.cue(name,options);}
function spatial(x,gain=1){return {pan:clamp((x-W/2)/(W/2),-.85,.85),gain};}
function resumeCinematic(){
  const f=g?.finalStation;
  if(state!=="playing"||!f)return;
  if(f.phase==="missile")sfx("missile",{offset:f.missile?.elapsed||0});
  else if(f.phase==="exploding")sfx("detonation",{offset:f.elapsed});
}
function toggleAudio(){const on=!audio.current().enabled;audio.setEnabled(on);if(on){resumeCinematic();if(!g?.finalStation||!["missile","exploding"].includes(g.finalStation.phase))sfx("click",{preview:true});}}
function toast(s){$("toast").textContent=s;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,2700)}
function log(s){const li=document.createElement("li");li.textContent=(g?fmtTime(g.time):"00:00")+"  "+s;$("log").prepend(li);while($("log").children.length>12)$("log").lastElementChild.remove()}
function message(text,x,y,color="#f9cb99"){if(!g)return;g.texts.push({text,x,y,life:1.3,max:1.3,color})}
function parts(x,y,color,n=12,scale=1){if(!g)return;n=save.fx==="reduced"?Math.ceil(n/3):n;for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(22,180)*scale,l=rnd(.25,.8);g.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:l,max:l,color,r:rnd(1,3.5)*scale})}if(g.particles.length>600)g.particles.splice(0,g.particles.length-600)}
function shock(x,y,color,r=180){g.rings.push({x,y,r:5,max:r,life:.55,total:.55,color})}
function currentWing(){return C.wings.find(w=>w.id===save.wing)||C.wings[0]}
function updateTouch(){const on=save.touch==="on"||(save.touch==="auto"&&matchMedia("(pointer:coarse)").matches);$("touchControls").hidden=!on||state!=="playing"}
function refreshRecords(){const done=save.cleared.length;$("completionText").textContent=done+" / 9 cleared";$("completionBar").style.width=done/9*100+"%";$("recordCleared").textContent=done+"/9";$("recordBadges").textContent=save.badges.length+"/6";$("bestScore").textContent=save.best.toLocaleString();$("rank").textContent=done===9?"LEGEND":done>=7?"COMMANDER":done>=4?"VANGUARD":done>=1?"PILOT":"CADET";$("badgeList").innerHTML=C.badges.map(b=>'<span class="honor '+(save.badges.includes(b.id)?"earned":"")+'" title="'+esc(b.desc)+'"><span>◈</span>'+esc(b.label)+'</span>').join("");$("checkpointText").textContent=done===9?"Local record: campaign complete":save.extraction?"Deathstar destroyed · evacuation checkpoint saved":"Local record: "+done+" / 9 cleared · sequential progression";}
function refreshWings(){$("wingGrid").innerHTML=C.wings.map((w,i)=>'<button class="wing '+(w.id===save.wing?"active":"")+'" data-wing="'+w.id+'" style="--wing:'+w.color+';--wingbg:'+w.color+'25" '+((state==="playing"||state==="paused")?"disabled":"")+'><div class="wing-meta"><span>WING '+String(i+1).padStart(2,"0")+'</span><span>'+(w.id===save.wing?"SELECTED":"◈")+'</span></div><h3>'+w.name+'</h3><b>'+w.role+'</b><p>'+w.description+'</p><span class="ability">Q // '+w.ability.toUpperCase()+'</span></button>').join("");}
const terminal=()=>C.complete(save);
const committedStrike=()=>!!(g?.finalStation?.missileFired||save.extraction);
function refreshPhases(){
  $("phaseList").innerHTML=C.stages.map((s,i)=>{
    const cleared=save.cleared.includes(i),active=selected===i,ready=C.unlocked(save,i),clickable=ready&&active&&state==="standby";
    const status=cleared?"CLEARED":active&&state==="playing"?"LIVE":active&&state==="paused"?"PAUSED":ready?"READY":"LOCKED";
    return '<button class="phase '+(active?"selected ":"")+(cleared?"complete ":ready?"":"locked")+'" type="button" data-phase="'+i+'" '+(clickable?"":"disabled")+' aria-pressed="'+active+'" aria-label="Mission '+(i+1)+': '+esc(s.title)+' ('+status.toLowerCase()+')"><span class="num">'+String(i+1).padStart(2,"0")+'</span><span class="phase-state">'+(cleared?"✓":ready?(active&&state==="playing"?"●":"▶"):"▣")+'</span><span class="name">'+esc(s.short)+'</span><span class="phase-action">'+status+'</span></button>'
  }).join("");
}
function updateStatus(s){
 state=s;audio.setScene(s,selected,g?.finalStation?.phase||"");
 const done=terminal();
 $("gameStatus").textContent=done?"CAMPAIGN COMPLETE":({standby:"STANDBY",playing:"LIVE",paused:"PAUSED",victory:"CLEARED",defeat:"DOWN"})[s];
 $("gameHUD").hidden=s==="standby";$("pauseBtn").disabled=done||!(s==="playing"||s==="paused");$("pauseBtn").textContent=s==="paused"?"▶":"Ⅱ";
 $("launchBtn").disabled=done||s==="playing"||s==="paused";$("launchBtn").textContent=done?"Campaign complete":s==="victory"?"Next mission":s==="defeat"?"Retry mission":"Start mission";
 $("restartBtn").disabled=done||!g||s==="victory"||committedStrike();$("launchHero").disabled=done;
 refreshPhases();refreshWings();updateTouch();
}
function setOverlay(html){$("overlayContent").innerHTML=html;$("gameOverlay").hidden=false}
function startOverlay(){const s=C.stages[selected],w=currentWing();setOverlay('<div class="eyebrow">MISSION '+String(selected+1).padStart(2,"0")+' / 09</div><h2>'+esc(s.short)+'</h2><p>'+esc(s.brief)+'</p><div class="overlay-info"><span>'+w.name.toUpperCase()+' WING</span><span>'+C.difficulties[save.difficulty].name.toUpperCase()+'</span></div><div class="overlay-actions"><button class="primary" data-act="start">Begin sortie ↗</button><button class="ghost" data-act="manual">Controls</button></div>');}
function showMission(i){if(terminal()||!C.unlocked(save,i)||state==="playing"||state==="paused")return;selected=i;save.last=i;persist();g=null;const s=C.stages[i];$("phaseLabel").textContent="MISSION "+String(i+1).padStart(2,"0");$("stageTitle").textContent=s.short;$("objectiveTitle").textContent=s.goal;$("objectiveDesc").textContent=s.hint;$("log").replaceChildren();log("Standing by for "+s.short.toLowerCase()+".");updateStatus("standby");startOverlay();updateHUD();}
// Mission list is a progression indicator, not a level-skip menu.
function chooseMission(i){
 if(terminal()||state!=="standby"||i!==selected||!C.unlocked(save,i))return;
 startMission();
}
function setWing(id){if(state==="playing"||state==="paused")return;if(C.wings.some(w=>w.id===id)){save.wing=id;persist();refreshWings();if(state==="standby")startOverlay();toast(currentWing().name+" wing selected")}}
function pos(i,total,radX=350,radY=195){let a=-Math.PI/2+TAU*i/total;return {x:W/2+Math.cos(a)*radX,y:H/2+Math.sin(a)*radY}}
function objective(x,y,kind,n=0,hp=0){return{x,y,kind,n,hp,max:hp,r:kind==="stationCore"?36:kind==="node"?25:kind==="portal"?32:18,done:false,flash:0}}
function makeAllies(wing){
  return C.wings.filter(w=>w.id!==wing.id).map((w,i)=>({
    faction:"fleet",craft:"bird-of-prey",wing:w.id,name:w.name,color:w.color,
    x:W/2+[-66,66,0][i],y:H-100+[-48,-48,66][i],
    vx:0,vy:0,angle:-Math.PI/2,cloak:false,fire:1.2+i*.65,slot:i
  }));
}
function newGame(index){const stage=C.stages[index],wing=currentWing(),diff=C.difficulties[save.difficulty];return{index,stage,wing,diff,time:0,progress:0,score:0,combo:0,comboTime:0,kills:0,rescued:0,spawn:2.3,formationAngle:-Math.PI/2,allies:makeAllies(wing),ship:{faction:"fleet",craft:"bird-of-prey",x:W/2,y:H-100,vx:0,vy:0,angle:-Math.PI/2,hp:wing.hp,maxHp:wing.hp,shield:wing.shield,maxShield:wing.shield,energy:100,pulses:3,fire:0,wingCD:0,pulseCD:0,hit:0,damageTime:99,cloak:false,ghost:0},objects:[],enemies:[],bullets:[],enemyBullets:[],particles:[],rings:[],texts:[],drops:[],hazards:[],shake:0,rush:0,portal:false,finalStation:stage.kind==="escape"?{x:740,y:300,r:212,coreX:775,coreY:230,phase:"shielded",elapsed:0,fragments:[],embers:[],missile:null,missileFired:false,missileImpact:false}:null,elapsedLimit:stage.limit||0,finished:false}}
function buildObjectives(){
  const s=g.stage,count=s.kind==="escape"?s.count-2:s.kind==="breach"?s.count-1:s.count;
  for(let i=0;i<count;i++){
    if(s.kind==="boss")break;
    const p=pos(i,count),k=({collect:"supply",cloak:"gate",rescue:"rescue",nodes:"node",breach:"key",sequence:"sigil",escape:"rescue"})[s.kind];
    g.objects.push(objective(p.x,p.y,k,i+1,k==="node"?(g.index===5?115:72)*g.diff.enemyHP:0));
  }
  if(s.kind==="boss")g.enemies.push(makeEnemy("boss",W/2,H/2-30));
}
function startMission(){if(terminal()||!C.unlocked(save,selected)||!(state==="standby"||state==="defeat")||save.extraction)return;g=newGame(selected);buildObjectives();keys.clear();pressed.clear();mouse.down=false;$("log").replaceChildren();log("Sortie active: "+g.stage.short+".");log("Birds of Prey: "+g.wing.name+" command, three allied wings in formation.");log("Hostile contacts: Deathstar interceptor patrols.");log(g.stage.hint);$("gameOverlay").hidden=true;updateStatus("playing");updateHUD();canvas.focus({preventScroll:true});sfx(selected>=7?"boss":"gate");}
function restart(){if(!g||terminal()||committedStrike()||state==="victory"||!C.unlocked(save,selected))return;if(state==="playing"||state==="paused"){if(!window.confirm("Restart this sortie? Current sortie score will be lost."))return}g=null;updateStatus("standby");startMission()}
function pause(){if(state==="playing"){keys.clear();pressed.clear();mouse.down=false;updateStatus("paused");setOverlay('<div class="eyebrow">MISSION PAUSED</div><h2>Hold position</h2><p>Your ship and all enemies are frozen.</p><div class="overlay-actions"><button class="primary" data-act="resume">Resume ↗</button><button class="ghost" data-act="manual">Controls</button>'+(!committedStrike()?'<button class="ghost" data-act="quit">Return to briefing</button>':'')+'</div>')}else if(state==="paused"){keys.clear();pressed.clear();updateStatus("playing");$("gameOverlay").hidden=true;canvas.focus({preventScroll:true});resumeCinematic();}}
function quit(){if(terminal()||committedStrike()||!["paused","defeat"].includes(state)||!C.unlocked(save,selected))return;g=null;updateStatus("standby");showMission(selected)}
function score(n,x,y){if(!g)return;g.combo=g.comboTime>0?g.combo+1:1;g.comboTime=3.2;const value=Math.round(n*(1+Math.min(1.25,(g.combo-1)*.09))*g.diff.mult);g.score+=value;if(x!==undefined)message("+"+value,x,y);}
function endMission(win){if(!g||g.finished||terminal()||!C.unlocked(save,selected))return;if(win&&g.finalStation&&(g.finalStation.phase!=="destroyed"||!g.finalStation.missileImpact))return;g.finished=true;g.ship.cloak=false;keys.clear();pressed.clear();mouse.down=false;if(win){
  const bonus=Math.round((g.ship.hp/g.ship.maxHp*250+Math.max(0,500-g.time*3))*g.diff.mult);g.score+=bonus;
  C.award(save,selected,g.score,{score:g.score,time:g.time,kills:g.kills});const stored=persist();refreshRecords();
  const complete=save.cleared.length===C.stages.length;
  log(g.stage.intel+". "+(stored?"Checkpoint saved.":"Local save unavailable."));
  updateStatus("victory");sfx("victory");
  if(complete){finalVictoryOverlay();}
  else setOverlay('<div class="eyebrow">MISSION CLEARED</div><h2>Objective secured</h2><p>'+esc(g.stage.intel)+'. The next mission is now unlocked.</p><div class="overlay-info"><span>'+g.score.toLocaleString()+' SCORE</span><span>'+fmtTime(g.time)+' TIME</span><span>'+g.kills+' DEFEATED</span></div><div class="overlay-actions"><button class="primary" data-act="next">Next mission ↗</button></div>');
}
else{log("Sortie failed. Retry available.");updateStatus("defeat");sfx("alert");setOverlay('<div class="eyebrow">SORTIE INCOMPLETE</div><h2>Fleet regroup</h2><p>'+(g.elapsedLimit&&g.time>=g.elapsedLimit?"The extraction window closed.":"Your ship lost all hull integrity.")+' Your campaign checkpoint is intact.</p><div class="overlay-info"><span>'+g.score.toLocaleString()+' SCORE</span><span>'+g.progress+' / '+g.stage.count+' OBJECTIVES</span></div><div class="overlay-actions"><button class="primary" data-act="retry">Retry sortie ↗</button><button class="ghost" data-act="quit">Briefing</button></div>')}
updateHUD();}
function finalVictoryOverlay(){
 const r=save.finalResult;
 const stats=r?'<span>'+r.score.toLocaleString()+' FINAL SCORE</span><span>'+fmtTime(r.time)+' FINAL TIME</span><span>'+r.kills+' DEFEATED</span>':'<span>'+save.best.toLocaleString()+' BEST SCORE</span>';
 setOverlay('<div class="eyebrow">CAMPAIGN COMPLETE · 09 / 09</div><h2>Deathstar destroyed</h2><p>Blood honor achieved. The fusion missile destroyed the station and the fleet evacuated safely. All nine missions are complete. The campaign ends here.</p><div class="overlay-info">'+stats+'</div><div class="campaign-end">FINAL VICTORY · NO FURTHER MISSIONS</div>');
}
function nextMission(){
 if(terminal()||state!=="victory"||selected>=8||C.next(save)!==selected+1)return;
 const i=selected+1;g=null;updateStatus("standby");showMission(i);startMission();
}
// Restore the existing final arena, never a new map, when reloading a saved
// extraction checkpoint or the completed campaign.
function restoreFinal(){
 selected=8;g=newGame(8);buildObjectives();g.objects.forEach(o=>o.done=true);
 const f=g.finalStation;Object.assign(f,{phase:"destroyed",elapsed:8,missileFired:true,missileImpact:true});
 g.objects.push({...objective(f.coreX,f.coreY,"stationCore",5,100),done:true,hp:0});
 const done=terminal();g.objects.push({...objective(180,H/2,"portal",6),done});
 g.rescued=4;g.progress=done?6:5;g.portal=true;g.elapsedLimit=0;g.finished=done;
 const r=done?save.finalResult:save.extraction;if(r){g.score=r.score;g.time=r.time;g.kills=r.kills;}
 $("phaseLabel").textContent="MISSION 09";$("stageTitle").textContent=C.stages[8].short;
 $("log").replaceChildren();log("DEATHSTAR DESTROYED. "+(done?"Campaign complete.":"Evacuation checkpoint restored."));
 updateStatus(done?"victory":"paused");updateHUD();
 if(done)finalVictoryOverlay();
 else setOverlay('<div class="eyebrow">EVACUATION CHECKPOINT</div><h2>Deathstar destroyed</h2><p>The station is gone. Resume in the same arena and fly through the jump gate to finish the campaign.</p><div class="overlay-actions"><button class="primary" data-act="resume">Resume evacuation ↗</button></div>');
}
function makeEnemy(type,x,y){const data={scout:[22,95,16,1.9],hunter:[38,128,19,1.55],heavy:[78,62,23,2.45],boss:[900,0,68,.75]}[type];if(x===undefined){let s=Math.floor(rnd(0,4));x=s===0?25:s===1?W-25:rnd(50,W-50);y=s===2?25:s===3?H-25:rnd(60,H-60)}const hp=data[0]*g.diff.enemyHP;return{type,faction:"station",craft:({scout:"station-interceptor",hunter:"station-pursuit",heavy:"station-bomber",boss:"station-guardian"})[type],x,y,hp,max:hp,speed:data[1]*g.diff.speed,r:data[2],cool:rnd(.4,1.6),interval:data[3],angle:0,flash:0,stun:0,t:0,phase:0,dead:false}}
function hitEnemy(e,damage){if(e.dead||e.faction!=="station")return;if(e.type==="boss"&&Math.floor(g.time/6)%3===2)damage*=.42;e.hp-=damage;e.flash=.11;if(e.hp<=0){e.dead=true;sfx("explosion",spatial(e.x,e.type==="boss"?1.35:.88));parts(e.x,e.y,e.type==="boss"?"#ffba76":"#ff7768",e.type==="boss"?80:18,e.type==="boss"?2.5:1);shock(e.x,e.y,"#ff955a",e.type==="boss"?470:55);score(e.type==="boss"?1300:110,e.x,e.y);g.kills++;if(e.type==="boss"){g.progress=1;log("Guardian defeated.");}else if(Math.random()<.27)g.drops.push({x:e.x,y:e.y,r:10,kind:Math.random()<.5?"repair":"energy",life:10});}}
function hitNode(o,damage){if(o.kind==="stationCore"){hitStation(o,damage);return}if(o.done)return;o.hp-=damage;o.flash=.12;if(o.hp<=0){o.done=true;g.progress++;sfx("explosion",spatial(o.x,.8));parts(o.x,o.y,"#ffdd91",24,1.4);shock(o.x,o.y,"#f9b76d",85);score(350,o.x,o.y);log("Guardian node "+g.progress+"/"+g.stage.count+" defeated.");}}
/* Imaginary mission-specific payload. The final station can only be destroyed
   by the scripted fantasy missile after the rescue objective is complete. */
const DETONATION_SECONDS=5.25, MISSILE_FLIGHT_SECONDS=2.1;
function exposeStation(){
  const f=g.finalStation;if(!f||f.phase!=="shielded"||g.rescued<4)return;
  f.phase="exposed";audio.setScene(state,g.index,f.phase);sfx("alert");
  g.objects.push(objective(f.coreX,f.coreY,"stationCore",5,100));
  log("All four rescue pods recovered. CHINA SYNDROME FUSION MISSILE ARMED.");
  shock(f.coreX,f.coreY,"#ffda8c",110);updateHUD();
}
function hitStation(o,_damage){
  const f=g.finalStation;if(!f||f.phase!=="exposed"||o.done)return;
  if(o.flash<=0){o.flash=.85;message("FUSION MISSILE REQUIRED",o.x,o.y-35,"#ffd38c");}
}
function launchFinalMissile(){
  const f=g?.finalStation;
  if(!g||state!=="playing"||!f||f.phase!=="exposed"||f.missileFired||g.rescued<4)return false;
  const p=g.ship;f.missileFired=true;$("restartBtn").disabled=true;f.phase="missile";f.elapsed=0;audio.setScene(state,g.index,f.phase);sfx("missile");
  f.missile={x:p.x,y:p.y,startX:p.x,startY:p.y,endX:f.coreX,endY:f.coreY,elapsed:0,angle:angle(p,{x:f.coreX,y:f.coreY}),trail:[]};
  g.enemies=[];g.enemyBullets=[];g.bullets=[];g.hazards=[];g.texts=[];g.shake=0;
  p.cloak=false;g.allies.forEach(a=>a.cloak=false);
  keys.clear();pressed.clear();mouse.down=false;
  log("CHINA SYNDROME FUSION MISSILE LAUNCHED.");
  canvas.focus({preventScroll:true});canvas.scrollIntoView?.({behavior:save.fx==="reduced"?"auto":"smooth",block:"center"});
  updateHUD();return true;
}
function advanceMissile(dt){
  const f=g.finalStation,m=f.missile;
  const px=m.x,py=m.y;m.elapsed=Math.min(MISSILE_FLIGHT_SECONDS,m.elapsed+dt);
  const q=m.elapsed/MISSILE_FLIGHT_SECONDS;
  // Purely cinematic arcade interpolation, not a physical or real-world flight model.
  m.x=m.startX+(m.endX-m.startX)*q;
  m.y=m.startY+(m.endY-m.startY)*q-Math.sin(q*Math.PI)*Math.min(90,Math.abs(m.endX-m.startX)*.18+24);
  m.angle=Math.atan2(m.y-py,m.x-px);
  m.trail.push({x:px,y:py});if(m.trail.length>55)m.trail.shift();
  if(q<1)return;
  beginDetonation();
}
function beginDetonation(){
  const f=g.finalStation,o=g.objects.find(o=>o.kind==="stationCore"&&!o.done);
  if(!f||f.phase!=="missile"||!f.missileFired||!o)return;
  o.hp=0;o.done=true;g.progress++;score(1600,o.x,o.y);
  f.missileImpact=true;f.phase="exploding";f.elapsed=0;audio.setScene(state,g.index,f.phase);sfx("detonation");
  // Build irregular interlocking hull panels: the intact sphere visibly fractures
  // into moving pieces instead of simply fading away.
  const bands=save.fx==="reduced"?[0,94,f.r]:[0,73,145,f.r];
  for(let band=0;band<bands.length-1;band++){
    const inner=bands[band],outer=bands[band+1],n=save.fx==="reduced"?10:7+band*5;
    const offset=band*.21;
    for(let i=0;i<n;i++){
      const a0=i*TAU/n+offset,a1=(i+1)*TAU/n+offset,a=(a0+a1)/2,mid=(inner+outer)/2;
      const cx=Math.cos(a)*mid,cy=Math.sin(a)*mid;
      const points=[[Math.cos(a0)*inner-cx,Math.sin(a0)*inner-cy],[Math.cos(a0)*outer-cx,Math.sin(a0)*outer-cy],[Math.cos(a)*outer-cx,Math.sin(a)*outer-cy],[Math.cos(a1)*outer-cx,Math.sin(a1)*outer-cy],[Math.cos(a1)*inner-cx,Math.sin(a1)*inner-cy]];
      f.fragments.push({a,cx,cy,points,speed:rnd(46,135)+band*11,spin:rnd(-.95,.95),tone:(i+band)%4});
    }
  }
  const count=save.fx==="reduced"?65:210;
  for(let i=0;i<count;i++){const a=rnd(0,TAU);f.embers.push({a,speed:rnd(48,255),radius:rnd(0,f.r*.82),size:rnd(1,5.5),life:rnd(1.7,6.1),color:i%3===0?"#fff1bc":i%3===1?"#ff853b":"#f4c278"});}
  g.enemies=[];g.enemyBullets=[];g.bullets=[];g.hazards=[];g.texts=[];g.rings=[];g.particles=[];g.shake=0;
  keys.clear();pressed.clear();mouse.down=false;
  log("FUSION MISSILE IMPACT CONFIRMED. Watch the entire Deathstar break apart.");
  updateHUD();
}
function advanceDetonation(dt){
  const f=g.finalStation;f.elapsed+=dt;
  if(f.elapsed<DETONATION_SECONDS)return;
  f.phase="destroyed";g.portal=true;g.elapsedLimit=0;audio.setScene(state,g.index,f.phase);sfx("gate");
  g.objects.push(objective(180,H/2,"portal",6));
  log("DEATHSTAR DESTROYED BY FUSION MISSILE. Jump gate open; evacuate the fleet.");
  score(250,f.x,f.y);save.extraction={score:g.score,time:g.time,kills:g.kills};persist();refreshRecords();updateHUD();
}
function hurt(amount){const p=g.ship;if(p.ghost>0||p.hit>0)return;let damage=amount*g.diff.damage;if(p.cloak)damage*=.55;p.damageTime=0;p.hit=.20;sfx("impact",{gain:p.shield>0?.72:1.15,rate:p.shield>0?1.13:.80});let shield=Math.min(p.shield,damage);p.shield-=shield;p.hp-=damage-shield;g.shake=save.fx==="reduced"?0:7;parts(p.x,p.y,"#ff6b5c",6);if(p.hp<=0){p.hp=0;endMission(false)}}
function collect(o){const p=g.ship;if(o.done)return;if(o.kind==="gate"&&!p.cloak){if(o.flash<=0){message("CLOAK REQUIRED",o.x,o.y-30,"#8ae0ef");o.flash=1}return;}if(o.kind==="sigil"&&o.n!==g.progress+1){if(o.flash<=0){message("NEXT SIGIL: "+(g.progress+1),o.x,o.y-27,"#ff9878");o.flash=1;hurt(8);shock(o.x,o.y,"#ff927c",50)}return}o.done=true;g.progress++;sfx(o.kind==="portal"?"gate":"pickup",{gain:o.kind==="rescue"?1:.78});if(o.kind==="rescue")g.rescued++;score(o.kind==="portal"?500:250,o.x,o.y);parts(o.x,o.y,o.kind==="rescue"||o.kind==="gate"?"#7ee7eb":"#ffd190",20);shock(o.x,o.y,"#93e6c7",75);p.energy=Math.min(100,p.energy+14);p.shield=Math.min(p.maxShield,p.shield+8);log((o.kind==="rescue"?"Rescue pod secured":o.kind==="portal"?"Jump gate reached":o.kind==="gate"?"Spectral gate scanned":o.kind==="sigil"?"Sigil tuned":"Item recovered")+" ("+g.progress+"/"+g.stage.count+").");}
function areaDamage(r,damage,x,y){for(const e of g.enemies)if(!e.dead&&distance(e,{x,y})<=r+e.r)hitEnemy(e,damage);for(const o of g.objects)if((o.kind==="node"||o.kind==="stationCore")&&!o.done&&distance(o,{x,y})<=r+o.r)hitNode(o,damage)}
function pulse(){if(g?.finalStation?.phase==="exposed"){launchFinalMissile();return;}let p=g.ship;if(p.pulseCD>0||p.pulses<=0)return;p.pulses--;p.pulseCD=.75;sfx("pulse");areaDamage(190,78*pulseMultiplier(),p.x,p.y);g.enemyBullets=g.enemyBullets.filter(b=>distance(b,p)>210);shock(p.x,p.y,"#ffbb63",270);parts(p.x,p.y,"#ffc972",34,1.7);log("Fusion pulse released.");}
function pulseMultiplier(){return g.wing.id==="gamma"?1.25:1}
function wingPower(){let p=g.ship;if(p.wingCD>0)return;p.wingCD=g.wing.cooldown;let id=g.wing.id;sfx(id==="alpha"?"cloak":id==="delta"?"pickup":"pulse",{gain:1.1,rate:id==="gamma"?.82:id==="beta"?1.24:1});if(id==="alpha"){p.ghost=5;p.energy=100;shock(p.x,p.y,g.wing.color,130)}else if(id==="beta"){g.enemyBullets=g.enemyBullets.filter(b=>distance(b,p)>300);for(const e of g.enemies)if(distance(e,p)<300)e.stun=3.5;areaDamage(230,30,p.x,p.y);shock(p.x,p.y,g.wing.color,310)}else if(id==="gamma"){areaDamage(340,105,p.x,p.y);p.pulses=Math.min(5,p.pulses+1);shock(p.x,p.y,g.wing.color,340)}else{p.hp=Math.min(p.maxHp,p.hp+45);p.shield=p.maxShield;p.ghost=2.6;shock(p.x,p.y,g.wing.color,180)}parts(p.x,p.y,g.wing.color,30,1.5);log(g.wing.ability+" activated.");}
function nearestTarget(p){const core=g.finalStation?.phase==="exposed"&&g.objects.find(o=>o.kind==="stationCore"&&!o.done);if(core)return core;let candidates=g.enemies.filter(e=>!e.dead&&e.faction==="station").concat(g.objects.filter(o=>o.kind==="node"&&!o.done));return candidates.reduce((best,e)=>!best||distance(e,p)<distance(best,p)?e:best,null)}
function shoot(p,a){if(p.fire>0)return;p.fire=.16;sfx("blaster");let dmg=17*g.wing.damage;for(let spread of [-.045,.045])g.bullets.push({x:p.x+Math.cos(a)*19,y:p.y+Math.sin(a)*19,vx:Math.cos(a+spread)*710,vy:Math.sin(a+spread)*710,life:1.25,r:3,damage:dmg,owner:"player",faction:"fleet"});parts(p.x+Math.cos(a)*22,p.y+Math.sin(a)*22,"#ffd493",2)}
function enemyShot(e,a,speed=200,damage=12){if(e.faction!=="station")return;sfx("hostile",spatial(e.x,e.type==="boss"?1.2:.7));g.enemyBullets.push({faction:"station",x:e.x+Math.cos(a)*(e.r+3),y:e.y+Math.sin(a)*(e.r+3),vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:4.8,r:e.type==="boss"?5:4,damage})}
function updatePad(){let pads;try{pads=navigator.getGamepads?.()}catch{return}let p=pads&&Array.from(pads).find(Boolean);if(!p){gamepad={};previousPad={};return}let buttons=p.buttons.map(b=>b.pressed||b.value>.5);gamepad={x:Math.abs(p.axes[0])>.17?p.axes[0]:0,y:Math.abs(p.axes[1])>.17?p.axes[1]:0,ax:Math.abs(p.axes[2]||0)>.24?p.axes[2]:0,ay:Math.abs(p.axes[3]||0)>.24?p.axes[3]:0,fire:buttons[0]||buttons[7],boost:buttons[4],cloak:buttons[1],wing:buttons[2],pulse:buttons[3]};if(buttons[9]&&!previousPad[9])pause();if(gamepad.wing&&!previousPad[2])pressed.add("q");if(gamepad.pulse&&!previousPad[3])pressed.add("e");previousPad=buttons}
function held(...k){return k.some(x=>keys.has(x))}
/* Fleet formation is separate from hostile AI. Allies have no collision or damage path to the player. */
function updateAllies(dt){
  const p=g.ship, v=Math.hypot(p.vx,p.vy);
  if(v>22){const heading=Math.atan2(p.vy,p.vx);g.formationAngle+=Math.atan2(Math.sin(heading-g.formationAngle),Math.cos(heading-g.formationAngle))*Math.min(1,dt*3.5);}
  const f=g.formationAngle,cs=Math.cos(f),sn=Math.sin(f);
  const slots=[[-46,-67],[-46,67],[-85,0]];
  for(const a of g.allies){
    const [back,side]=slots[a.slot];
    const tx=clamp(p.x+cs*back-sn*side,30,W-30),ty=clamp(p.y+sn*back+cs*side,30,H-30);
    a.vx=(tx-a.x)*4;a.vy=(ty-a.y)*4;
    a.x=clamp(a.x+a.vx*dt,24,W-24);a.y=clamp(a.y+a.vy*dt,24,H-24);
    a.cloak=p.cloak;a.fire=Math.max(0,a.fire-dt);
    // No support fire during cloaked approaches, no shot may target a friendly,
    // and support fire cannot complete the player's puzzle or guardian objectives.
    const target=g.enemies.reduce((best,e)=>e.dead||e.faction!=="station"||e.type==="boss"||distance(a,e)>370?best:!best||distance(a,e)<distance(a,best)?e:best,null);
    a.angle=target&&!a.cloak?angle(a,target):f;
    if(target&&!a.cloak&&a.fire<=0){
      a.fire=2.0+a.slot*.32;sfx("blaster",{...spatial(a.x,.32),rate:1.25,channel:"allied-fire"});
      g.bullets.push({x:a.x+Math.cos(a.angle)*14,y:a.y+Math.sin(a.angle)*14,vx:Math.cos(a.angle)*560,vy:Math.sin(a.angle)*560,life:.8,r:2,damage:7,owner:"ally",faction:"fleet",color:"#a1edd2"});
      parts(a.x+Math.cos(a.angle)*14,a.y+Math.sin(a.angle)*14,"#b1f0d6",1);
    }
  }
}
function update(dt){if(!g||state!=="playing")return;if(g.finalStation?.phase==="missile"){advanceMissile(dt);return;}if(g.finalStation?.phase==="exploding"){advanceDetonation(dt);return;}if(g.finalStation?.phase==="destroyed")g.finalStation.elapsed+=dt;const p=g.ship,s=g.stage;g.time+=dt;g.comboTime-=dt;if(g.comboTime<=0)g.combo=0;if(g.shake>0)g.shake*=Math.exp(-8*dt);p.fire=Math.max(0,p.fire-dt);p.wingCD=Math.max(0,p.wingCD-dt);p.pulseCD=Math.max(0,p.pulseCD-dt);p.hit=Math.max(0,p.hit-dt);p.ghost=Math.max(0,p.ghost-dt);p.damageTime+=dt;
let dx=(held("d","arrowright")?1:0)-(held("a","arrowleft")?1:0)+(gamepad.x||0),dy=(held("s","arrowdown")?1:0)-(held("w","arrowup")?1:0)+(gamepad.y||0),mag=Math.hypot(dx,dy);if(mag>1){dx/=mag;dy/=mag}let boosting=(held("shift")||gamepad.boost)&&p.energy>4&&mag>.05;const wasCloaked=p.cloak;p.cloak=((held("c")||gamepad.cloak)&&p.energy>3)||p.ghost>0;if(p.cloak!==wasCloaked)sfx("cloak",{gain:p.cloak?1:.65,rate:p.cloak?1:1.35});if(boosting&&!p.boosting)sfx("boost");p.boosting=boosting;if(boosting||p.cloak&&p.ghost<=0)p.energy=Math.max(0,p.energy-dt*(boosting?27:0)-dt*(p.cloak&&p.ghost<=0?15:0));else p.energy=Math.min(100,p.energy+dt*18);if(p.damageTime>2.4)p.shield=Math.min(p.maxShield,p.shield+dt*11);let speed=225*g.wing.speed*(boosting?1.7:1)*(p.cloak?.9:1);p.vx+=(dx*speed-p.vx)*Math.min(1,dt*12);p.vy+=(dy*speed-p.vy)*Math.min(1,dt*12);p.x=clamp(p.x+p.vx*dt,22,W-22);p.y=clamp(p.y+p.vy*dt,26,H-26);
let fire=held("space")||mouse.down||gamepad.fire,target=nearestTarget(p),aim=Math.hypot(gamepad.ax||0,gamepad.ay||0)>.1?Math.atan2(gamepad.ay,gamepad.ax):mouse.active?angle(p,mouse):fire&&target?angle(p,target):mag>.05?Math.atan2(dy,dx):p.angle;p.angle=aim;if(fire)shoot(p,aim);if(pressed.has("q"))wingPower();if(pressed.has("e"))pulse();pressed.clear();if(["missile","exploding"].includes(g.finalStation?.phase))return;if(boosting&&Math.random()<.65)parts(p.x,p.y,g.wing.color,1,.8);updateAllies(dt);
g.spawn-=dt;if(g.spawn<=0&&(!g.finalStation||g.finalStation.phase!=="destroyed")){const cap=Math.min(18,5+g.index*1.3);if(g.enemies.filter(e=>e.type!=="boss"&&!e.dead).length<cap)g.enemies.push(makeEnemy(s.enemy));g.spawn=s.spawn*g.diff.spawn*rnd(.85,1.18)}
for(const o of g.objects){o.flash=Math.max(0,o.flash-dt);if(o.done||o.kind==="node"||o.kind==="stationCore")continue;if(distance(o,p)<o.r+14)collect(o);if(state!=="playing")return}
if(s.kind==="escape")exposeStation();
if(s.kind==="breach"&&g.progress===s.count-1&&!g.portal){g.portal=true;g.objects.push(objective(W/2,H/2,"portal"));sfx("gate");log("Jump portal active. Reach the illuminated gate.")}
for(const e of g.enemies){if(e.dead)continue;e.t+=dt;e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);if(e.stun>0)continue;let a=angle(e,p),d=distance(e,p);e.angle=a;if(e.type==="boss"){e.x=W/2+Math.sin(e.t*.55)*82;e.y=H/2-55+Math.cos(e.t*.48)*45;const prevPhase=e.phase;e.phase=e.hp/e.max<.35?2:e.hp/e.max<.68?1:0;if(prevPhase!==e.phase)sfx("boss");e.cool-=dt;if(e.cool<=0){const n=9+e.phase*3;for(let j=0;j<n;j++)enemyShot(e,j*TAU/n+e.t*.8,150+e.phase*34,14+e.phase*2);if(e.phase>0)for(let j=-1;j<=1;j++)enemyShot(e,a+j*.20,246,16);e.cool=e.interval*(1-e.phase*.14)}if(Math.floor(e.t/5)>Math.floor((e.t-dt)/5)){g.hazards.push({x:p.x,y:p.y,r:80+e.phase*15,t:0,hit:false});sfx("alert");log("Guardian hazard: evade warning ring!")}continue}
if(p.cloak){e.x+=Math.cos(e.t*.8+e.angle)*e.speed*.25*dt;e.y+=Math.sin(e.t*.8+e.angle)*e.speed*.25*dt;}else{let orbit=d<145?Math.PI/2:0;e.x+=Math.cos(a+orbit)*e.speed*dt;e.y+=Math.sin(a+orbit)*e.speed*dt;}e.x=clamp(e.x,15,W-15);e.y=clamp(e.y,15,H-15);e.cool-=dt;if(e.cool<=0&&d<580&&!p.cloak){enemyShot(e,a,200*g.diff.speed,e.type==="heavy"?18:11);if(e.type==="heavy"){enemyShot(e,a-.18,180,11);enemyShot(e,a+.18,180,11)}e.cool=e.interval*rnd(.8,1.25)}if(d<e.r+12)hurt(e.type==="heavy"?13:8);if(state!=="playing")return}
for(const b of g.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.x<0||b.x>W||b.y<0||b.y>H)b.life=0;if(b.life<=0)continue;let hit=false;for(const e of g.enemies){if(!e.dead&&e.faction==="station"&&!(b.owner==="ally"&&e.type==="boss")&&distance(e,b)<e.r+b.r){hitEnemy(e,b.damage);b.life=0;hit=true;break}}if(!hit&&b.owner!=="ally")for(const o of g.objects){if(!o.done&&(o.kind==="node"||o.kind==="stationCore")&&distance(o,b)<o.r+b.r){hitNode(o,b.damage);b.life=0;break}}}
if(["missile","exploding"].includes(g.finalStation?.phase))return;
for(const b of g.enemyBullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.x<0||b.x>W||b.y<0||b.y>H)b.life=0;if(b.life>0&&b.faction==="station"&&distance(p,b)<12+b.r){hurt(b.damage);b.life=0;if(state!=="playing")return}}
for(const h of g.hazards){h.t+=dt;if(h.t>=1.15&&!h.hit){h.hit=true;shock(h.x,h.y,"#f96762",h.r*1.25);if(distance(h,p)<h.r)hurt(33);if(state!=="playing")return}}
for(const d of g.drops){d.life-=dt;if(distance(d,p)<24){d.life=0;sfx("pickup");if(d.kind==="repair"){p.hp=Math.min(p.maxHp,p.hp+20);message("REPAIR +20",p.x,p.y,"#8fe5b8")}else{p.energy=Math.min(100,p.energy+35);p.pulses=Math.min(5,p.pulses+1);message("FUSION +1",p.x,p.y,"#ffc87d")}score(75);}}
for(const q of g.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.pow(.12,dt);q.vy*=Math.pow(.12,dt)}for(const r of g.rings){r.life-=dt;r.r=r.max*(1-r.life/r.total)}for(const t of g.texts){t.life-=dt;t.y-=26*dt}
g.enemies=g.enemies.filter(e=>!e.dead);g.bullets=g.bullets.filter(b=>b.life>0);g.enemyBullets=g.enemyBullets.filter(b=>b.life>0);g.particles=g.particles.filter(q=>q.life>0);g.rings=g.rings.filter(r=>r.life>0);g.texts=g.texts.filter(t=>t.life>0);g.drops=g.drops.filter(d=>d.life>0);g.hazards=g.hazards.filter(h=>h.t<1.6);
if(g.progress>=s.count){endMission(true);return}if(g.elapsedLimit&&g.time>=g.elapsedLimit)endMission(false);
}
function meter(id,value,max=100){$(id+"Value").textContent=Math.floor(clamp(value/max,0,1)*100)+"%";$(id+"Bar").style.width=clamp(value/max,0,1)*100+"%"}
function updateHUD(){const s=C.stages[selected],p=g?.ship,progress=g?.progress||0;let goal=progress+" / "+s.count;if(g&&s.kind==="boss"){const boss=g.enemies.find(e=>e.type==="boss");if(boss)goal=Math.max(0,Math.ceil(boss.hp/boss.max*100))+"% guardian";}const f=g?.finalStation;
$("missilePanel").hidden=selected!==8;
$("missileLaunch").disabled=!(f?.phase==="exposed"&&state==="playing");
$("missilePanel").classList.toggle("ready",f?.phase==="exposed"&&state==="playing");
$("pulseControlLabel").textContent=f?.phase==="exposed"?"launch fusion missile":"pulse";
const touchPulse=document.querySelector('[data-hold="e"]');
if(touchPulse){touchPulse.textContent=f?.phase==="exposed"?"MISSILE":"PULSE";touchPulse.setAttribute("aria-label",f?.phase==="exposed"?"Launch fusion missile":"Pulse");}
if(f){
  if(f.phase==="shielded"){$("objectiveTitle").textContent="Rescue allies";$("objectiveDesc").textContent="Collect the four cyan rescue pods to arm the fictional China Syndrome Fusion Missile.";goal=g.rescued+" / 4 rescued";$("missileStatus").textContent="PAYLOAD STANDBY — RESCUE ALLIES";}
  else if(f.phase==="exposed"){$("objectiveTitle").textContent="Launch fusion missile";$("objectiveDesc").textContent="Press E or click the launch button. Ordinary blasters cannot destroy the station.";goal="FUSION MISSILE READY";$("missileStatus").textContent="CHINA SYNDROME FUSION — ARMED";}
  else if(f.phase==="missile"){$("objectiveTitle").textContent="Missile in flight";$("objectiveDesc").textContent="Watch the fictional payload travel to the illuminated station target.";goal="MISSILE IN FLIGHT";$("missileStatus").textContent="FUSION MISSILE LAUNCHED";}
  else if(f.phase==="exploding"){$("objectiveTitle").textContent="Station detonation";$("objectiveDesc").textContent="Fusion missile impact confirmed. Watch the entire Deathstar break apart.";goal="DETONATION";$("missileStatus").textContent="FUSION MISSILE IMPACT CONFIRMED";}
  else{$("objectiveTitle").textContent=g.progress>=s.count?"Deathstar destroyed":"Evacuate the fleet";$("objectiveDesc").textContent=terminal()?"All nine missions are complete. The fleet is safe.":"The missile destroyed the station. Reach the green jump gate in this arena.";goal=g.progress>=s.count?"6 / 6 complete":"STATION DESTROYED";$("missileStatus").textContent="PAYLOAD CONFIRMED — STATION DESTROYED";}
}else{$("missileStatus").textContent="MISSION PAYLOAD STANDBY";}
$("objectiveProgress").textContent=goal;$("objectiveBar").style.width=(g&&s.kind==="boss"&&g.enemies.find(e=>e.type==="boss")?100*(1-g.enemies.find(e=>e.type==="boss").hp/g.enemies.find(e=>e.type==="boss").max):progress/s.count*100)+"%";$("hudStage").textContent=String(selected+1).padStart(2,"0")+" // "+s.short.toUpperCase();$("hudGoal").textContent=goal;$("hudClock").textContent=g?.elapsedLimit?fmtTime(g.elapsedLimit-g.time):fmtTime(g?.time||0);$("hudScore").textContent=String(g?.score||0).padStart(6,"0");$("hudCombo").textContent=p?(p.cloak?"◈ CLOAK ACTIVE":g.combo>1?"×"+g.combo+" COMBO":""):'';meter("hull",p?.hp??100,p?.maxHp??100);meter("shield",p?.shield??100,p?.maxShield??100);meter("energy",p?.energy??100);$("pulseValue").textContent=p?.pulses??3;$("wingValue").textContent=p&&p.wingCD>0?Math.ceil(p.wingCD)+"s":"READY";$("fleetStatus").textContent=g?("03 ALLIED WINGS · "+g.enemies.filter(e=>!e.dead).length+" HOSTILES"):"03 SUPPORT WINGS";drawRadar()}
function drawRadar(){const rw=216,rh=98;radar.clearRect(0,0,rw,rh);radar.fillStyle="#090f17";radar.fillRect(0,0,rw,rh);radar.strokeStyle="#1c3039";radar.lineWidth=1;for(let x=0;x<rw;x+=27){radar.beginPath();radar.moveTo(x,0);radar.lineTo(x,rh);radar.stroke()}for(let y=0;y<rh;y+=24.5){radar.beginPath();radar.moveTo(0,y);radar.lineTo(rw,y);radar.stroke()}if(!g)return;const dot=(o,c,r)=>{radar.fillStyle=c;radar.beginPath();radar.arc(o.x/W*rw,o.y/H*rh,r,0,TAU);radar.fill()};g.objects.forEach(o=>{if(!o.done)dot(o,(o.kind==="node"||o.kind==="stationCore")?"#f57763":"#e8d079",2.8)});g.enemies.forEach(e=>dot(e,"#ef645b",e.type==="boss"?5:2.5));g.allies.forEach(a=>dot(a,"#63d7a9",2.5));dot(g.ship,"#d0ffec",3.5);}
function circle(x,y,r,fill,stroke,width=1){ctx.beginPath();ctx.arc(x,y,r,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(x,y,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function glowCircle(x,y,r,c){let grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c);grad.addColorStop(1,"transparent");circle(x,y,r,grad)}
function background(t){ctx.fillStyle="#070811";ctx.fillRect(0,0,W,H);let grad=ctx.createRadialGradient(W*.67,H*.35,20,W*.67,H*.35,620);grad.addColorStop(0,"#2e151f");grad.addColorStop(.55,"#110d1d");grad.addColorStop(1,"#060811");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);for(let s of stars){const x=(s.x+t*s.v*.3)%W,y=(s.y+t*s.v*.12)%H;ctx.globalAlpha=s.a*(.7+.3*Math.sin(t*.7+s.x));ctx.fillStyle=s.r>1.25?"#f0cfc4":"#9aaacc";ctx.fillRect(x,y,s.r,s.r)}ctx.globalAlpha=1;
if(g?.finalStation){drawFinalStation(g.finalStation,t);}else{const px=W*.75,py=H*.41,pr=235;ctx.save();ctx.globalAlpha=.48;glowCircle(px,py,pr*1.39,"#9b39234d");let pg=ctx.createRadialGradient(px-pr*.45,py-pr*.55,10,px,py,pr);pg.addColorStop(0,"#494655");pg.addColorStop(.43,"#242b41");pg.addColorStop(.75,"#151b2c");pg.addColorStop(1,"#080914");circle(px,py,pr,pg,"#895447",1.5);ctx.save();ctx.beginPath();ctx.arc(px,py,pr,0,TAU);ctx.clip();for(let c of planetCells){const r=pr*Math.sqrt(c.r),x=px+Math.cos(c.a+t*.0015)*r,y=py+Math.sin(c.a+t*.0015)*r;ctx.globalAlpha=c.a2;line(x-3,y,x+7+c.w*2,y,"#bfb9c8",c.w*.5);line(x,y,x,y+c.w*2,"#7686aa",1)}ctx.globalAlpha=.28;for(let j=-3;j<=3;j++){ctx.beginPath();ctx.ellipse(px,py+j*43,pr,pr*.20,0,0,TAU);ctx.strokeStyle="#785c65";ctx.lineWidth=1.2;ctx.stroke()}ctx.restore();ctx.globalAlpha=.65;circle(px+38,py-73,52,"#131322","#bd6256",2);circle(px+38,py-73,39,null,"#6b4c50",1);glowCircle(px+38,py-73,68,"#d9583b50");ctx.restore();}
ctx.strokeStyle="#6d688011";ctx.lineWidth=1;for(let x=0;x<W;x+=80)line(x,0,x,H,"#8383a70d");for(let y=0;y<H;y+=80)line(0,y,W,y,"#8383a70d");for(let [x,y,sx,sy] of [[9,9,1,1],[W-9,9,-1,1],[9,H-9,1,-1],[W-9,H-9,-1,-1]]){line(x,y,x+sx*24,y,"#d3906e55",2);line(x,y,x,y+sy*24,"#d3906e55",2)}}
function drawFinalStation(f,t){
  const cinematic=f.phase==="exploding"||f.phase==="destroyed",pan=cinematic?clamp(f.elapsed/.72,0,1):0;
  const x=f.x+(W/2-f.x)*pan,y=f.y+(H/2-f.y)*pan,r=f.r;
  const coreX=f.coreX+x-f.x,coreY=f.coreY+y-f.y;
  ctx.save();
  if(!cinematic||f.phase==="exploding"&&f.elapsed<.62){
    glowCircle(x,y,r*1.35,f.phase==="shielded"?"#62575b30":"#df572559");
    const body=ctx.createRadialGradient(x-r*.42,y-r*.52,4,x,y,r);
    body.addColorStop(0,"#77727b");body.addColorStop(.4,"#414655");body.addColorStop(.78,"#222733");body.addColorStop(1,"#10141d");
    circle(x,y,r,body,"#b88c78",2);
    ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip();
    for(let j=-4;j<=4;j++){const dy=j*45;line(x-r,y+dy,x+r,y+dy,j===0?"#94766d":"#323a4a",j===0?5:1.5);for(let k=-5;k<=5;k++){const ox=k*39+(j%2)*20;line(x+ox,y+dy,x+ox,y+dy+43,"#99929e45",1);}}
    for(const c of planetCells){const rad=r*Math.sqrt(c.r),cx=x+Math.cos(c.a)*rad,cy=y+Math.sin(c.a)*rad;line(cx-3,cy,cx+c.w*3,cy,"#b6afba45",1);}
    ctx.restore();
    circle(coreX,coreY,60,"#191922","#88766d",2.4);circle(coreX,coreY,45,"#26202a","#c58f6d",2);
    for(let j=0;j<10;j++){const a=j*TAU/10;line(coreX+Math.cos(a)*15,coreY+Math.sin(a)*15,coreX+Math.cos(a)*43,coreY+Math.sin(a)*43,"#827267",1.5);}
    if(f.phase==="shielded"){
      circle(x,y,r+10,null,"#8fc1df60",2);ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillStyle="#b8d9e7";ctx.fillText("DEATHSTAR // SHIELDED",x,y+r+26);
    }else if(!cinematic){
      glowCircle(coreX,coreY,88,"#ff7d416f");
      ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillStyle="#ffbc85";ctx.fillText(f.phase==="missile"?"DEATHSTAR // INCOMING FUSION MISSILE":"DEATHSTAR // FUSION TARGET LOCKED",x,y+r+26);
    }else{
      // Impact spreads across the still-visible full hull before it splits into panels.
      const q=clamp(f.elapsed/.62,0,1);ctx.globalAlpha=.5+q*.4;
      glowCircle(coreX,coreY,60+200*q,"#ffdc85d0");
      for(let j=0;j<11;j++){let a=j*TAU/11,px=x+Math.cos(a)*35,py=y+Math.sin(a)*35;
        const midX=x+Math.cos(a+.10)*105,midY=y+Math.sin(a+.10)*105;
        line(px,py,midX,midY,"#ffbd75",2+q*3);line(midX,midY,x+Math.cos(a-.05)*r*.98,y+Math.sin(a-.05)*r*.98,"#ff854b",2+q*2);
      }
      ctx.globalAlpha=1;
    }
  }else{
    const e=f.elapsed,d=Math.max(0,e-.6);
    // Real visible moving hull plates. No solid circular station remains.
    for(const q of f.fragments){
      const dist=q.speed*d,dx=Math.cos(q.a)*dist,dy=Math.sin(q.a)*dist,fade=clamp(1-(d-1.15)/4.3,0,1);
      if(fade<=0)continue;
      ctx.save();ctx.translate(x+q.cx+dx,y+q.cy+dy);ctx.rotate(q.spin*d);
      ctx.globalAlpha=fade;shape(q.points,["#71666b","#444754","#67504c","#3d3b47"][q.tone],d<1.9?"#ffad6e":"#a67c64",1.8);
      if(d<2.8){ctx.globalAlpha=fade*.5;line(q.points[0][0],q.points[0][1],q.points[2][0],q.points[2][1],"#e2b78e",1.2);}
      ctx.restore();
    }
    // Layered, expanding fireballs and concentric energy waves keep the destruction legible.
    const fade=Math.max(0,1-d/4.45),expand=1-Math.exp(-d*3.4);
    if(fade>0){
      const fireR=44+r*1.25*expand;ctx.globalAlpha=fade*(save.fx==="reduced"?.55:.9);
      const fire=ctx.createRadialGradient(x,y,0,x,y,fireR);
      fire.addColorStop(0,"#fff7d6");fire.addColorStop(.16,"#ffdc72");fire.addColorStop(.42,"#fa7330");fire.addColorStop(.72,"#be3024");fire.addColorStop(1,"#7c172300");
      circle(x,y,fireR,fire);
      for(let j=0;j<(save.fx==="reduced"?4:10);j++){
        const a=j*TAU/10,offset=(j%3+1)*35*expand,localR=42+(j%4)*18+54*expand;
        const bx=x+Math.cos(a)*offset,by=y+Math.sin(a)*offset;
        const cloud=ctx.createRadialGradient(bx,by,0,bx,by,localR);
        cloud.addColorStop(0,"#fff3b8a5");cloud.addColorStop(.3,"#ffba60b5");cloud.addColorStop(.7,"#f65a2666");cloud.addColorStop(1,"#ec3b1900");circle(bx,by,localR,cloud);
      }
      ctx.globalAlpha=Math.max(0,1-d/3.8)*.85;
      circle(x,y,75+d*157,null,"#ffca84",5+3*fade);circle(x,y,48+d*122,null,"#ffefc5",2);circle(x,y,38+d*88,null,"#e67940",2);
    }
    for(const q of f.embers){const life=q.life-d;if(life<=0)continue;const dist=q.radius+q.speed*d;ctx.globalAlpha=Math.min(1,life/.95);circle(x+Math.cos(q.a)*dist,y+Math.sin(q.a)*dist,q.size*(.7+.3*Math.max(0,life/q.life)),q.color);}
    ctx.globalAlpha=1;
    if(f.phase==="destroyed")glowCircle(x,y,185,"#ae55232b");
  }
  ctx.restore();
}
/* A bright, readable, purely fictional on-screen projectile and trailing plasma. */
function drawFinalMissile(f){
  const m=f.missile;if(f.phase!=="missile"||!m)return;
  ctx.save();
  for(let i=1;i<m.trail.length;i++){const a=m.trail[i-1],b=m.trail[i],alpha=i/m.trail.length;ctx.globalAlpha=alpha*.9;line(a.x,a.y,b.x,b.y,"#ffb04f",3+alpha*7);line(a.x,a.y,b.x,b.y,"#fff0ad",1+alpha*2);}
  ctx.globalAlpha=1;glowCircle(m.x,m.y,50,"#ffb14d80");ctx.translate(m.x,m.y);ctx.rotate(m.angle);
  shape([[-15,-5],[10,-5],[21,0],[10,5],[-15,5],[-20,0]],"#ffd18a","#fff4c6",2);
  shape([[-10,-5],[-21,-10],[-15,0],[-21,10],[-10,5]],"#db5d3c","#ffd5a0",1);
  shape([[-20,-4],[-44,-2],[-52,0],[-44,2],[-20,4]],"#ff9c48","#fff4b2",1);
  ctx.restore();
}
function shape(points,fill,stroke,width=1){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
/* Original winged fleet silhouette: elongated command prow and angular swept wings.
   The allied ships use the same airframe; the station's ships never use this drawing. */
function drawShip(p,t,ally=false){
  const color=p.color||g?.wing.color||"#75d7d4";
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);if(ally)ctx.scale(.73,.73);
  ctx.globalAlpha=p.cloak?.36:ally?.93:1;
  const thrust=7+Math.sin(t*18+p.x)*3+Math.min(12,Math.hypot(p.vx||0,p.vy||0)*.04);
  glowCircle(-19,0,30,color+"46");
  shape([[-17,-5],[-24-thrust,0],[-17,5]],"#9cf4ce",null);
  let wing=ctx.createLinearGradient(-15,-34,15,32);
  wing.addColorStop(0,"#263f3b");wing.addColorStop(.45,"#67887a");wing.addColorStop(.68,"#354b45");wing.addColorStop(1,"#2c302e");
  // Outboard wings taper back, never forming a hostile twin-panel frame.
  shape([[9,-6],[-6,-16],[-15,-34],[-33,-29],[-23,-10],[-16,-4]],wing,"#e3b779",1.5);
  shape([[9,6],[-6,16],[-15,34],[-33,29],[-23,10],[-16,4]],wing,"#e3b779",1.5);
  shape([[-6,-14],[-15,-30],[-28,-27],[-16,-11]],"#253e3a","#6d9e84",1);
  shape([[-6,14],[-15,30],[-28,27],[-16,11]],"#253e3a","#6d9e84",1);
  shape([[-22,-8],[-8,-11],[6,-6],[18,-6],[29,0],[18,6],[6,6],[-8,11],[-22,8]],"#637f71","#c4cfb3",1.6);
  shape([[6,-4],[19,-4],[25,0],[19,4],[6,4]],"#1f3635",color,1.1);
  line(10,0,21,0,"#ddf6d6",2.6);line(-28,-27,-18,-29,"#f0b861",2);line(-28,27,-18,29,"#f0b861",2);
  line(-18,-4,-8,-4,color,2);line(-18,4,-8,4,color,2);
  ctx.restore();
  if(!ally&&p.shield>0){ctx.globalAlpha=p.hit>0?.85:.11;circle(p.x,p.y,36,null,"#83d9f6",2);ctx.globalAlpha=1;}
  if(p.cloak||p.ghost>0)circle(p.x,p.y,(ally?24:37)+Math.sin(t*4)*3,null,color,1.2);
  // Friendly IFF identifies both lead and support wings, including pale wing colors.
  if(g){ctx.font=(ally?"9":"bold 10")+"px monospace";ctx.textAlign="center";ctx.fillStyle=ally?"#85dcb9":"#d1fff0";
    ctx.fillText(ally?p.name.toUpperCase():"LEAD · "+g.wing.name.toUpperCase(),p.x,p.y-(ally?27:40));
    ctx.fillStyle="#8fe1c1";ctx.fillRect(p.x-8,p.y+(ally?23:36),16,2);
  }
}
function drawObject(o,t){if(o.done)return;
  if(o.kind==="stationCore"){
    const ratio=clamp(o.hp/o.max,0,1),r=o.r+Math.sin(t*5)*2;
    glowCircle(o.x,o.y,90,"#ff804f66");
    circle(o.x,o.y,r,"#4c1824","#ffe0a0",3);circle(o.x,o.y,r*.7,o.flash>0?"#fff3d5":"#ff804b","#ffbc79",2);
    for(let i=0;i<4;i++){const a=i*TAU/4+t*.7;line(o.x+Math.cos(a)*(r+4),o.y+Math.sin(a)*(r+4),o.x+Math.cos(a)*(r+14),o.y+Math.sin(a)*(r+14),"#ffd887",3);}
    ctx.fillStyle="#21151d";ctx.fillRect(o.x-55,o.y-r-19,110,7);ctx.fillStyle="#ff9a59";ctx.fillRect(o.x-55,o.y-r-19,110*ratio,7);
    ctx.fillStyle="#fff0c4";ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillText("FUSION MISSILE LOCK",o.x,o.y+r+22);return;
  }const base=({supply:"#fbd18a",gate:"#83e7ed",rescue:"#7be3c5",node:"#ff7e6a",key:"#ffbf7b",sigil:"#df9efa",portal:"#8af0be"})[o.kind]||"#fff";let pulse=1+Math.sin(t*4+o.n)*.09,r=o.r*pulse,active=o.kind!=="sigil"||o.n===g.progress+1;ctx.save();ctx.translate(o.x,o.y);ctx.globalAlpha=active?1:.45;glowCircle(0,0,r*2.3,base+"42");ctx.lineWidth=2;
if(o.kind==="node"){ctx.rotate(t*.45+o.n);ctx.beginPath();for(let j=0;j<6;j++){let a=j*TAU/6;j?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r):ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fillStyle=o.flash>0?"#ffedc5":"#422235";ctx.fill();ctx.strokeStyle=base;ctx.stroke();circle(0,0,r*.55,"#f47959","#ffd09c",2);ctx.rotate(-t*.45-o.n);ctx.fillStyle="#1d161f";ctx.fillRect(-23,-37,46,4);ctx.fillStyle=base;ctx.fillRect(-23,-37,46*clamp(o.hp/o.max,0,1),4)}
else if(o.kind==="gate"||o.kind==="portal"){circle(0,0,r,null,base,2.5);circle(0,0,r*.72,null,base+"77",1);ctx.rotate(t*1.2);for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);line(r,0,r+7,0,base,3)}ctx.rotate(-t*1.2-Math.PI*2)}
else{ctx.rotate(o.kind==="sigil"?0:t*.65+o.n);ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.72,0);ctx.lineTo(0,r);ctx.lineTo(-r*.72,0);ctx.closePath();ctx.fillStyle=base+"32";ctx.fill();ctx.strokeStyle=base;ctx.stroke();if(o.kind==="rescue"){line(-7,0,7,0,base,3);line(0,-7,0,7,base,3)}else if(o.kind==="sigil"){ctx.font="bold 15px monospace";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=base;ctx.fillText(o.n,0,0)}else circle(0,0,4,base);}
ctx.restore();ctx.font="10px monospace";ctx.fillStyle=active?base:base+"88";ctx.textAlign="center";ctx.fillText(({supply:"SUPPLY",gate:"CLOAK",rescue:"RESCUE",node:"GUARDIAN",key:"KEY",sigil:active?"NEXT":"SIGIL",portal:"JUMP"})[o.kind],o.x,o.y+o.r+15)}
function drawEnemy(e,t){ctx.save();ctx.translate(e.x,e.y);if(e.type==="boss"){let r=e.r;glowCircle(0,0,140,"#e2463c52");let gd=ctx.createRadialGradient(-20,-20,3,0,0,r);gd.addColorStop(0,e.flash>0?"#ffe4af":"#ff8a64");gd.addColorStop(.38,"#a43d4b");gd.addColorStop(1,"#211829");circle(0,0,r,gd,"#ff8064",2.4);for(let j=0;j<3;j++){ctx.rotate(t*.22/(j+1));ctx.beginPath();ctx.ellipse(0,0,r+10+j*12,r*.64+j*10,0,0,TAU);ctx.strokeStyle=["#ff9a65b0","#df636a99","#6e5da999"][j];ctx.lineWidth=2;ctx.stroke()}circle(0,0,15,"#ffbc7e","#ffecd0",2);ctx.restore();ctx.fillStyle="#221823";ctx.fillRect(W/2-175,47,350,7);ctx.fillStyle="#ef735e";ctx.fillRect(W/2-175,47,350*clamp(e.hp/e.max,0,1),7);ctx.fillStyle="#f6cab0";ctx.textAlign="center";ctx.font="bold 10px monospace";ctx.fillText("DEATHSTAR GUARDIAN // FORM "+(e.phase+1),W/2,42);return}ctx.rotate(e.angle);const r=e.r,k=e.type==="heavy"?1.18:e.type==="hunter"?1.02:.84;
  ctx.scale(k,k);glowCircle(0,0,r*2.65,"#d43e4d45");
  // Original station interceptor family. Two block-like armor nacelles and a
  // short central cockpit; no swept wing, beak, or Bird-of-Prey silhouette.
  const heavy=e.type==="heavy",hunter=e.type==="hunter",len=heavy?17:hunter?19:14,span=heavy?19:hunter?17:15;
  const armor=e.flash>0?"#ffedc5":e.stun>0?"#556c95":"#525568";
  const edge=heavy?"#ff9b6e":"#ef7b79";
  line(0,-span,0,span,"#848995",5);
  for(const sign of [-1,1]){
    let y=sign*span;
    shape([[-len,y-5],[-len+4,y-9],[len-3,y-9],[len,y-5],[len,y+5],[len-3,y+9],[-len+4,y+9],[-len,y+5]],armor,edge,1.7);
    shape([[-len+4,y-5],[len-4,y-5],[len-4,y+5],[-len+4,y+5]],"#29303e","#777c8d",.8);
    for(let j=-1;j<=1;j++)line(j*6,y-5,j*6,y+5,"#8d94a5",.8);
    line(-len+2,y-3,-len+2,y+3,"#f98670",2);
  }
  shape([[-12,-7],[-4,-10],[8,-9],[13,-4],[13,4],[8,9],[-4,10],[-12,7]],armor,"#b7b9c9",1.6);
  shape([[1,-5],[9,-5],[12,0],[9,5],[1,5],[-2,0]],"#211923","#ff8575",1.6);
  circle(7,0,2.2,"#ffba99");
  if(heavy){shape([[-16,-6],[-11,-6],[-11,6],[-16,6]],"#353949","#e2a078",1);line(-16,0,-20,0,"#f78273",3);}
  ctx.restore();
  const mark=Math.max(19,r+7);line(e.x-mark,e.y-mark,e.x-mark+6,e.y-mark,"#ff766f",1.3);line(e.x-mark,e.y-mark,e.x-mark,e.y-mark+6,"#ff766f",1.3);
  line(e.x+mark,e.y-mark,e.x+mark-6,e.y-mark,"#ff766f",1.3);line(e.x+mark,e.y-mark,e.x+mark,e.y-mark+6,"#ff766f",1.3);
  if(e.hp<e.max){ctx.fillStyle="#30212a";ctx.fillRect(e.x-r,e.y-mark-6,r*2,3);ctx.fillStyle="#f57670";ctx.fillRect(e.x-r,e.y-mark-6,r*2*clamp(e.hp/e.max,0,1),3)}
}
function render(now){const t=now/1000;ctx.save();if(g?.shake>0){ctx.translate(rnd(-g.shake,g.shake),rnd(-g.shake,g.shake))}background(g?g.time:t);if(g?.finalStation&&["missile","exploding","destroyed"].includes(g.finalStation.phase)){
  const f=g.finalStation,flight=f.phase==="missile",det=f.phase==="exploding";
  ctx.fillStyle="#080b15b8";ctx.fillRect(0,55,W,58);
  ctx.textAlign="center";ctx.font="bold 22px monospace";ctx.fillStyle=det||flight?"#ffd197":"#a7efc9";
  ctx.fillText(flight?"CHINA SYNDROME FUSION MISSILE":det?(f.elapsed<.62?"FUSION MISSILE IMPACT":"DEATHSTAR BREAKING APART"):"DEATHSTAR DESTROYED",W/2,81);
  ctx.font="11px monospace";ctx.fillStyle="#f3dac3";
  ctx.fillText(flight?"FICTIONAL PAYLOAD IN FLIGHT":det?"FUSION STRIKE CONFIRMED":(terminal()?"FUSION MISSILE CONFIRMED · CAMPAIGN COMPLETE":"FUSION MISSILE CONFIRMED · JUMP GATE OPEN"),W/2,101);
}if(!g){drawShip({x:W*.26,y:H*.67,angle:-.15,vx:0,vy:0,shield:0,cloak:false,ghost:0},t);ctx.restore();return}
for(const h of g.hazards){let p=clamp(h.t/1.15,0,1);circle(h.x,h.y,h.r,"#d94d3422","#ff7768",1.5);circle(h.x,h.y,h.r*p,null,"#ffbb7f",2)}
for(const o of g.objects)drawObject(o,t);for(const d of g.drops){let color=d.kind==="repair"?"#8debb5":"#ffd17f";glowCircle(d.x,d.y,25,color+"60");circle(d.x,d.y,8,"#10232c",color,1.5);line(d.x-4,d.y,d.x+4,d.y,color,2);line(d.x,d.y-4,d.x,d.y+4,color,2)}for(const e of g.enemies)if(!e.dead)drawEnemy(e,t);
for(const b of g.bullets){line(b.x,b.y,b.x-b.vx*.035,b.y-b.vy*.035,b.owner==="ally"?"#a1edd2":g.wing.color,b.owner==="ally"?2:3);circle(b.x,b.y,b.owner==="ally"?1.6:2.1,"#ffffeb")}for(const b of g.enemyBullets){glowCircle(b.x,b.y,b.r*3,"#ff695e60");circle(b.x,b.y,b.r,"#ffab76","#fff1b1",1)}
for(const p of g.particles){ctx.globalAlpha=Math.max(0,p.life/p.max);circle(p.x,p.y,p.r,p.color)}ctx.globalAlpha=1;for(const r of g.rings){ctx.globalAlpha=Math.max(0,r.life/r.total);circle(r.x,r.y,r.r,null,r.color,2.5)}ctx.globalAlpha=1;
if(state!=="defeat"){for(const ally of g.allies)drawShip(ally,t,true);drawShip(g.ship,t);}if(g.finalStation)drawFinalMissile(g.finalStation);if(mouse.active&&state==="playing"){circle(mouse.x,mouse.y,10,null,"#f9cf945d",1);line(mouse.x-16,mouse.y,mouse.x-8,mouse.y,"#f9cf9488");line(mouse.x+8,mouse.y,mouse.x+16,mouse.y,"#f9cf9488")}
for(const p of g.texts){ctx.globalAlpha=Math.min(1,p.life/.35);ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillStyle=p.color;ctx.fillText(p.text,p.x,p.y-18)}ctx.globalAlpha=1;ctx.restore()}
function frame(now){let dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;updatePad();update(dt);render(now);hudTick+=dt;if(hudTick>.12){hudTick=0;audio.tick();updateHUD()}requestAnimationFrame(frame)}
function normKey(k){return k===" "?"space":k.toLowerCase()}
const controlKeys=new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","space","shift","c","q","e","p","escape"]);
window.addEventListener("keydown",e=>{let k=normKey(e.key);if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||document.querySelector("dialog[open]"))return;if(!controlKeys.has(k))return;if((state==="playing"||state==="paused")&&!(e.target instanceof HTMLButtonElement&&k==="space"))e.preventDefault();if(k==="p"||k==="escape"){if(!e.repeat)pause();return}if(state==="playing"&&!keys.has(k)){pressed.add(k);keys.add(k)}});
window.addEventListener("keyup",e=>keys.delete(normKey(e.key)));window.addEventListener("blur",()=>{if(state==="playing")pause()});document.addEventListener("visibilitychange",()=>{if(document.hidden&&state==="playing")pause();audio.setHidden(document.hidden)});
function mapMouse(e){let r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H),width=W*scale,height=H*scale;mouse.x=clamp((e.clientX-r.left-(r.width-width)/2)/scale,0,W);mouse.y=clamp((e.clientY-r.top-(r.height-height)/2)/scale,0,H);mouse.active=true}
canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"||mouse.down)mapMouse(e)});canvas.addEventListener("pointerdown",e=>{if(state==="playing"){mapMouse(e);mouse.down=true;canvas.setPointerCapture(e.pointerId);e.preventDefault()}});canvas.addEventListener("pointerup",()=>mouse.down=false);canvas.addEventListener("pointercancel",()=>mouse.down=false);canvas.addEventListener("pointerleave",()=>{if(!mouse.down)mouse.active=false});
for(const b of document.querySelectorAll("[data-hold]")){const k=b.dataset.hold;const down=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!keys.has(k))pressed.add(k);keys.add(k);b.classList.add("held");if(k==="space")mouse.active=false};const up=()=>{keys.delete(k);b.classList.remove("held")};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("lostpointercapture",up)}
$("phaseList").addEventListener("click",e=>{const b=e.target.closest("[data-phase]");if(b)chooseMission(Number(b.dataset.phase))});$("wingGrid").addEventListener("click",e=>{const b=e.target.closest("[data-wing]");if(b)setWing(b.dataset.wing)});
$("gameOverlay").addEventListener("click",e=>{const a=e.target.closest("[data-act]")?.dataset.act;if(a==="start")startMission();else if(a==="resume")pause();else if(a==="manual")openDialog("controlsDialog");else if(a==="quit")quit();else if(a==="next")nextMission();else if(a==="retry"&&state==="defeat"){restart()}});
function openDialog(id){if(state==="playing")pause();$(id).showModal()}document.querySelectorAll(".close-dialog").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
$("briefingBtn").onclick=$("artBtn").onclick=()=>openDialog("artDialog");$("settingsBtn").onclick=()=>openDialog("settingsDialog");$("controlsBtn").onclick=()=>openDialog("controlsDialog");$("pauseBtn").onclick=pause;$("missileLaunch").onclick=launchFinalMissile;$("restartBtn").onclick=restart;$("launchBtn").onclick=()=>state==="victory"?nextMission():startMission();$("launchHero").onclick=()=>{ $("operation").scrollIntoView({behavior:"smooth"});if(state==="standby")startMission()};
$("fullscreenBtn").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $("canvasWrap").requestFullscreen()}catch{toast("Fullscreen is unavailable in this browser.")}};
$("resetBtn").onclick=()=>{if(state==="playing"||state==="paused"){toast("Exit the current sortie before resetting.");return}if(confirm("Reset all campaign progress and records on this device?")){const preferences={wing:save.wing,difficulty:save.difficulty,fx:save.fx,touch:save.touch,volume:save.volume,music:save.music,effects:save.effects,sfxVolume:save.sfxVolume};save=Object.assign(C.defaults(),preferences);persist();g=null;selected=0;updateStatus("standby");refreshRecords();showMission(0);toast("Local campaign reset.")}};
$("difficulty").value=save.difficulty;$("fx").value=save.fx;$("touchMode").value=save.touch;$("volume").value=save.volume;$("sfxVolume").value=save.sfxVolume;$("difficulty").onchange=e=>{save.difficulty=e.target.value;persist();if(state==="standby")startOverlay()};$("fx").onchange=e=>{save.fx=e.target.value;persist()};$("touchMode").onchange=e=>{save.touch=e.target.value;persist();updateTouch()};$("volume").oninput=e=>{save.volume=Number(e.target.value);audio.applySettings({volume:save.volume});persist()};$("sfxVolume").oninput=e=>{save.sfxVolume=Number(e.target.value);audio.applySettings({sfxVolume:save.sfxVolume});persist()};$("audioToggle").onclick=$("audioMaster").onclick=toggleAudio;
$("musicToggle").onclick=()=>{save.music=!save.music;audio.applySettings({music:save.music});persist()};
$("effectsToggle").onclick=()=>{save.effects=!save.effects;audio.applySettings({effects:save.effects});if(save.effects)resumeCinematic();persist()};
$("audioPreview").onclick=()=>sfx("blaster",{preview:true,gain:1.5});
matchMedia("(pointer:coarse)").addEventListener?.("change",updateTouch);
refreshRecords();if(terminal()||save.extraction)restoreFinal();else showMission(selected);updateAudioUI();requestAnimationFrame(frame);
/* Read-only diagnostics for automated browser smoke checks, not a gameplay bypass. */
window.BloodHonor=Object.freeze({version:"1.7.0",audio:()=>audio.current(),snapshot:()=>({state,selected,campaignComplete:terminal(),progress:g?.progress||0,score:g?.score||0,time:g?.time||0,ship:g?{faction:g.ship.faction,craft:g.ship.craft,x:g.ship.x,y:g.ship.y,hp:g.ship.hp,shield:g.ship.shield,energy:g.ship.energy,pulses:g.ship.pulses,cloak:g.ship.cloak}:null,allies:g?g.allies.map(a=>({name:a.name,faction:a.faction,craft:a.craft,x:a.x,y:a.y,cloak:a.cloak})):[],enemies:g?g.enemies.map(e=>({faction:e.faction,craft:e.craft,type:e.type,x:e.x,y:e.y,hp:e.hp})):[],projectiles:g?{fleet:g.bullets.map(b=>({faction:b.faction,owner:b.owner,x:b.x,y:b.y})),station:g.enemyBullets.map(b=>({faction:b.faction,x:b.x,y:b.y}))}:null,finalStation:g?.finalStation?{phase:g.finalStation.phase,elapsed:g.finalStation.elapsed,fragmentCount:g.finalStation.fragments.length,missileFired:g.finalStation.missileFired,missileImpact:g.finalStation.missileImpact,missile:g.finalStation.missile?{x:g.finalStation.missile.x,y:g.finalStation.missile.y,elapsed:g.finalStation.missile.elapsed}:null,portal:g.portal}:null,objects:g?g.objects.map(o=>({x:o.x,y:o.y,kind:o.kind,done:o.done,n:o.n,hp:o.hp,max:o.max})):[],unlocked:C.stages.map((_,i)=>C.unlocked(save,i)),cleared:[...save.cleared]})});
})();
