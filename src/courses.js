/* Course format 1. The ordered petal IDs fix the terrain and obstacle phase.
   Ghosts contain sampled positions, never executable code or account data. */
window.PetalCourses=(()=>{
  const names=['Grotto bell','Rootvine','Orchard rose','Cloud moth','Storm lily','Sky lantern',
    'Sand iris','Sun dial','Amber poppy','Moon reed','Mirror lily','Evening star'];
  const colors=['#b593d8','#9cc584','#e1a0ab','#c1ade2','#a6c4de','#ecd3a0',
    '#d7af85','#e6c071','#db9a84','#98c6b9','#a2c5df','#aaa7d4'];
  const end=2790,first=68;
  const okRecipe=r=>Array.isArray(r)&&r.length===3&&new Set(r).size===3&&r.every(n=>Number.isInteger(n)&&n>=0&&n<names.length);
  const recipeKey=r=>r.map(n=>n.toString(16)).join('');
  const time=ticks=>(ticks/120).toFixed(2)+' s';
  class Recorder{
    constructor(p){this.interval=12;this.ticks=0;this.frames=[sample(p)];}
    tick(p){
      this.ticks++;
      if(this.ticks%this.interval===0){
        this.frames.push(sample(p));
        if(this.frames.length>=181){
          this.frames=this.frames.filter((_,i)=>i%2===0);this.interval*=2;
        }
      }
    }
    finish(recipe,p){
      const frames=this.frames.slice();
      if(this.ticks%this.interval)frames.push(sample(p));
      return {recipe:recipe.slice(),interval:this.interval,ticks:this.ticks,frames};
    }
  }
  function sample(p){
    return {x:Math.max(0,Math.min(4095,Math.round(p.x))),y:Math.max(-128,Math.min(895,Math.round(p.y))),
      left:p.facing<0,grounded:!!p.grounded};
  }
  function encode(run){
    const bytes=run.frames.map(p=>{
      const bits=(p.x<<12)|((p.y+128)<<2)|(p.left?2:0)|(p.grounded?1:0);
      return String.fromCharCode(bits>>16,(bits>>8)&255,bits&255);
    }).join('');
    const data=btoa(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return '#race=1.'+recipeKey(run.recipe)+'.'+run.ticks.toString(36)+'.'+run.interval.toString(36)+'.'+data;
  }
  function decode(hash){
    if(typeof hash!=='string'||hash.length>1600)return null;
    const m=/^#race=1\.([0-9ab]{3})\.([a-z0-9]{1,7})\.([a-z0-9]{1,6})\.([\w-]+)$/.exec(hash);
    if(!m)return null;
    const recipe=m[1].split('').map(n=>parseInt(n,16)),ticks=parseInt(m[2],36),interval=parseInt(m[3],36);
    if(!okRecipe(recipe)||ticks<1||interval<12||!Number.isInteger(Math.log2(interval/12)))return null;
    const count=Math.ceil(ticks/interval)+1;
    if(count<2||count>182||m[4].length!==count*4)return null;
    try{
      const s=atob(m[4].replace(/-/g,'+').replace(/_/g,'/')),frames=[];
      for(let i=0;i<s.length;i+=3){
        const bits=(s.charCodeAt(i)<<16)|(s.charCodeAt(i+1)<<8)|s.charCodeAt(i+2);
        frames.push({x:bits>>>12,y:((bits>>2)&1023)-128,left:!!(bits&2),grounded:!!(bits&1)});
      }
      if(frames[0].x!==first||frames.at(-1).x<end||frames.at(-1).x>end+20)return null;
      return {recipe,ticks,interval,frames};
    }catch{return null;}
  }
  function position(run,tick){
    tick=Math.max(0,Math.min(tick,run.ticks));
    const i=Math.min(run.frames.length-2,Math.floor(tick/run.interval)),a=run.frames[i],b=run.frames[i+1];
    const span=Math.min(run.interval,run.ticks-i*run.interval),f=(tick-i*run.interval)/span;
    return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,w:34,h:44,facing:a.left?-1:1,grounded:a.grounded,
      vx:(b.x-a.x)*120/span,vy:(b.y-a.y)*120/span,walk:tick*.12};
  }
  class Course extends window.PetalOrchard.Room{
    constructor(recipe){
      super('course');
      if(!okRecipe(recipe))throw Error('Plant three different petals');
      this.recipe=recipe.slice();this.ticks=0;this.carts=[];
      recipe.forEach((id,i)=>{
        const x=i*960,variant=id%3;
        const floor=(a,w)=>this.ground(x+a,576,w);
        const ledge=(a,y,w,type)=>this.shelf(x+a,y,w,type);
        if(id===0){
          floor(0,278);floor(780,180);
          const cart=ledge(156,536,106,'raceCart');cart.start=cart.x;cart.stop=x+807;
          cart.moving=false;cart.speed=0;cart.signals=[x+461,x+712];
          this.carts.push(cart);
        }else if(id<3){
          floor(0,318);floor(420,540);ledge(260,495,120,'bough');ledge(520,421,135,'bough');
          ledge(735,354,126,'bough');this.item(x+313,452,'seedpod',107);
          if(id===2)this.item(x+641,363,'bud');
        }else if(id<6){
          floor(0,232);floor(795,165);
          for(let j=0;j<4;j++)ledge(201+j*154,498-Math.sin(j+.4*variant)*39,133,'moth');
        }else if(id<9){
          floor(0,308);floor(438,230);floor(757,203);
          ledge(257,499,140,'raceSand');ledge(469,415+variant*9,159,'balcony');ledge(657,473,145,'raceSand');
        }else{
          floor(0,214);floor(802,158);
          for(let j=0;j<4;j++)ledge(180+158*j,503-40*Math.sin(j*.86+variant*.4),144,'mirror');
        }
      });
    }
    advance(dt,p,onHit){
      this.ticks++;
      const t=this.ticks/120;
      for(const s of this.platforms){
        if(s.type==='moth')window.PetalOrchard.stepSurface(s,s.baseX+Math.sin(t*1.7+s.baseX)*21,s.baseY+Math.sin(t*2+s.baseX)*21,p);
        if(s.type==='raceSand')window.PetalOrchard.stepSurface(s,s.x,s.baseY+18*Math.sin(t*2+s.baseX),p);
      }
      for(const cart of this.carts){
        if(!cart.moving&&cart.x<cart.stop&&p.grounded&&p.x+p.w>cart.x+8&&p.x<cart.x+cart.w+24){
          cart.moving=true;p.y=cart.y-p.h;p.vy=0;
        }
        if(cart.moving){
          cart.speed=Math.min(335,cart.speed+dt*340);cart.x=Math.min(cart.stop,cart.x+dt*cart.speed);
          p.x=cart.x+(cart.w-p.w)/2;
          if(cart.x===cart.stop)cart.moving=false;
          for(const x of cart.signals)if(p.x<x+8&&p.x+p.w>x-8&&p.y+p.h>502&&p.y<546)onHit();
        }
      }
    }
    draw(c,t,cam,width){
      this.recipe.forEach((id,i)=>{
        const x=i*960;
        if(x>cam+width||x+960<cam)return;
        if(id===0){
          c.fillStyle='#8c7260';c.fillRect(x+140,565,730,8);
          for(let k=x+155;k<x+860;k+=59){c.fillStyle='#9f826b';c.fillRect(k,558,9,27);}
          for(const k of [461,712]){
            c.fillStyle='#805e50';c.fillRect(x+k-4,506,8,59);
            c.fillStyle='#ffdc92';c.fillRect(x+k-8,498,16,9);
          }
        }else if(id>=9){
          const water=c.createLinearGradient(0,547,0,720);water.addColorStop(0,'#456276bb');water.addColorStop(1,'#273345');
          c.fillStyle=water;c.fillRect(x+135,549,720,171);
        }
        c.save();c.translate(x+75,576);
        c.fillStyle='#66594f';c.fillRect(-3,-109,6,111);
        c.fillStyle=colors[id];c.beginPath();c.moveTo(0,-109);c.lineTo(49,-98);c.lineTo(0,-82);c.fill();
        c.restore();
      });
      for(const g of this.floor){
        c.fillStyle='#526557';c.fillRect(g.x,g.y,g.w,g.h);c.fillStyle='#c4c596';c.fillRect(g.x,g.y,g.w,5);
      }
      for(const cart of this.carts){
        c.fillStyle='#967461';c.fillRect(cart.x,cart.y,cart.w,18);
        c.fillStyle='#e3c78e';c.fillRect(cart.x-1,cart.y,cart.w+2,4);
        for(const dx of [17,86]){c.beginPath();c.fillStyle='#48505b';c.arc(cart.x+dx,cart.y+22,7,0,Math.PI*2);c.fill();}
      }
      c.strokeStyle='#b59178';c.lineWidth=7;c.beginPath();c.arc(end+22,509,44,Math.PI,2*Math.PI);c.stroke();
      c.fillStyle='#b59178';c.fillRect(end-25,507,7,69);c.fillRect(end+63,507,7,69);
      window.PetalCampaign.bloom(c,end+22,465,t,true);
    }
  }
  return {Course,Recorder,names,colors,end,first,okRecipe,recipeKey,time,encode,decode,position};
})();
