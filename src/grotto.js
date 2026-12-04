/* Echo Grotto is a small, persistent side room within a meadow run. Distances
   here are local: the garden and realm counters belong to the surface path. */
window.PetalGrotto = (() => {
  const entrance = 1445, returnX = 4670, daylight = {x:6490, y:298};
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
        [[0,295],[385,275],[746,214]], [[0,280]], [[810,150]], [[0,960]]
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
       [5920,492,145],[6100,409,145],[6290,325,310]].forEach(s=>shelf(...s));

      const item = (x,y,type,extra={}) => this.pickups.push({
        x,y,baseY:y,type,w:20,h:24,phase:x*.09,dead:false,...extra
      });
      [[280,536],[392,450],[475,437],[563,374],[860,521],
       [1180,525],[1260,444],[1380,422],[1480,397],[1845,525],
       [2020,530],[2090,445],[2280,350],[2380,338],[2680,354],
       [3045,526],[3140,442],[3240,425],[3380,384],[3640,449],
       [3980,494],[5955,450],[6130,365],[6310,280]].forEach(([x,y])=>item(x,y,'coin'));
      [[635,370],[2540,264],[3420,388]].forEach(([x,y],i)=>item(x,y,'chime',{note:i}));
      item(1740,445,'gem');
      item(2150,305,'gem');
      // The petal is the same memory that grows in the bypassed meadow section.
      item(6420,278,'relic',{id:0,dead:true});
      const animal = (x,y,type,range) => this.enemies.push({
        x,y,baseX:x,baseY:y,w:34,h:26,type,t:x*.014,vx:34,
        left:x-range,right:x+range,dead:false,squish:0
      });
      animal(1020,550,'mole',70);
      animal(1660,375,'bat',64);
      animal(2210,550,'mole',100);
      animal(2800,460,'bat',64);
      animal(3500,550,'mole',42);
      this.respawn=100;
      this.falls=[[775,175],[1785,270],[2710,190],[3760,270],[5880,175]].map(([x,reach])=>({x,reach,y:228,clock:0,state:'ready'}));
      this.vent={x:2150, armed:true};
      this.cart={x:3980,y:524,w:92,h:18,type:'cart',state:'waiting',speed:0,sink:0};
      this.platforms.push(this.cart);
      this.signals=[4500,4970,5500];
      for(const x of this.signals){
        for(let j=-1;j<=1;j++)item(x+j*34,399+Math.abs(j)*17,'coin');
      }
      this.surfaces = this.floor.concat(this.platforms);
    }
    stream() {}
    resetRide(){
      Object.assign(this.cart,{x:3980,state:'waiting',speed:0});
      for(const stone of this.falls)Object.assign(stone,{state:'ready',clock:0,y:228});
      this.vent.armed=true;
    }
    ride(dt,p,input,clack){
      const cart=this.cart;
      if(cart.state==='docked'&&input.left&&p.grounded&&Math.abs(p.y+p.h-cart.y)<2&&
         p.x+p.w>cart.x&&p.x<cart.x+cart.w){
        cart.state='returning';cart.speed=0;cart.offset=(cart.w-p.w)/2;
      }
      if(cart.state==='home'&&(input.right||p.x+p.w<cart.x))cart.state='waiting';
      if(cart.state==='waiting'&&p.grounded&&p.x+p.w>cart.x+8&&p.x<cart.x+cart.w+34){
        cart.state='rolling';cart.offset=(cart.w-p.w)/2;
        p.y=cart.y-p.h;p.vy=0;
      }
      if(cart.state!=='rolling'&&cart.state!=='returning')return;
      cart.speed=Math.min(420,cart.speed+dt*270);
      const oldJoint=Math.floor(cart.x/103);
      const direction=cart.state==='rolling'?1:-1;
      cart.x=Math.max(3980,Math.min(5700,cart.x+direction*cart.speed*dt));
      if(Math.floor(cart.x/103)!==oldJoint)clack();
      p.x=cart.x+cart.offset;
      if(direction===1&&cart.x>=5700)cart.state='docked';
      if(direction===-1&&cart.x<=3980)cart.state='home';
    }
    hazards(dt,p,hurt,burst,fx){
      const feet=p.y+p.h,center=p.x+p.w/2;
      const vent=this.vent;
      if(Math.abs(center-vent.x)>43)vent.armed=true;
      if(vent.armed&&Math.abs(center-vent.x)<34&&feet>=480&&p.vy<=10){
        p.vy=-875;p.grounded=false;p.coyote=0;vent.armed=false;
        burst(vent.x,550,'#a4e8ee',14,125);fx('jump');
      }
      for(const stone of this.falls){
        if(stone.state==='ready'&&Math.abs(center-stone.x)<stone.reach){
          stone.state='warning';stone.clock=0;
        }
        if(stone.state==='warning'){
          stone.clock+=dt;
          if(stone.clock>.48){stone.state='dropping';stone.clock=0;}
        }else if(stone.state==='dropping'){
          stone.clock+=dt;
          stone.y=228+840*stone.clock**2;
          if(Math.abs(center-stone.x)<p.w*.5+10&&feet>stone.y-40&&p.y<stone.y)hurt();
          if(stone.y>=576){
            stone.state='spent';burst(stone.x,572,'#b6cdda',10,90);
            if(Math.abs(center-stone.x)<420)fx('bump');
          }
        }
      }
      if(this.cart.state==='rolling'||this.cart.state==='returning')for(const x of this.signals){
        if(p.x<x+11&&p.x+p.w>x-11&&feet>486&&p.y<533)hurt();
      }
    }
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
    // The pumps in the rail gallery are cut into the far wall.
    if(shift+width>3010&&shift<4340){
      for(const [x,y,r] of [[3350,365,104],[3512,412,62],[3910,390,86]]){
        oval(c,x,y,r+18,r+18,'#292937');oval(c,x,y,r+5,r+5,'#685257');
        oval(c,x,y,r-5,r-5,'#292e40');
        c.save();c.translate(x,y);c.rotate(t*(r===62?-.16:.095));
        for(let i=0;i<10;i++){
          c.rotate(Math.PI/5);
          polygon(c,[[-5,0],[5,0],[10,-r+4],[-4,-r+4]],'#725b5b');
          polygon(c,[[-13,-r+3],[12,-r-4],[14,-r-12],[-12,-r-7]],'#886b64');
        }
        c.restore();oval(c,x,y,14,14,'#a17f6b');oval(c,x,y,7,7,'#4b434b');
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
  function lantern(c,x,y,lit){
    const tint=lit?'#ffe1a0':'#97e2d3';
    glow(c,x,y,33,lit?'#ffc36b62':'#85f6e669');
    polygon(c,[[x-7,y-6],[x+7,y-6],[x+5,y+8],[x-5,y+8]],'#37484b');
    polygon(c,[[x-4,y-4],[x+4,y-4],[x+3,y+5],[x-3,y+5]],tint);
    oval(c,x,y-7,8,2,'#796958');
  }
  function mine(c,room,cam,width,t){
    const end=cam+width;
    if(end>3770&&cam<5890){
      const left=Math.max(cam-15,3950),right=Math.min(end+15,5795);
      for(let x=4020;x<5800;x+=172){
        if(x<cam-180||x>end+30)continue;
        polygon(c,[[x,573],[x+13,573],[x+20,720],[x+7,720]],'#56434a');
        polygon(c,[[x,678],[x+152,578],[x+166,578],[x+7,691]],'#493d48');
      }
      if(right>left){
        c.fillStyle='#6b5150';c.fillRect(left,565,right-left,12);
        for(let x=3954;x<5800;x+=31)if(x>=left&&x<right){c.fillStyle='#9b7765';c.fillRect(x,559,10,13);}
        c.fillStyle='#a1a7aa';c.fillRect(left,556,right-left,3);
      }
      for(const x of room.signals){
        c.fillStyle='#685455';c.fillRect(x-6,501,12,54);
        polygon(c,[[x-18,495],[x+16,482],[x+21,491],[x-14,505]],'#be8069');
        lantern(c,x,486,true);
      }
      const cart=room.cart;
      for(const k of [17,72]){
        const x=cart.x+k;oval(c,x,549,9,9,'#1b2331');oval(c,x,549,5,5,'#87939a');
        oval(c,x+2*Math.cos(cart.x*.12),549+2*Math.sin(cart.x*.12),1.6,1.6,'#e4be98');
      }
      polygon(c,[[cart.x,524],[cart.x+92,524],[cart.x+81,546],[cart.x+12,546]],'#936d5c');
      c.fillStyle='#d4b598';c.fillRect(cart.x-1,522,94,4);
      for(const k of [13,38,65])oval(c,cart.x+k,533,2,2,'#e1c7a2');
      lantern(c,cart.x+83,531,true);
      // Station lamp marks the local retry point.
      c.fillStyle='#695057';c.fillRect(3854,471,7,105);c.fillRect(3854,468,28,5);
      lantern(c,3876,487,room.respawn>100);
    }
    for(const stone of room.falls){
      if(stone.state==='spent'||stone.x<cam-70||stone.x>end+70)continue;
      const x=stone.x+(stone.state==='warning'?Math.sin(stone.clock*42)*3:0),y=stone.y;
      if(stone.state!=='dropping'){
        polygon(c,[[x-57,165],[x+42,160],[x+31,182],[x-14,191]],'#313144');
      }
      polygon(c,[[x-15,y-53],[x+12,y-50],[x+8,y-19],[x,y]],'#9097b1');
      polygon(c,[[x-15,y-53],[x-2,y-41],[x,y],[x-9,y-21]],'#c1cddd');
      if(stone.state==='warning'||stone.state==='dropping'){
        oval(c,x,574,16,3,'#f5dca299');
        if(stone.state==='warning')for(let j=0;j<5;j++)oval(c,x+j*4-9,y+(stone.clock*230+j*19)%112,1.8,3,'#c9bfaa');
      }
    }
    const vx=room.vent.x;
    if(vx>cam-80&&vx<end+80){
      glow(c,vx,548,67,'#72d7e34f');
      for(let j=0;j<8;j++){
        const rise=(t*90+j*21)%162;
        const x=vx+Math.sin(rise*.028+j)*18;
        c.strokeStyle='#a9f0ec70';c.lineWidth=1.8;c.beginPath();c.moveTo(x,570-rise);
        c.quadraticCurveTo(x+8,560-rise,x+2,549-rise);c.stroke();
      }
      for(const k of [-1,1])cluster(c,vx+30*k,576,25,minerals[0]);
    }
  }
  function mouth(c,t) {
    // Through this one break in the meadow you can see the far wall of a shaft.
    const x0=entrance-55,y0=580;
    const recess=c.createLinearGradient(0,y0,0,718);
    recess.addColorStop(0,'#46595a18');recess.addColorStop(.38,'#324b4ee0');recess.addColorStop(1,'#202e38');
    polygon(c,[[x0,y0],[x0+16,598],[x0+57,609],[x0+87,591],[x0+110,y0],
      [x0+110,730],[x0,730]],recess);
    polygon(c,[[x0,585],[x0+7,590],[x0+22,635],[x0+12,648],[x0+18,671],[x0,689]],'#485e5e');
    polygon(c,[[x0+110,589],[x0+96,600],[x0+86,652],[x0+101,671],[x0+110,706]],'#506766');
    cluster(c,x0+78,662,18,minerals[0]);
    glow(c,entrance+12,654,46,'#6bd4d45e');
    cluster(c,entrance-54,576,14,minerals[0]);
    cluster(c,entrance+59,576,10,minerals[0]);
    // A lamp hangs inside the bank. One pale moth keeps slipping underneath.
    c.strokeStyle='#635547';c.lineWidth=3;c.beginPath();c.moveTo(entrance-64,572);
    c.quadraticCurveTo(entrance-25,577,entrance-32,594);c.stroke();
    c.strokeStyle='#68594e';c.lineWidth=1.7;c.beginPath();c.moveTo(entrance-32,591);
    c.lineTo(entrance-32,608);c.stroke();
    c.save();c.translate(entrance-32,612);c.scale(1.3,1.3);lantern(c,0,0,true);c.restore();
    const phase=t*.98,x=entrance-32+Math.cos(phase)*25,y=561+Math.sin(phase)*39;
    const wing=3+2*Math.abs(Math.cos(t*8));
    glow(c,x,y,11,'#daffe86c');
    oval(c,x-3,y-2,wing,2.6,'#d5fff1',.48);oval(c,x+3,y-2,wing,2.6,'#e7fff5',-.48);
    oval(c,x,y,1.3,3,'#749c8b');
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
  return {Room,entrance,returnX,daylight,background,terrain,animal,chime,mouth,mine,exit,minerals};
})();
