/* Both the orchard and planted courses use normal one-way game surfaces.
   A vine samples the player's actual dash, including a turn or a change in height. */
window.PetalOrchard=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),tau=Math.PI*2;
  function oval(c,x,y,rx,ry,fill,angle=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fill();
  }
  function line(c,points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
    for(const p of points.slice(1))c.lineTo(...p);c.stroke();
  }
  function water(c,x,y,w,h,t,active=true){
    c.fillStyle=active?'#62c5ce':'#8c8473';c.fillRect(x,y,w,h);
    if(!active)return;
    for(let i=0;i<11;i++){
      const dx=(i*17%41)/41*w,dy=(t*147+i*23)%h;
      c.fillStyle=i%2?'#cef8ebcd':'#a4e9dfad';c.fillRect(x+dx,y+dy,1.9,Math.min(18,h-dy));
    }
  }
  class Room{
    constructor(kind){
      this.kind=kind;this.chunks=new Map();this.floor=[];this.platforms=[];
      this.blocks=[];this.pickups=[];this.enemies=[];this.decor=[];
    }
    ground(x,y,w){
      const s={x,y,w,h:240,type:'ground'};this.floor.push(s);return s;
    }
    shelf(x,y,w,type='bough'){
      const s={x,y,baseX:x,baseY:y,w,h:15,type,sink:0};this.platforms.push(s);return s;
    }
    item(x,y,type,h=24){
      const s={x,y,w:22,h,type,baseY:y,phase:x*.011,dead:false};this.pickups.push(s);return s;
    }
    solids(){return this.floor.concat(this.platforms);}
    stream(){} // These small, authored rooms are retained as a unit.
  }
  class Vine{
    constructor(path,token){
      this.token=token;this.life=4.8;this.points=[];this.steps=[];
      for(const point of path)this.extend(point);
    }
    extend(pt){
      const prev=this.points[this.points.length-1];
      if(prev&&Math.hypot(pt.x-prev.x,pt.y-prev.y)<5)return;
      this.points.push({...pt});
      if(prev)this.steps.push({x:Math.min(prev.x,pt.x)-2,y:(prev.y+pt.y)/2,
        w:Math.abs(prev.x-pt.x)+4,h:7,type:'vine'});
    }
    carriesFox(x){
      if(this.life<(1203-x)/105+.1)return false;
      const path=this.steps.filter(s=>s.x<1204&&s.x+s.w>1104);
      return path.length>0&&path.every(s=>Math.abs(s.y-576)<15)&&
        path.some(s=>s.x<=1105)&&path.some(s=>s.x+s.w>=1203);
    }
    draw(c,t){
      if(this.points.length<2)return;
      c.save();c.globalAlpha=Math.min(1,this.life*1.7);
      const pts=this.points.map(p=>[p.x,p.y+3]);
      line(c,pts,'#40563d',7);line(c,pts,'#a1be73',3);
      this.points.forEach((p,i)=>{
        if(i%2===0)oval(c,p.x,p.y-1,6,2.5,i%4?'#b9d88e':'#87b77c',i%4?.48:-.52);
        if(i%5===1){oval(c,p.x,p.y-4,5,3,'#f4b7b0',-.4);oval(c,p.x,p.y-4,2,2,'#ffe29b');}
        if(this.life<1.2&&i%4===0)oval(c,p.x+Math.sin(t+i)*3,p.y+(1.2-this.life)*22,3,1.5,'#e8bd8e',t);
      });c.restore();
    }
  }
  function seedpod(c,p,t){
    c.save();const x=p.x+11,y=p.y+p.h;
    c.globalAlpha=p.bloomTime>0?.5:1;
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+17,y-p.h*.3,x-15,y-p.h*.7,x,p.y);
    c.strokeStyle='#739b67';c.lineWidth=3;c.stroke();
    const pods=p.h>65?3:1;
    for(let i=0;i<pods;i++){
      const yy=pods===1?y-p.h/2:p.y+12+i*(p.h-24)/2;
      const dx=x+Math.sin(t*2+i)*2;
      oval(c,dx,yy,9,14,'#526c4d',.26);oval(c,dx-2,yy-2,6,10,'#c6ce76',.25);
      for(let k=-1;k<=1;k++)oval(c,dx+k,yy+k*5,2.4,2.2,'#fff1b0');
      oval(c,dx+8,yy-10,8,3,'#99bd77',-.7);
    }c.restore();
  }
  function wheel(c,x,flow,t){
    const y=489,r=95,angle=flow?t*.69:-.22;
    c.save();c.translate(x,y);c.rotate(angle);
    for(const radius of [r-9,r]){
      c.strokeStyle=radius===r?'#8f775e':'#655746';c.lineWidth=radius===r?7:5;
      c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
    }
    for(let j=0;j<6;j++){
      c.rotate(tau/6);line(c,[[0,0],[r-4,0]],'#806d55',5);line(c,[[r-5,-9],[r+5,9]],'#ba956c',5);
    }
    oval(c,0,0,13,13,'#544c43');oval(c,0,0,6,6,'#c7aa80');c.restore();
    if(flow){
      c.fillStyle='#63aaa2';c.beginPath();c.moveTo(x-227,574);
      c.quadraticCurveTo(x-130,577,x-81,565);c.quadraticCurveTo(x-13,557,x+94,574);
      c.quadraticCurveTo(x-7,571,x-70,579);c.fill();
      water(c,x-116,441,17,130,t);
    }else for(let j=0;j<6;j++)oval(c,x-156+j*16,573,8,3,'#988e7d');
    if(flow)for(let i=0;i<7;i++)oval(c,x-117+(i*19)%30,571+Math.sin(t*5+i)*4,4,2,'#c3f2de');
  }
  function stepSurface(s,x,y,p){
    const on=p.grounded&&Math.abs(p.y+p.h-s.y)<3&&p.x+p.w>s.x&&p.x<s.x+s.w;
    if(on){p.x+=x-s.x;p.y+=y-s.y;}
    s.x=x;s.y=y;return on;
  }
  // Articulate the painted legs at their natural overlaps. Small cached layers
  // keep the moving joints in the same watercolor style as the shell.
  let puppet=null;
  function makePuppet(image){
    const w=image.width,h=image.height;
    const body=document.createElement('canvas');body.width=w;body.height=h;
    const b=body.getContext('2d');b.drawImage(image,0,0);
    const parts=[];
    for(const shape of [
      [[.022,.94],[.025,.84],[.094,.702],[.138,.675],[.181,.691],[.177,.752],[.132,.87],[.196,.93],[.18,.956],[.029,.956]],
      [[.568,.947],[.568,.814],[.615,.685],[.618,.629],[.647,.581],[.703,.578],[.751,.629],[.744,.738],[.69,.854],[.70,.886],[.723,.906],[.733,.955],[.587,.964]],
      [[.768,.684],[.79,.644],[.84,.676],[.844,.754],[.92,.905],[.92,.929],[.867,.937],[.824,.889],[.797,.805]]]){
      const pts=shape.map(([x,y])=>[x*w,y*h]);
      const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
      const x=Math.floor(Math.min(...xs))-2,y=Math.floor(Math.min(...ys))-2;
      const part=document.createElement('canvas');part.width=Math.ceil(Math.max(...xs))-x+3;
      part.height=Math.ceil(Math.max(...ys))-y+3;
      function path(c){c.beginPath();c.moveTo(...pts[0]);for(const pt of pts.slice(1))c.lineTo(...pt);c.closePath();}
      const pc=part.getContext('2d');pc.translate(-x,-y);path(pc);pc.clip();pc.drawImage(image,0,0);
      b.save();b.globalCompositeOperation='destination-out';path(b);b.fill();b.restore();
      parts.push({part,x,y,pivotX:(Math.min(...xs)+Math.max(...xs))/2,pivotY:y+part.height*.10});
    }
    return {body,parts,w,h};
  }
  function tortoise(c,image,age,sway){
    if(!puppet)puppet=makePuppet(image);
    const {body,parts,w,h}=puppet;
    c.save();c.translate(125,-86+sway);c.scale(3250/w,1790/h);
    for(let i=0;i<parts.length;i++){
      const limb=parts[i],angle=age>0?Math.sin(age*2.42+i*2.1)*.095*Math.min(age,1):0;
      c.save();c.translate(limb.pivotX,limb.pivotY);c.rotate(angle);
      c.drawImage(limb.part,limb.x-limb.pivotX,limb.y-limb.pivotY);c.restore();
    }
    c.drawImage(body,0,0);c.restore();
  }
  class Orchard extends Room{
    constructor(){
      super('orchard');
      this.clock=0;this.awakeAt=null;this.beat=-1;this.guide=0;this.spilling=0;
      this.retry=110;this.bell=false;
      // The lower root walk stays traversable while the higher limbs rebound.
      this.bank=[[0,576],[440,576],[810,553],[1240,521],[1670,536],[2090,500],[2470,530],[2880,560],[3390,565]];
      // Small one-way steps approximate walkable slopes without a separate controller.
      for(let i=1;i<this.bank.length;i++){
        const [ax,ay]=this.bank[i-1],[bx,by]=this.bank[i];
        for(let x=ax;x<bx;x+=22)this.ground(x,ay+(by-ay)*(x-ax)/(bx-ax),Math.min(23,bx-x+1));
      }
      for(const [x,y,w] of [[465,491,150],[665,420,138],[866,376,135],[1082,354,155],
        [1310,323,143],[1528,350,158],[1740,321,148],[1970,347,155],[2190,361,135],
        [2420,382,154],[2650,414,151],[2870,457,165],[3050,489,175]])this.shelf(x,y,w,'limb');
      for(const [x,y] of [[610,421],[1020,329],[1455,290],[1890,306],[2320,333],[2768,380]])this.item(x,y,'bud');
      this.item(796,347,'seedpod',83);this.item(1810,424,'seedpod',105);this.item(2378,317,'seedpod',76);
      for(const [x,y] of [[384,527],[1040,501],[1370,274],[1550,490],[2120,492],[2680,369],[2990,520]])this.item(x,y,'gem');
    }
    heightAt(x){
      const s=this.floor.find(p=>x>=p.x&&x<=p.x+p.w);
      return s?s.y:576;
    }
    view(camera,width,reduced){
      const age=this.awakeAt===null?-1:this.clock-this.awakeAt;
      const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
      const wide=age<0?0:smooth(age/1.25)*(1-smooth((age-3.5)/1.25));
      this.wide=wide;
      if(reduced)return {zoom:1,left:camera,top:0};
      const target=Math.min(width/3650,720/1920);
      if(this.spilling>0){
        const pour=smooth(this.spilling/1.4);
        return {zoom:1-.13*pour,left:camera+100*pour,top:0};
      }
      const zoom=1-(1-target)*wide;
      return {zoom,left:(1-wide)*camera+wide*(1720-width/(2*target)),top:wide*(730-360/target)};
    }
    advance(dt,p,input,signals){
      this.clock+=dt;
      if(this.awakeAt===null&&p.x>=540){this.awakeAt=this.clock;signals('birds');}
      const age=this.awakeAt===null?0:this.clock-this.awakeAt;
      this.phase=Math.max(0,age-1.1)%2.6/2.6;
      const beat=Math.floor((age-1.1)/2.6);
      if(beat>=0&&beat!==this.beat){this.beat=beat;signals('step');}
      const thump=beat<0?0:Math.exp(-this.phase*8)*Math.sin(this.phase*15);
      for(const limb of this.platforms){
        const dy=thump*(12+7*Math.sin(limb.baseX));
        const stood=stepSurface(limb,limb.baseX,limb.baseY+dy,p);
        if(stood&&this.phase>.09&&this.phase<.19&&input.jump&&limb.kick!==beat){
          limb.kick=beat;input.buffer=0;p.vy=-720;p.grounded=false;signals('spring');
        }
      }
      if(p.x>1690)this.retry=1690;
      if(p.x>2820)this.retry=2850;
      p.x=clamp(p.x,0,3320);
      if(!this.bell&&p.x+p.w>3085&&p.x<3240&&p.y<458&&p.y+p.h>378){
        this.bell=true;signals('bell');
      }
      if(!this.bell&&p.x>3010&&!this.hinted){this.hinted=true;signals('head');}
      if(this.bell&&p.x>3070&&input.right&&!this.spilling)this.guide=Math.min(1,this.guide+dt*.8);
      if(this.guide>=1&&!this.spilling){this.spilling=dt;signals('water');}
      else if(this.spilling)this.spilling+=dt;
      return this.spilling>2.3;
    }
    draw(c,art,t,low){
      const age=this.awakeAt===null?0:this.clock-this.awakeAt;
      const sway=t!==0&&age>1.1?Math.sin(age*2.42)*4:0;
      // The landscape and the player's paths share shell-space. At wide scale
      // the transparent painting resolves into one animal, feet and all.
      const image=art.images.orchard;
      if(image)tortoise(c,image,t===0?0:age,sway);
      else {oval(c,1630,725,1370,365,'#756d51');oval(c,3060,604,245,108,'#8a9570');}
      if(age>0){
        for(let i=0;i<9;i++){
          const flight=Math.min(age,7),x=595+i*54+flight*(48+i*4),y=412-i%3*29-flight*(57+i*5);
          const flap=Math.sin(t*9+i)*6;
          line(c,[[x-8,y+flap],[x,y+2],[x+9,y+flap]],'#414945',2.4);
        }
      }
      c.save();c.globalAlpha=1-(this.wide||0)*.81;
      // The stream pitches on the first step, then runs to the head sluice.
      c.save();c.translate(0,548);c.rotate(sway*.00065);
      line(c,[[0,9],[390,5],[690,-8],[1040,-18],[1390,-21],[1790,-31],[2250,-22],[2710,-9],[3160,10]],'#6bb7bb',12);
      c.restore();
      c.fillStyle='#645b42';c.beginPath();c.moveTo(...this.bank[0]);
      for(const pt of this.bank.slice(1))c.lineTo(...pt);
      for(let i=this.bank.length-1;i>=0;i--){const [x,y]=this.bank[i];c.lineTo(x,y+18+10*Math.sin(i*3));}
      c.closePath();c.fill();
      line(c,this.bank,'#c2b98d',4);
      if(!low)for(let i=1;i<this.floor.length;i+=2){
        const s=this.floor[i];oval(c,s.x,s.y+5,9,2,'#8b9064',-.25);
        if(i%3===0)line(c,[[s.x,s.y+9],[s.x+7,s.y+18],[s.x+3,s.y+28]],'#7d7251',2);
      }
      for(const s of this.platforms){
        c.beginPath();c.moveTo(s.x-20,s.y+22);c.quadraticCurveTo(s.x+s.w*.2,s.y+4,s.x+s.w,s.y);
        c.strokeStyle='#6c5443';c.lineWidth=11;c.stroke();line(c,[[s.x,s.y],[s.x+s.w,s.y]],'#b4bf82',4);
        oval(c,s.x+s.w-9,s.y-4,11,3,'#829f68',-.35);
      }
      const cue=(age>.55&&age<1.1)||(age>1.1&&this.phase>.73);
      const foxX=clamp(this.runnerX||360,360,2930);
      const underFox=this.floor.find(s=>foxX>=s.x&&foxX<=s.x+s.w);
      window.PetalCampaign.fox(c,foxX,underFox?.y??565,t,false,cue);
      if(age>0&&!low)for(let i=0;i<20;i++){
        const x=505+i*133+Math.sin(this.phase*Math.PI)*22;
        oval(c,x,538+Math.sin(i)*10-this.phase*7,5,2,'#ffd4a4',this.phase+i);
      }
      c.restore();
      const gap=118*(1-this.guide),ax=3270+gap;
      for(let i=0;i<4;i++){
        const x=ax+i*142;
        c.fillStyle='#968977';c.fillRect(x,570,33,370);
        c.strokeStyle='#a19580';c.lineWidth=20;c.beginPath();c.arc(x+85,669,68,Math.PI,tau);c.stroke();
      }
      c.fillStyle='#c7b99b';c.fillRect(ax,560,615,18);
      water(c,ax+8,552,596,7,t,!!this.spilling);
      if(this.spilling){
        const reach=Math.min(1,this.spilling/.8);
        line(c,[[3160,558],[ax,554],[ax+reach*596,554]],'#a7e9d9',8);
        if(reach===1){
          water(c,ax+565,558,38,Math.min(360,(this.spilling-.8)*510+4),t);
          for(let i=0;i<7;i++)oval(c,ax+568+(i*9)%35,557+Math.sin(t*4+i)*3,4,2,'#e1fbec');
        }
      }
      line(c,[[3162,371],[3162,405]],'#7b714c',3);
      oval(c,3162,418,20,22,this.bell?'#fff0a6':'#eac272');oval(c,3162,438,7,5,'#866f4d');
      if(this.bell&&!this.spilling){
        c.fillStyle='#474b49';c.fillRect(3122,367,80,5);c.fillStyle='#ffd990';c.fillRect(3122,367,80*this.guide,5);
      }
    }
  }
  return {Room,Vine,Orchard,seedpod,wheel,stepSurface};
})();
