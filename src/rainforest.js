/* Chapter II uses the original player's movement and one-way surfaces. */
window.PetalRainforest=(()=>{
  const realms=[
    {name:'Kapok Crown',hint:'Follow the capuchins across the swinging vines.',sky:'#afd7a2',stone:'#6a4837',leaf:'#77a849'},
    {name:'Orchid Falls',hint:'Ride the rising lily pads through the waterfall mist.',sky:'#9edce3',stone:'#37576b',leaf:'#6bc4ab'},
    {name:'The Copper Delta',hint:'Jump from the floating roots before they slip underwater.',sky:'#f6bd83',stone:'#823f38',leaf:'#b0a455'},
    {name:'Thunder Orchid Ruins',hint:'Follow the fireflies across the storm terraces.',sky:'#4d507b',stone:'#453d60',leaf:'#86b8b9'}
  ];
  const end=7370,arena=8*9600+6850;
  const styles=['liana','lily','rootRaft','stormStone'];
  const patterns=[
    [[490,414,385,442],[504,443,377,413],[486,407,341,397]],
    [[510,440,374,446],[490,428,352,406],[502,410,375,468]],
    [[520,475,496,435],[501,430,477,508],[513,456,394,465]],
    [[487,420,350,400],[494,440,370,454],[510,439,395,469]]
  ];
  function layout(c,index,ground,shelf,item,block,enemy){
    const r=Math.floor(index/10)-5,room=index%10;
    if(room===0||room===5||room>=7){
      ground(0,960);
      if(room===0||room===5){
        block(310,426,'prize','lotus');
        shelf(525,482,145,styles[r]);item(583,435,'gem');
        if(room===5)enemy(793,['monkey','toucan','frog','ocelot'][r],r===1?428:576);
      }
      return;
    }
    const heights=patterns[r][(room-1)%3],spacing=room===1?178:192;
    ground(0,room===1?313:228);ground(810,150);
    if((room+r)%3===0)ground(453,122);
    heights.forEach((y,j)=>{
      const x=177+spacing*j;
      shelf(x,y,room===1?155:132+(j%2)*10,styles[r]);
      if(r===3&&room>=3&&j===(room%3))c.platforms.at(-1).charged=true;
      item(x+48,y-49,j===2?'gem':'coin');
    });
    if(room===4){
      // Each realm has a different optional upper crossing at its midpoint.
      if(r===0){
        shelf(314,331,99,'liana');shelf(503,277,102,'liana');item(572,221,'bud');
      }else if(r===1){
        shelf(368,354,115,'lily');shelf(572,287,112,'lily');item(604,230,'gem');
      }else if(r===2){
        ground(344,88);ground(660,81);shelf(471,355,122,'rootRaft');item(499,298,'bud');
      }else{
        shelf(367,333,106,'stormStone');shelf(578,283,95,'stormStone');item(608,225,'gem');
      }
    }
    if(room===2||room===6){
      shelf(405,296,135,styles[r]);item(441,241,'gem');item(353,353,'bud');
      item(606,344,'seedpod');c.pickups.at(-1).h=80;
    }
    enemy(869,['monkey','toucan','frog','ocelot'][r],r===1?415:576);
    if(room>=3&&r!==1)enemy(532,'toucan',298);
  }
  function drift(s,t,p,dt,hurt){
    if(!styles.includes(s.type))return;
    const a=t*1.45+s.baseX*.012;
    let x=s.baseX,y=s.baseY;
    if(s.type==='liana'){x+=Math.sin(a)*38;y+=(1-Math.cos(a*2))*8;}
    if(s.type==='lily'){y+=Math.sin(a*1.2)*36;}
    if(s.type==='rootRaft'){
      const riding=p.grounded&&Math.abs(p.y+p.h-s.y)<4&&p.x+p.w>s.x&&p.x<s.x+s.w;
      s.depth=Math.max(0,Math.min(74,(s.depth||0)+dt*(riding?48:-24)));
      x+=Math.sin(a)*22;y+=s.depth+Math.cos(a)*5;
    }
    if(s.type==='stormStone'){
      y+=Math.sin(a)*15;
      if(s.charged){
        s.charge=(t+s.baseX*.01)%5;
        if(s.charge>4.65&&Math.abs(p.y+p.h-s.y)<5&&p.x+p.w>s.x&&p.x<s.x+s.w&&p.dash<=0)hurt();
      }
    }
    window.PetalOrchard.stepSurface(s,x,y,p);
  }
  function oval(c,x,y,rx,ry,color,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
  }
  function curve(c,coords,color,width){
    c.beginPath();c.moveTo(coords[0],coords[1]);c.bezierCurveTo(...coords.slice(2));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
  }
  function terrain(c,s,r,t){
    const a=realms[r],{x,y,w}=s;
    c.save();
    if(s.type==='ground'){
      c.fillStyle=a.stone;c.fillRect(x,y,w,250);
      c.fillStyle=a.leaf;c.fillRect(x,y,w,9);
      for(let i=12;i<w;i+=35){const h=14+12*Math.sin(x+i);curve(c,[x+i,y+6,x+i+8,y+12,x+i-10,y+h,x+i-2,y+30],a.leaf,2);}
    }else{
      if(s.type==='liana'){
        for(const d of [12,w-12])curve(c,[x+d,y,x+d-8,y-45,s.baseX+w/2, y-137,s.baseX+w/2, y-168],'#597345',3);
      }
      oval(c,x+w/2,y+10,w/2,13,a.stone);
      oval(c,x+w/2,y+5,w/2,7,a.leaf);
      if(s.type==='lily'){
        for(let j=0;j<5;j++)oval(c,x+w*.77+Math.cos(j*1.26)*5,y-4+Math.sin(j*1.26)*3,5,3,'#ffd5ed',j);
      }else if(s.type==='stormStone'){
        if(s.charged&&s.charge>3.3){
          const struck=s.charge>4.65;
          for(let i=10;i<w;i+=20)curve(c,[x+i,y,x+i+6,y-10,x+i-5,y-5,x+i,y-(struck?23:11)],struck?'#dcffff':'#ffd47d',2);
        }
        for(let j=0;j<3;j++)oval(c,x+w*(j+1)/4,y+4,2,2,'#bcfff2');
      }else curve(c,[x+9,y+7,x+w*.32,y-1,x+w*.65,y+11,x+w-12,y+5],'#d6cd8c',1.5);
    }
    c.restore();
  }
  function backdrop(c,cam,width,r,t,image){
    c.fillStyle=realms[r].sky;c.fillRect(0,0,width,720);
    if(image){
      const sw=Math.floor(image.naturalWidth/2),sh=Math.floor(image.naturalHeight/2),w=Math.max(1090,720*sw/sh);
      const offset=cam*.19,i=Math.floor(offset/w);
      for(let n=i;n*w-offset<width;n++){
        c.save();c.translate(n*w-offset+(n%2?w:0),0);if(n%2)c.scale(-1,1);
        c.drawImage(image,(r%2)*sw+1,Math.floor(r/2)*sh+1,sw-2,sh-2,0,0,w+1,720);c.restore();
      }
    }
    c.fillStyle=r===3?'#cab4e712':'#e8f5da1a';c.fillRect(0,0,width,720);
    for(let j=0;j<20;j++){
      const x=((j*139-cam*.35)%(width+50)+width+50)%(width+50)-25,y=100+(j*83)%415+Math.sin(t+j)*8;
      if(r===1)curve(c,[x,y,x-1,y+4,x-2,y+8,x-3,y+15],'#e1ffff80',1);
      else oval(c,x,y,2.3,1.9,r===3?'#c2ffd9aa':'#fff0a599');
    }
  }
  function cat(c,t,big){
    const fur=big?'#e5a64e':'#c3884f',dark='#4c3537';
    curve(c,[-11,-11,-40,-33,-34,0,-48,-7],fur,5);
    for(const [x,s] of [[-9,0],[7,2]])curve(c,[x,-10,x+3,-5,x-3,0,x+Math.sin(t*8+s)*4,0],fur,5);
    oval(c,0,-14,17,9,fur);oval(c,12,-25,4,4,dark);oval(c,22,-25,4,4,dark);
    oval(c,17,-19,10,8,fur);oval(c,22,-16,6,3,'#ffe7b3');oval(c,21,-21,1.5,1.6,dark);
    for(const [x,y] of [[-9,-16],[-3,-12],[2,-17],[8,-14],[14,-21]])oval(c,x,y,2,1.7,dark);
  }
  function animal(c,e){
    if(e.dead&&e.squish<=0)return;
    c.save();c.translate(e.x+e.w/2,e.y+e.h);c.scale(e.vx<0?-1:1,e.dead?.3:1);
    const t=e.t;
    if(e.type==='monkey'){
      curve(c,[-6,-11,-38,1,-33,-36,-22,-22],'#825132',4);
      oval(c,-2,-12,10,10,'#925d3c');oval(c,6,-22,9,8,'#79503b');
      oval(c,4,-22,8,6,'#f3cc94');oval(c,12,-21,3,4,'#e9ba88');oval(c,7,-23,1.4,1.4,'#352e30');
      curve(c,[-4,-8,-7,-3,-9,0,-12+Math.sin(t*7)*4,0],'#754c37',3);
    }else if(e.type==='toucan'){
      oval(c,0,-12,13,8,'#263e4b');oval(c,4,-18,7,7,'#273e49');
      oval(c,5,-16,4,4,'#fff1bf');oval(c,15,-19,9,3.8,'#feb651');oval(c,22,-19,3,3,'#c56243');
      oval(c,-6,-16,12,5,'#3d6470',Math.sin(t*10)*.7);oval(c,6,-20,1.3,1.3,'#201b22');
    }else if(e.type==='frog'){
      oval(c,-1,-9,12,8,'#4ca266');oval(c,8,-15,7,6,'#83c872');oval(c,11,-20,3,3,'#ca583e');oval(c,12,-20,1,2,'#352e30');
      oval(c,-7,-4,10,3,'#429465');oval(c,10,-2,5,2,'#edaa59');
    }else cat(c,t,false);
    c.restore();
  }
  function makeCat(){return{rain:true,active:false,defeated:false,hp:5,t:0,x:arena+750,y:552,aim:arena+400,from:arena+750,dir:-1,waves:[],weak:false,flash:0,petalTime:0};}
  function encounter(b,p,dt,previous,hurt,hit){
    const cycle=b.hp<=2?4.25:5,old=b.t;
    b.t+=dt;b.flash=Math.max(0,b.flash-dt);
    if(old===0){b.from=b.x;b.aim=p.x+17;}
    if(b.t<1.1){b.aim=Math.max(arena+105,Math.min(arena+1280,p.x+17));b.dir=b.aim>=b.x?1:-1;}
    if(b.t>=1.35&&b.t<2.15){
      const f=(b.t-1.35)/.8;b.x=b.from+(b.aim-b.from)*f;b.y=552-235*Math.sin(f*Math.PI);
    }
    if(old<2.15&&b.t>=2.15){
      b.x=b.aim;b.y=552;
      for(const dir of [-1,1])b.waves.push({x:b.x,v:dir*(b.hp<=2?245:195),age:0});
    }
    b.weak=b.t>2.25&&b.t<cycle-.35;
    for(const w of b.waves){w.x+=w.v*dt;w.age+=dt;if(w.age>.18&&Math.abs(p.x+p.w/2-w.x)<19&&p.y+p.h>556&&p.dash<=0)hurt();}
    b.waves=b.waves.filter(w=>w.age<5);
    if(Math.abs(p.x+p.w/2-b.x)<56&&p.y+p.h>b.y-44&&p.y<b.y+16&&b.flash<=0){
      if(b.weak&&(p.dash>0||(p.vy>0&&previous<=b.y-18))){b.hp--;b.flash=1.2;hit();}
      else if(!b.weak)hurt();
    }
    if(b.t>=cycle)b.t=0;
  }
  function drawCat(c,b){
    if(!b.active&&!b.defeated)return;
    c.save();
    if(b.active&&b.t<2.15){oval(c,b.aim,572,44,5,'#ffeaa7bb');oval(c,b.aim,572,32,2,'#bf783b');}
    for(const w of b.waves){curve(c,[w.x-16,576,w.x-7,550,w.x+7,550,w.x+16,576],'#a9f7eb',4);}
    c.translate(b.x,b.y+20);c.scale(b.dir*2.35,2.35);
    if(b.defeated){
      c.globalAlpha=Math.max(0,1-b.petalTime/1.4);
      c.translate(0,-b.petalTime*8);
    }else if(b.flash>.1)c.globalAlpha=.65;
    cat(c,b.t,true);
    for(let i=0;i<5;i++)oval(c,11+Math.cos(i*1.26)*4,-26+Math.sin(i*1.26)*3,4,2,b.weak?'#fff3ae':'#88d5e8',i);
    c.restore();
  }
  return{realms,end,arena,layout,drift,terrain,backdrop,animal,makeCat,encounter,drawCat};
})();
