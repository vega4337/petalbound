/* Echo Grotto is a small, persistent side room within a meadow run. Distances
   here are local: the garden and realm counters belong to the surface path. */
window.PetalGrotto = (() => {
  const entrance = 1445, returnX = 4670, daylight = {x:4570, y:298};
  const minerals = [
    ['#68dcdb', '#b9fff1', '#367f98'],
    ['#bb92e4', '#f2d5ff', '#765595'],
    ['#edba78', '#fff3bc', '#ae785b']
  ];

  class Room {
    constructor() {
      this.chunks = new Map();
      this.platforms = [];
      this.enemies = [];
      this.pickups = [];
      this.blocks = [];
      this.chimes = 0;
      // Each chamber has a straightforward lower path and a different silhouette.
      const floors = [
        [[0,960]], [[0,350],[440,520]], [[0,960]],
        [[0,295],[385,275],[746,214]], [[0,960]]
      ];
      this.floor = [];
      floors.forEach((segments, i) => {
        const ground = segments.map(([left,w]) => ({x:i*960+left,y:576,w,h:300,type:'ground'}));
        this.chunks.set(i,{x:i*960,ground,decor:[]});
        this.floor.push(...ground);
      });
      const shelf = (x,y,w,type='stone') => this.platforms.push({x,y,w,h:18,type,baseX:x,baseY:y,sink:0});
      [[380,494,145],[560,413,155],[780,350,110],
       [1215,492,120],[1415,443,155],[1670,492,135],
       [2040,490,165],[2250,395,155],[2450,309,200],[2690,394,125],
       [3100,485,145],[3360,432,140,'drift'],[3630,493,140],
       [4000,492,145],[4180,409,145],[4370,325,310]].forEach(s=>shelf(...s));

      const item = (x,y,type,extra={}) => this.pickups.push({
        x,y,baseY:y,type,w:20,h:24,phase:x*.09,dead:false,...extra
      });
      [[280,536],[392,450],[475,437],[563,374],[860,521],
       [1180,525],[1260,444],[1380,422],[1480,397],[1845,525],
       [2020,530],[2090,445],[2280,350],[2380,338],[2680,354],
       [3045,526],[3140,442],[3240,425],[3380,384],[3640,449],
       [3940,521],[4035,450],[4210,365],[4390,280]].forEach(([x,y])=>item(x,y,'coin'));
      [[635,370],[2540,264],[3420,388]].forEach(([x,y],i)=>item(x,y,'chime',{note:i}));
      item(1740,445,'gem');
      // The petal is the same memory that grows in the bypassed meadow section.
      item(4500,278,'relic',{id:0,dead:true});
      const animal = (x,y,type,range) => this.enemies.push({
        x,y,baseX:x,baseY:y,w:34,h:26,type,t:x*.014,vx:34,
        left:x-range,right:x+range,dead:false,squish:0
      });
      animal(1020,550,'mole',70);
      animal(1660,375,'bat',64);
      animal(2210,550,'mole',100);
      animal(2800,460,'bat',64);
      animal(3500,550,'mole',42);
      this.surfaces = this.floor.concat(this.platforms);
    }
    stream() {} // The five authored chambers stay resident until the run ends.
    solids() { return this.surfaces; }
  }

  function polygon(c,points,color) {
    c.beginPath();
    c.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
  }
  function oval(c,x,y,rx,ry,color,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fillStyle=color; c.fill();
  }
  function crystal(c,x,y,h,colors,tilt=0) {
    const w=h*.23;
    c.save(); c.translate(x,y); c.rotate(tilt);
    polygon(c,[[-w,0],[-w*.78,-h*.69],[0,-h],[w,-h*.73],[w*.78,0]],colors[0]);
    polygon(c,[[0,-h],[w,-h*.73],[w*.78,0],[0,0]],colors[2]);
    polygon(c,[[-w*.78,-h*.69],[0,-h],[w,-h*.73],[0,-h*.55]],colors[1]);
    c.restore();
  }
  function cluster(c,x,y,h,palette) {
    crystal(c,x-6,y,h*.64,palette,-.35);
    crystal(c,x+6,y,h*.8,palette,.34);
    crystal(c,x,y,h,palette,-.05);
  }
  function landmarks(c,cam,t,width,light) {
    // Recognizable silhouettes give each part of the walk a bearing.
    const shift=cam*.72;
    c.save();c.translate(-shift,0);
    if(shift<700||shift+width>2880){
      for(const x of [150,3230]){
        const shaft=c.createLinearGradient(0,40,0,580);
        shaft.addColorStop(0,'#d9dbc738');shaft.addColorStop(1,'#e8e6ae02');
        polygon(c,[[x,36],[x+37,28],[x-30,570],[x-156,570]],shaft);
        for(let j=0;j<7;j++){
          c.beginPath();c.moveTo(x-100+j*27,0);
          const end=95+Math.sin(j*9)*40;
          c.bezierCurveTo(x-112+j*27,50,x-56+j*24,63,x-75+j*24,end);
          c.strokeStyle='#49414a';c.lineWidth=2+j%3;c.stroke();
        }
      }
    }
    if(shift<1550&&shift+width>780){
      const water=c.createLinearGradient(0,135,0,577);
      water.addColorStop(0,'#99dde503');water.addColorStop(.35,'#86c5d322');
      water.addColorStop(.91,'#86c5d346');water.addColorStop(1,'#b2eddb12');
      for(const [x,w,top] of [[1020,42,130],[1073,14,175],[1230,22,230]]){
        polygon(c,[[x,top],[x+w,top+4],[x+w*.8,533],[x+w+12,548],[x-7,548],[x+3,520]],water);
        if(!light)for(let j=0;j<7;j++){
          const y=top+(t*83+j*57)%(530-top);
          c.fillStyle='#caf8f22a';c.fillRect(x+w*((j*.39)%1),y,1,15);
        }
        oval(c,x+w/2,549,w*.86,2,'#a3dfd64a');
      }
    }
    if(shift<2100&&shift+width>1530){
      const x=1780,y=422;
      glow(c,x,y-34,162,'#b689ca32');
      const outer=[],inner=[];
      for(let i=0;i<13;i++){
        const a=i*Math.PI*2/13, k=1+.12*Math.sin(i*9);
        outer.push([x+128*k*Math.cos(a),y+91*k*Math.sin(a)]);
        inner.push([x+104*k*Math.cos(a),y+68*k*Math.sin(a)]);
      }
      polygon(c,outer,'#39344f');polygon(c,inner,'#191b30');
      for(let i=0;i<13;i++){
        const [px,py]=inner[i], a=i*Math.PI*2/13;
        crystal(c,px,py,18+10*(i%3),minerals[1],a+Math.PI*1.5);
      }
    }
    if(!light){
      for(let i=Math.floor(shift/85);i<(shift+width)/85;i++){
        const x=i*85+12*Math.sin(t*.48+i), y=495+44*Math.sin(i*8+t*.5);
        oval(c,x,y,1.7,2,'#b8f9dd80');oval(c,x,y,5,4,'#b8f9dd0c');
      }
    }
    c.restore();
  }
  function background(c,cam,t,width,reduced,light) {
    const sky=c.createLinearGradient(0,0,0,720);
    sky.addColorStop(0,'#100f22'); sky.addColorStop(.48,'#20253d');
    sky.addColorStop(.78,'#284451'); sky.addColorStop(1,'#111728');
    c.fillStyle=sky; c.fillRect(0,0,width,720);
    // Distant ribs, faceted roof and pools move at three different depths.
    for(let i=Math.floor(cam*.21/242)-1;i<=(cam*.21+width)/242+1;i++) {
      const x=i*242-cam*.21, k=Math.cos(i*8.1);
      polygon(c,[[x-115,0],[x+130,0],[x+64,112],[x+30,238+74*k],[x-4,317+84*k],[x-26,149]],'#181a30');
      polygon(c,[[x-4,317+84*k],[x+30,238+74*k],[x+64,112],[x+29,123]],'#212338');
      polygon(c,[[x-190,720],[x-77,522+k*38],[x+7,485+k*41],[x+160,720]],'#263b4b');
    }
    for(let i=Math.floor(cam*.45/198)-1;i<=(cam*.45+width)/198+1;i++) {
      const x=i*198-cam*.45, y=350+106*Math.sin(i*5.83);
      const palette=minerals[(i%3+3)%3];
      const pulse=reduced?.72:.73+.19*Math.sin(t*1.35+i*2);
      c.save(); c.globalAlpha=pulse;
      if(!light)glow(c,x,y-14,82,palette[0]+'55');
      polygon(c,[[x-76,y+13],[x-23,y-1],[x+17,y+1],[x+56,y-2],[x+25,y+16],[x-44,y+23]],'#344453');
      cluster(c,x,y,21+(i%4+4)%4*5,palette);
      c.restore();
    }
    landmarks(c,cam,t,width,light);
    for(let i=Math.floor(cam*.68/125)-1;i<=(cam*.68+width)/125+1;i++) {
      const x=i*125-cam*.68, h=60+47*(1+Math.sin(i*13));
      polygon(c,[[x-8,0],[x+135,0],[x+123,39],[x+86,55],[x+72,h],[x+55,60],[x+23,49]],'#151526');
      polygon(c,[[x+72,h],[x+72,56],[x+86,55]],'#333047');
      if(!light) {
        const y=624+17*Math.sin(i*7);
        oval(c,x,y,47,2,'#63a9ba38');
        oval(c,x+26,y+8,19,1,'#97f3ec49');
      }
    }
  }
  function terrain(c,s,ledge) {
    const depth=ledge?24:225, x=s.x,y=s.y,w=s.w;
    polygon(c,[[x,y],[x+w,y],[x+w,y+depth*.62],[x+w*.68,y+depth],[x+w*.2,y+depth*.79],[x,y+depth*.65]],ledge?'#3b4359':'#252637');
    for(let n=0;n<w;n+=74) {
      const span=Math.min(74,w-n), h=10+6*Math.sin((x+n)*.041);
      polygon(c,[[x+n,y+2],[x+n+span,y+2],[x+n+span*.75,y+h],[x+n+span*.18,y+h+4]],'#455160');
    }
    c.fillStyle=ledge?'#a4cfce':'#789b9d'; c.fillRect(x,y,w,3);
    if(!ledge){
      for(let n=25;n<w-85;n+=131){
        const v=x+n, depth=30+17*Math.sin(v*.08);
        c.beginPath();c.moveTo(v,y+22);c.lineTo(v+14,y+depth);
        c.lineTo(v+33,y+depth+4);c.lineTo(v+67,y+depth+28);
        c.moveTo(v+33,y+depth+4);c.lineTo(v+41,y+depth-6);
        c.strokeStyle='#537d832f';c.lineWidth=1.5;c.stroke();
      }
    }
    if(!ledge&&w>130)cluster(c,x+w-48,y,17,minerals[1]);
  }
  function animal(c,e) {
    if(e.dead&&e.squish<=0)return;
    c.save(); c.translate(e.x+e.w/2,e.y+e.h);
    if(e.dead)c.scale(1.2,.28);
    if(e.type==='bat') {
      const wing=Math.sin(e.t*12)*7;
      for(const side of [-1,1]) {
        c.save(); c.scale(side,1);
        polygon(c,[[5,-15],[15,-25-wing],[30,-20-wing],[26,-8],[21,-14],[15,-8],[11,-13]],'#a78bb9');
        polygon(c,[[8,-15],[16,-22-wing],[24,-19-wing],[16,-16]],'#ddadcf');
        c.restore();
      }
      oval(c,0,-12,9,10,'#615578');
      for(const s of [-1,1]) {
        polygon(c,[[s*2,-19],[s*8,-29],[s*9,-17]],'#a193b7');
        oval(c,s*4,-13,1.7,2,'#ffecae');
      }
    } else {
      if(e.vx<0)c.scale(-1,1);
      oval(c,-2,-11,17,12,'#796779'); oval(c,9,-9,11,8,'#ad8e94');
      oval(c,18,-8,4,3,'#f8c6a9'); oval(c,10,-14,2,2,'#231d30');
      for(let i=0;i<3;i++)crystal(c,-12+i*7,-19,7+i%2*3,minerals[0],-.25);
      oval(c,-9,-2,6,3,'#bd9c96'); oval(c,10,-2,6,3,'#bd9c96');
    }
    c.restore();
  }
  function chime(c,p,t) {
    const y=p.y+22+Math.sin(t*2+p.note)*2, colors=minerals[p.note];
    glow(c,p.x+10,y-12,32,colors[0]+'66');
    crystal(c,p.x+10,y,29,colors,Math.sin(t+p.note)*.09);
    oval(c,p.x+10,y+5,8,1.6,colors[1]);
  }
  function mouth(c,t) {
    glow(c,entrance,618,65,'#6bd4d451');
    cluster(c,entrance-54,576,14,minerals[0]);
    cluster(c,entrance+59,576,10,minerals[0]);
    for(let i=0;i<3;i++)oval(c,entrance+Math.sin(i*4)*4,597+i*19+Math.sin(t+i)*2,2,3,'#a3e7dc');
  }
  function exit(c,room,t) {
    const x=daylight.x,y=325;
    glow(c,x,y-67,154,'#f4d29f55');
    polygon(c,[[x-31,y],[x-25,y-79],[x-7,y-130],[x+29,y-146],[x+17,y-96],[x+29,y-55],[x+17,y]],'#817878');
    polygon(c,[[x-17,y],[x-11,y-66],[x+3,y-111],[x+17,y-125],[x+7,y-84],[x+16,y-57],[x+9,y]],'#fff1bd');
    for(let i=0;i<3;i++){
      const colors=minerals[i], lit=room.pickups.find(p=>p.type==='chime'&&p.note===i).dead;
      crystal(c,x-52+i*15,y,lit?17:10,lit?colors:['#56566a','#77788b','#3c4056']);
    }
    for(let i=0;i<4;i++)oval(c,x+Math.sin(i*6+t*.6)*15,y-22-i*23,2,2,'#ffedba');
  }
  return {Room,entrance,returnX,daylight,background,terrain,animal,chime,mouth,exit,minerals};
})();
