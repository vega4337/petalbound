/* Logic checks using only Node built-ins. The drawing surface and media devices
   are stubs; visual checks and audible playback require a real browser. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const handlers = {}, storage = {};
const gradient = {addColorStop(){}};
const surface = new Proxy({}, {get(object,key){
  if(key==='createLinearGradient'||key==='createRadialGradient')return()=>gradient;
  if(!(key in object))object[key]=()=>{};
  return object[key];
}});
class Element {
  constructor(id){this.id=id;this.hidden=false;this.dataset={};this.style={};this.classList={add(){},remove(){},toggle(){}};}
  addEventListener(type,handler){handlers[this.id+':'+type]=handler;}
  getBoundingClientRect(){return{width:1280,height:720};}
  getContext(){return surface;}
  setAttribute(){}append(){}focus(){}remove(){}setPointerCapture(){}
}
class Param {
  setValueAtTime(v){assert(Number.isFinite(v));}
  exponentialRampToValueAtTime(v){assert(v>0&&Number.isFinite(v));}
  setTargetAtTime(v){assert(Number.isFinite(v));}
}
let notes=0;
class SoundNode {
  constructor(){this.gain=new Param();this.frequency=new Param();this.threshold={value:0};}
  connect(){}start(){notes++;}stop(){}
}
class AudioContext {
  constructor(){this.currentTime=0;this.state='running';this.destination={};}
  createGain(){return new SoundNode();}createOscillator(){return new SoundNode();}
  createDynamicsCompressor(){return new SoundNode();}createBiquadFilter(){return new SoundNode();}
}
class Media {
  constructor(){this.paused=true;this.volume=0;}
  play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}addEventListener(){}
}
const elements=new Map();
const element=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
const touch=['left','right','jump','dash'].map(k=>{const e=element('touch-'+k);e.dataset.control=k;return e;});
const sandbox={
  console,Math,Date,Set,Map,Number,btoa,atob,Audio:Media,
  window:{AudioContext,devicePixelRatio:1,addEventListener:(type,fn)=>handlers['window:'+type]=fn},
  document:{hidden:false,getElementById:element,querySelectorAll:()=>touch,createElement:()=>new Element(),createTextNode:()=>new Element(),addEventListener(){}},
  localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},
  navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),
  performance:{now:()=>0},requestAnimationFrame(){},setInterval(){},setTimeout(){}
};
sandbox.window.PetalAssets={images:{},failures:[],music:['meadow','clouds','desert','twilight'].map(n=>`assets/audio/${n}.wav`).concat('assets/audio/echo-grotto.mp3','assets/audio/raincaller.mp3'),ready:Promise.resolve()};
vm.createContext(sandbox);
for(const file of ['audio.js','art.js','grotto.js','campaign.js','orchard.js','courses.js','rainforest.js'])vm.runInContext(fs.readFileSync(path.join(root,'src',file),'utf8'),sandbox);
const source=fs.readFileSync(path.join(root,'src/game.js'),'utf8').replace(/\}\)\(\);\s*$/,
  'globalThis.test={game,input,World,start,update,render,collect,hitBlock,hurt,die,togglePause,saveStory,resumeStory,readSavedStory,reloadCheckpoint(){savedStory=readSavedStory();resumeStory();},makeKeeper,updateDeluxe,audio,enterOrchard,placeAtWheel,garden,beginCourse};})();');
assert(source.includes('globalThis.test='),'Test export insertion failed');
vm.runInContext(source,sandbox);
const api=sandbox.test,g=api.game,keys=api.input;
function step(n=1){for(let i=0;i<n;i++)api.update(1/120);}
function reset(){api.start('story');step(5);g.player.invincible=0;}
reset();assert(g.player.grounded);
let base=g.player.y,apex=base;keys.jump=true;keys.buffer=.13;
for(let i=0;i<110;i++){step();apex=Math.min(apex,g.player.y);}
const height=base-apex;assert(height>125&&height<140);assert(g.player.grounded);
keys.jump=false;step(2);keys.jump=true;keys.buffer=.13;step(5);keys.jump=false;apex=base;
for(let i=0;i<100;i++){step();apex=Math.min(apex,g.player.y);}assert(base-apex<height*.8);
reset();g.player.x=380;keys.right=true;keys.jump=true;keys.buffer=.13;step(90);
assert(g.player.grounded&&g.player.y+g.player.h===464,'Opening platform reach');
reset();g.player.grounded=false;g.player.coyote=.05;g.player.y-=5;keys.buffer=.13;keys.jump=true;step();assert(g.player.vy<0,'Coyote jump');
reset();g.player.y=523;g.player.vy=100;g.player.grounded=false;keys.buffer=.13;keys.jump=true;step(20);assert(g.player.vy<0,'Buffered jump');
reset();const block=g.world.blocks.find(b=>b.type==='prize');g.player.x=block.x+8;g.player.y=block.y+46;g.player.vy=-300;step(2);assert(block.used,'Actual head collision');
const lotus=g.world.pickups.find(p=>p.type==='lotus');api.collect(lotus);assert(!g.player.big,'Growth waits for headroom');g.player.x=110;g.player.y=532;api.collect(lotus);assert(g.player.big&&g.player.h===68);
const brick=g.world.blocks.find(b=>b.type==='brick');api.hitBlock(brick,true);assert(brick.dead);
api.collect({x:110,y:500,type:'star'});assert(g.player.flight===25);g.player.grounded=false;g.player.coyote=0;keys.buffer=.13;keys.jump=true;step();assert(!g.player.airJump&&g.player.vy<0);
g.player.vy=500;step();assert(g.player.vy<=95);keys.dashPress=true;step();assert(g.player.dash>0);
g.player.invincible=0;api.hurt();assert(!g.player.big&&g.player.flight===0&&g.player.invincible>0);
reset();g.mode='endless';
for(let i=0;i<1000;i++){g.checkpoint=Math.floor(i*960/4800)*4800;g.world.stream(i*960,g.checkpoint);}
assert(g.world.chunks.size<12,'Bounded streamed memory');
const world=new api.World(45237);
for(let i=0;i<400;i++){
  world.generate(i);const c=world.chunks.get(i),floors=c.ground.slice().sort((a,b)=>a.x-b.x);
  assert(floors[0].x===i*960);assert(floors.at(-1).x+floors.at(-1).w===(i+1)*960);
  for(let j=1;j<floors.length;j++)assert(floors[j].x-floors[j-1].x-floors[j-1].w<=110);
}
reset();g.player.x=4920;step();assert(g.checkpoint===4800&&g.lives===4);api.die();step(160);assert(g.state==='PLAYING'&&g.player.x>=4800);
g.lives=1;api.die();step(160);assert(g.state==='GAMEOVER');
reset();g.checkpoint=4800;g.nextCheckpoint=9600;g.maxX=5000;g.score=4500;g.relics.add(0);api.saveStory();assert(api.readSavedStory().score===4500);
api.resumeStory();assert(g.player.x===4915&&g.relics.has(0)&&g.score===4500);
api.togglePause();let x=g.player.x;step(30);assert(g.state==='PAUSED'&&g.player.x===x);api.togglePause();assert(g.state==='PLAYING');
const event=code=>({code,repeat:false,preventDefault(){}});
handlers['window:keydown'](event('KeyD'));assert(keys.right);handlers['window:keyup'](event('KeyD'));assert(!keys.right);
handlers['touch-right:pointerdown']({pointerId:1,preventDefault(){}});handlers['touch-jump:pointerdown']({pointerId:2,preventDefault(){}});assert(keys.right&&keys.jump);
const slide=target=>{
  sandbox.document.elementFromPoint=()=>target&&{closest:()=>target};
  handlers['touch-right:pointermove']({pointerId:1,clientX:20,clientY:30});
};
slide(null);assert(keys.right&&keys.jump);
slide(element('touch-left'));assert(keys.left&&!keys.right&&keys.jump);
slide(element('touch-right'));assert(!keys.left&&keys.right&&keys.jump);
slide(element('touch-left'));
handlers['touch-jump:pointerup']({pointerId:2});assert(keys.left&&!keys.jump);
handlers['touch-right:pointercancel']({pointerId:1});assert(!keys.left&&!keys.right);
reset();g.checkpoint=38400;g.nextCheckpoint=43200;g.player.x=38800;g.maxX=38800;g.world.stream(38800,38400);g.boss=api.makeKeeper();g.boss.active=true;
assert(g.world.chunks.get(41).enemies.length===0,'Guardian arena is clear');
for(let i=0;i<5;i++){
  const b=g.boss;b.t=4;b.y=506;b.flash=0;b.shootClock=99;
  g.player.x=38400+720+Math.sin((4+1/120)*.7)*210;g.player.y=475;g.player.dash=.1;
  api.updateDeluxe(1/120,450);assert(b.hp===4-i);
}
assert(g.boss.defeated);g.player.x=39900;api.updateDeluxe(1/120,500);assert(g.state==='VICTORY');assert(!storage['petalbound-deluxe-story']);
api.start('endless');assert(g.mode==='endless'&&g.lives===3);g.checkpoint=33600;g.nextCheckpoint=38400;g.player.x=38520;step();assert(g.season===1);
for(const sound of ['jump','coin','stomp','bump','power','checkpoint','hurt','dash'])api.audio.fx(sound);assert(notes>15);
// The shortcut can be completed in small form using only move and jump.
reset();
g.player.x=1290;keys.right=true;
for(let i=0;i<160&&g.world!==g.cave;i++)step();
assert(g.cave&&g.world===g.cave,'Fall through the first meadow bridge');
const surfaceDistance=g.maxX;
keys.right=false;step(90);
api.render();
api.die();step(160);assert(g.world===g.cave&&g.lives===2&&g.player.x===100,'Underground retry');
const jumps=[315,500,915,1260,2010,2202,2397,3030,3220,3454,3890,4390,4860,5390,5860,6040,6230];
keys.right=true;
for(let i=0,j=0;i<3000&&g.world===g.cave;i++){
  // The approaching runner can see the dust, stop, and let the two long falls pass.
  keys.right=!g.cave.falls.some(stone=>stone.reach===270&&stone.state!=='spent'&&stone.x-g.player.x<172&&stone.x>g.player.x);
  if(j<jumps.length&&g.player.x>=jumps[j]&&g.player.grounded){
    keys.jump=true;keys.buffer=.13;j++;
  }
  step();
  if(g.deathTimer>0)throw new Error('Grotto route failed near '+Math.floor(g.player.x));
}
assert.equal(g.world,g.surface,'Climbed into the sunshaft');
assert.equal(g.cave.chimes,3,'All three crystals reachable with a basic jump');
assert(g.relics.has(0),'The bypassed surface petal is recoverable underground');
assert(surfaceDistance<1550&&g.maxX===4670&&g.checkpoint===0,'Return before the garden');
step(150);assert(g.checkpoint===4800&&api.readSavedStory().relics.includes(0),'Garden saves shortcut loot');
api.resumeStory();assert.equal(g.cave,null);assert.equal(g.world,g.surface);
reset();g.player.x=1300;keys.right=true;keys.jump=true;keys.buffer=.13;
for(let i=0;i<125;i++)step();
assert(g.player.x>1500&&g.world===g.surface,'Jump across the meadow without visiting');
g.player.x=1430;g.player.y=600;g.player.vy=150;step();
assert(g.world===g.cave&&g.cave.chimes===0);
const room=g.cave;
g.player.x=2135;g.player.y=532;step();
assert(g.player.vy < -800,'Blue vent gives a stronger lift than an ordinary jump');
g.player.x=1768;g.player.y=532;g.player.vy=0;g.player.vx=0;g.player.invincible=0;
keys.right=false;step(155);
assert(g.deathTimer>0,'Waiting under a loosened crystal costs a life');
step(170);
g.player.x=3985;g.player.y=532;step(10);
assert.equal(room.cart.state,'rolling');
api.togglePause();const hold=room.cart.x;step(60);
assert.equal(room.cart.x,hold,'Pausing freezes the rail ride');api.togglePause();
step(490);
assert.equal(room.respawn,3850);assert.equal(room.cart.state,'waiting','A missed signal returns the cart to the station');
assert.equal(g.player.x,3850,'Retry begins at the rail lantern');
g.player.x=6475;g.player.y=325-g.player.h;step();
assert(g.world===g.surface&&!g.relics.has(0),'Sunshaft is open without the crystals');
api.start('endless');g.player.x=1440;g.player.y=610;step();assert.equal(g.cave,null);
api.render();
// Start a new campaign with the normal input flags; follow the low routes,
// switching to the observatory balconies when the rising sand reaches them.
reset();
g.player.x=623;keys.dashPress=true;keys.right=true;step(12);
assert(g.world.pickups.some(item=>item.type==='bud'&&item.bloomTime>0));
assert.equal(g.player.dashCooldown,0,'A bloom readies the next dash immediately');
for(let i=0;i<62;i++){if(g.player.dashCooldown===0)keys.dashPress=true;step();}
assert.equal(g.world.pickups.filter(v=>v.type==='bud'&&v.bloomTime>0).length,3,'Opening three-bud chain works with tapped dash');
reset();
let elapsed=0, rooms=0, cracked=false;
while(rooms<4 && elapsed++<40000){
  const p=g.player,local=p.x-rooms*9600;
  keys.right=true;keys.jump=true;
  if(p.grounded)keys.buffer=.13;
  else if(rooms>0&&p.airJump&&p.vy>165)keys.buffer=.13;
  if(g.world.enemies.some(e=>!e.dead&&e.x>p.x-15&&e.x<p.x+100&&Math.abs(e.y-p.y)<70)&&p.dashCooldown<=0)keys.dashPress=true;
  if(rooms===1&&!p.grounded&&p.y>450&&p.vy>0&&p.dashCooldown<=0)keys.dashPress=true;
  if(rooms===2&&local>3630&&!g.roofOpen)keys.right=false;
  if(rooms===2&&g.roofOpen)cracked=true;
  step();
  if(g.state==='GAMEOVER')throw Error('Campaign route failed in realm '+rooms+' at '+local);
  if(g.state==='GARDEN'){
    api.render();assert.equal(g.checkpoint,(rooms+1)*9600);
    element('gardenLeave').onclick();rooms++;
  }
}
assert.equal(rooms,4,'All four authored routes lead to their garden gates');
assert(api.garden.river,'Guiding the orchard restored the meadow river');
assert(cracked,'The observatory roof opened during the traversal');
const checkpointBeforeReplay=storage['petalbound-deluxe-story'];
element('visitGarden').onclick();element('replay1').onclick();
assert.equal(g.player.x,9715);assert(g.replay);
api.collect({x:g.player.x,y:400,type:'relic',id:4});api.saveStory();
assert.equal(storage['petalbound-deluxe-story'],checkpointBeforeReplay,'Replay preserves the active journey');
assert(JSON.parse(storage['petalbound-garden']).petals.includes(4));
// The fox waits on the actual bank until there is a continuous low vine.
reset();g.player.x=1033;step(160);
assert(g.foxX<1105);keys.right=true;step(13);keys.dashPress=true;step(25);keys.right=false;step(200);
assert(g.vines.length>0 && g.foxX>1202,'Low dash makes a crossing for the fox');
step(620);assert.equal(g.vines.length,0,'Temporary paths expire');
reset();g.player.x=1013;keys.jump=true;keys.right=true;keys.buffer=.13;step(25);keys.dashPress=true;step(27);
const high=g.vines.at(-1);assert(high&&high.steps.some(v=>v.y<492),'The high dash grows a different path');
keys.right=false;step(10);g.player.x=high.steps[3].x;g.player.y=high.steps[3].y-g.player.h-25;g.player.vy=0;
step(32);assert(g.player.grounded&&g.player.y+g.player.h<507,'Can land on the high vine');
reset();g.checkpoint=4800;g.nextCheckpoint=9600;api.enterOrchard();api.saveStory();
assert(api.readSavedStory().inOrchard);api.resumeStory();assert.equal(g.world.kind,'orchard');
api.placeAtWheel();assert(g.atWheel);
step(10);const paddle=g.world.platforms.find(v=>v.type==='wheel');assert(paddle.y<600);
g.player.x=paddle.x+7;g.player.y=paddle.y-g.player.h;g.player.grounded=true;const wx=g.player.x,wy=g.player.y;step(8);
assert(Math.hypot(g.player.x-wx,g.player.y-wy)>1,'A turning paddle carries the rider');
api.placeAtWheel();let boarded=false;
for(let i=0;i<2400&&g.state==='PLAYING';i++){
  const p=g.player;
  if(!boarded&&p.x>1670&&p.grounded){keys.jump=true;keys.buffer=.13;}
  if(!boarded&&p.x<1760)keys.right=true;else keys.right=false;
  if(p.grounded&&p.y+p.h<565)boarded=true;
  if(boarded&&p.y+p.h<406){keys.right=p.x<1815;keys.jump=true;if(p.grounded)keys.buffer=.13;}
  step();
}
assert(boarded,'Can board the wheel from the riverbank on foot');
assert(g.state==='GARDEN'&&g.checkpoint===9600,'Raised flower ledge continues the story');
const courseApi=sandbox.window.PetalCourses, saved=storage['petalbound-deluxe-story'];
api.beginCourse([0,3,10],null);let lastSignal=-1;
for(let i=0;i<2200&&g.state==='PLAYING';i++){
  const p=g.player;keys.right=true;keys.jump=true;
  if(p.x<866){
    const cart=g.world.carts[0],signal=cart.signals.find(x=>x>p.x+35&&x>lastSignal);
    if(cart.moving&&p.grounded&&signal&&signal-p.x<cart.speed*.30+24){keys.buffer=.13;lastSignal=signal;}
  }else if(p.grounded)keys.buffer=.13;
  step();assert(g.deathTimer<=0,'Completed rail, moth and mirror segments using move and jump');
}
assert.equal(g.state,'COURSE');const link=storage['petalbound-race-best-03a'];
const ghost=courseApi.decode(link);assert(ghost&&ghost.frames.length>2);
assert.equal(courseApi.encode(ghost),link);assert.equal(courseApi.position(ghost,ghost.ticks).x,ghost.frames.at(-1).x);
assert.equal(courseApi.decode(link.slice(0,-2)),null);assert.equal(courseApi.decode(link.replace('03a','000')),null);
assert.equal(storage['petalbound-deluxe-story'],saved,'A race preserves the active checkpoint');
const recorder=new courseApi.Recorder({x:68,y:532,facing:1,grounded:true});
for(let i=0;i<18000;i++)recorder.tick({x:68+i*.15,y:532,facing:1,grounded:true});
const longRun=recorder.finish([1,4,9],{x:2792,y:532,facing:1,grounded:true});
assert(courseApi.encode(longRun).length<1000&&courseApi.decode(courseApi.encode(longRun)));
console.log(`PASS: physics, platform reach, powers, 400 templates, 1,000-chunk streaming, saves, controls, audio envelopes, guardian, ending, grotto, three-bud chain, four chapter crossings, observatory escape, garden and replay save isolation, high/low vines, orchard, moving wheel, three-section race and ghost links. Jump height ${height.toFixed(2)}.`);

// A completed original save opens Chapter II. The same player physics handle its
// moving platforms, regular checkpoints, and the final guardian's damage window.
reset();api.garden.complete=true;element('rainStart').onclick();
const rain=sandbox.window.PetalRainforest;
assert.equal(g.checkpoint,48000);
for(let r=0;r<4;r++){
  const base=(5+r)*9600;
  assert.equal(g.checkpoint,base);
  g.player.x=base+4980;g.player.y=500;step(2);api.saveStory();
  assert.equal(api.readSavedStory().checkpoint,base+4800);
  api.resumeStory();assert.equal(g.checkpoint,base+4800);api.render();
  if(r<3){g.player.x=base+rain.end;step(1);}
}
g.player.x=rain.arena+90;step();assert(g.boss.rain&&g.boss.active);
// Dodge the marked pounce, then dash back through the exposed orchid using
// normal inputs. Never set HP, phase, hit immunity, or a hitbox in this fight.
let attacked=false,previousPhase=0,attacks=0,midFightSave;
for(let tick=0;tick<120*45&&!g.boss.defeated;tick++){
  const b=g.boss,p=g.player,delta=b.x-(p.x+p.w/2);
  if(b.t<previousPhase)attacked=false;
  previousPhase=b.t;
  keys.left=keys.right=false;
  if(b.t>1.1&&b.t<1.75){
    keys.right=b.aim<rain.arena+690;keys.left=!keys.right;
  }else if(b.weak&&!attacked){
    keys.right=delta>0;keys.left=!keys.right;
    if(Math.abs(delta)<149){keys.dashPress=true;attacked=true;attacks++;}
  }
  step();
  if(g.boss.hp===2&&!midFightSave){api.saveStory();midFightSave=storage['petalbound-deluxe-story'];}
}
assert(g.boss.defeated,'Five playable attack cycles must resolve the fight');
assert(attacks>=5);assert(midFightSave);
keys.left=keys.right=false;
const winningSave=storage['petalbound-deluxe-story'];
step(240);
assert.equal(g.state,'VICTORY','Victory must reach a stationary player after the final hit');
assert.equal(element('rainNext').hidden,true);
assert.equal(element('victoryHeading').textContent,'The rainforest sings again.');
storage['petalbound-deluxe-story']=winningSave;
const oldWin=JSON.parse(winningSave);
delete oldWin.rainHealth; // Also recover a win saved by the previous build.
storage['petalbound-deluxe-story']=JSON.stringify(oldWin);
api.reloadCheckpoint();step(240);assert.equal(g.state,'VICTORY');
storage['petalbound-deluxe-story']=midFightSave;
api.reloadCheckpoint();step(1);
assert(g.boss.active);assert.equal(g.boss.hp,2);
step(260);assert(g.boss.waves.length>0,'A reloaded low-health guardian still attacks');
console.log('PASS: rainforest checkpoints, full Raincaller battle through both speeds and automatic ending.');
