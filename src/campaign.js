/* Authored story terrain. Coordinates within each spread of the illustrated map
   are in game units; all moving surfaces use the same one-way collision model. */
window.PetalCampaign=(()=>{
  const end=7400,span=9600;
  const paths=[
    [[0,576],[260,479],[440,398],[635,320]],[[0,500],[200,420],[395,330],[600,386]],
    [[30,493],[240,414],[465,342],[700,401]],[[0,510],[240,421],[505,362],[740,434]]
  ];
  function layout(c,index,ground,shelf,item,block,enemy,relics){
    const realm=Math.floor(index/10),room=index%10;
    const ledge=(x,y,w=145,type='platform')=>shelf(x,y,w,type);
    const bud=(x,y)=>item(x,y,'bud');
    if((realm===1&&room===2)||(realm===2&&room===3)||(realm===3&&room===2)){
      item(320,346,'seedpod');c.pickups.at(-1).h=74;
    }
    const petal=(x,y,slot)=>{
      const id=realm*3+slot;
      c.pickups.push({x:c.x+x,y,baseY:y,w:24,h:28,type:'relic',phase:slot,id,dead:relics.has(id)});
    };
    if(room===3&&(realm===1||realm===3))ground(0,145);
    if(room===0||room>=7){
      ground(0,960);
      if(room===0){block(330,429,'prize','lotus');ledge(580,478);item(610,436,'gem');}
      return;
    }
    if(realm===0){
      if(room===2||room===3||room===4){
        ground(0,960);
        const branches=room===2?[[85,488],[255,401],[450,321],[650,268],[840,278]]:
          room===3?[[0,280],[185,260],[408,303],[620,262],[815,298]]:[[20,322],[230,384],[460,439],[750,487]];
        for(const [x,y] of branches)ledge(x,y,155,'bough');
        for(const x of [180,470,790])item(x,530);
        if(room===2){petal(710,220,0);bud(350,345);bud(500,294);}
        if(room===3){enemy(290,'blob');ledge(470,484,115,'bough');item(578,458,'friend');}
        if(room===4){enemy(420,'spike');bud(555,387);}
      }else{
        ground(0,room===5?960:497);if(room===6)ground(600,360);
        ledge(285,480);ledge(480,394);ledge(677,318);
        petal(705,269,room===5?1:2);bud(415,424);bud(571,355);enemy(825,'blob');
      }
    }else if(realm===1){
      if(room<5){
        if(room===1)ground(0,210);
        if(room===4)ground(776,184);
        const heights=room===1?[490,484,445,439,475]:room===2?[470,448,412,451,466]:
          room===3?[476,451,472,438,454]:[449,418,452,475,490];
        heights.forEach((y,i)=>{
          ledge(i*190+22,y,151,'moth');
          if(room===1&&i===2)c.platforms[c.platforms.length-1].ferry=true;
        });
        if(room===2||room===3){
          for(const [x,y] of [[160,352],[358,296],[550,269],[746,311]])ledge(x,y,139,'moth');
        }
        if(room===2)petal(580,210,0);
        bud(475,372);item(790,385,'gem');
      }else{
        ground(0,375);ground(510,450);ledge(342,479,178,'moth');
        ledge(555,415,144,'moth');ledge(752,336);petal(790,286,room===5?1:2);
        enemy(670,'flutter',338);
      }
    }else if(realm===2){
      ground(0,960);
      if(room===3){
        ledge(0,578,960,'sandlift');
        for(const [x,y] of [[145,487],[324,397],[508,313],[696,232]])ledge(x,y,158,'balcony');
        item(732,184,'gem');
      }else{
        const heights=room===4?[[22,253],[238,328],[477,402],[740,470]]:paths[room%4];
        heights.forEach(([x,y])=>ledge(x,y,155,'balcony'));
        if(room===2||room===5||room===6)petal(heights[3][0]+48,heights[3][1]-49,room===2?0:room===5?1:2);
        if(room!==4)enemy(805,room%2?'spike':'blob');bud(520,349);
      }
    }else{
      if(room===1)ground(0,300);
      if(room===4)ground(695,265);
      if(room>=5)ground(0,960);
      const levels=room===2?[466,422,384,429,470]:room===3?[482,435,379,341,386]:[500,461,421,458,478];
      levels.forEach((y,i)=>ledge(24+i*191,y,162,'mirror'));
      if(room===2||room===3)ledge(545,512,207,'mirror');
      if(room===2||room===5||room===6)petal(442,levels[2]-48,room===2?0:room===5?1:2);
      bud(300,395);item(830,410,'gem');
    }
  }
  function oval(c,x,y,rx,ry,color,angle=0){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function stroke(c,color,w,points){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(...points[0]);
    for(const pt of points.slice(1))c.lineTo(...pt);c.stroke();
  }
  function moth(c,x,y,w,t,dip=0){
    c.save();c.translate(x,y);const lift=8+4*Math.sin(t*4)-dip*4;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);oval(c,w*.24,-lift,w*.26,11+lift*.45,'#d6c5da',-.25);
      oval(c,w*.23,-lift,w*.16,6,'#9f94b6',-.27);oval(c,w*.29,-lift-2,4,4,'#fff0bb');
      oval(c,w*.17,6,w*.17,7,'#b7b1cb',.18);c.restore();
    }
    oval(c,0,-1,7,11,'#6c617f');stroke(c,'#7c7189',1.5,[[-8,-17],[0,-9],[8,-17]]);
    c.restore();
  }
  function fox(c,x,y,t,sleep=false,earsDown=false){
    c.save();c.translate(x,y);
    oval(c,-13,-9,14,6,'#ad6645',-.42);oval(c,-23,-5,6,4,'#fff0cf',-.5);
    oval(c,0,-9,12,8,'#c9814f');oval(c,9,-17,8,7,'#dc955e');
    stroke(c,'#a9684b',4,earsDown?[[4,-20],[-4,-21],[9,-21],[4,-24],[15,-19]]:[[5,-20],[5,-27],[10,-21],[15,-26],[15,-19]]);
    oval(c,13,-15,5,3,'#ffe7be');oval(c,13,-18,1.3,1.3,'#382e3b');
    if(!sleep)for(const k of [-1,1])stroke(c,'#7d554e',3,[[k*6,-6],[k*6+Math.sin(t*8+k)*3,0]]);
    c.restore();
  }
  function bloom(c,x,y,t,open){
    c.save();c.translate(x,y);c.rotate(Math.sin(t*2+x)*.09);
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*2/5);oval(c,0,open?-10:-5,open?7:4,open?10:7,open?'#fff0c0':'#e495af');
    }
    oval(c,0,0,4,4,'#fff1ac');c.restore();
  }
  function backdrop(c,cam,width,t,realm,g,art){
    const offset=realm*span,local=cam-offset;
    c.save();c.translate(offset,0);
    if(realm===0&&local+width>1800&&local<4650){
      for(const x of [2120,2640,3270,3790]){
        const shade=c.createLinearGradient(x-100,0,x+150,0);
        shade.addColorStop(0,'#503e45');shade.addColorStop(.4,'#886c57');shade.addColorStop(1,'#614d46');
        c.fillStyle=shade;c.beginPath();c.moveTo(x-62,0);c.bezierCurveTo(x+32,210,x-25,443,x-171,576);
        c.lineTo(x-70,576);c.bezierCurveTo(x-32,430,x+56,402,x+82,576);c.lineTo(x+172,576);
        c.bezierCurveTo(x+55,380,x+118,155,x+101,0);c.fill();
        for(let k=0;k<19;k++){
          const dx=k*6-36;
          c.strokeStyle=k%3===0?'#463f443e':'#bf997134';c.lineWidth=1+k%3;
          c.beginPath();c.moveTo(x+dx,0);c.bezierCurveTo(x+dx+50,130,x+dx-10,298,x+dx+9,382);c.stroke();
        }
        for(const side of [-1,1]){
          c.beginPath();c.moveTo(x+20,225);c.quadraticCurveTo(x+side*110,163,x+side*218,135);
          c.lineWidth=16;c.strokeStyle='#675547';c.stroke();
        }
        for(let k=0;k<32;k++){
          const dx=(k*79%427)-210,dy=82+Math.sin(k*3+x)*38;
          const leaf=c.createLinearGradient(0,dy-32,0,dy+34);
          leaf.addColorStop(0,k%2?'#91a67f':'#879c7e');leaf.addColorStop(1,k%2?'#526e5c':'#4b6b60');
          oval(c,x+dx,dy,32+(k%5)*6,17+(k%4)*4,leaf);
          for(let j=0;j<3;j++)oval(c,x+dx+j*7-8,dy-8+j%2*5,6,2,'#d1d3a346',-.33);
        }
      }
      const fx=Math.max(2050,Math.min(3450,g.player.x+120));fox(c,fx,575,t);
      if(!g.gardenFriend){
        oval(c,fx+17,560,3,3,'#ffdba0');
        for(let i=0;i<9;i++){
          const phase=(t*.32+i/9)%1;
          oval(c,2260+phase*350,480-phase*150+Math.sin(phase*14)*14,2,2,'#ffeabbc0');
        }
      }
      const mist=c.createLinearGradient(0,310,0,575);mist.addColorStop(0,'#d9ffff08');mist.addColorStop(.5,'#c5e9ee9a');mist.addColorStop(1,'#deffef58');
      c.fillStyle=mist;c.fillRect(3405,310,100,263);
      for(let i=0;i<8;i++)oval(c,3420+i*10,335+(i*41+t*99)%215,1.6,14,'#e4ffff92');
    }
    if(realm===1&&local<4880&&local+width>930){
      const storm=c.createLinearGradient(0,80,0,580);
      storm.addColorStop(0,'#393b635c');storm.addColorStop(1,'#82789926');
      c.fillStyle=storm;c.fillRect(960,0,3840,720);
      for(let x=Math.floor(local/52)*52;x<local+width;x+=52){
        const y=(t*154+Math.abs(x*2.77))%550;stroke(c,'#d3dae863',1.4,[[x,y],[x-8,y+17]]);
      }
    }
    if(realm===2&&local+width>2790&&local<4000){
      c.fillStyle='#866b694f';c.fillRect(2835,170,1010,420);
      for(let x=2850;x<3850;x+=155){
        const pillar=c.createLinearGradient(x,0,x+29,0);
        pillar.addColorStop(0,'#a18068');pillar.addColorStop(.3,'#dac19a');pillar.addColorStop(.62,'#a28673');pillar.addColorStop(1,'#765e58');
        c.fillStyle=pillar;c.fillRect(x,190,28,385);
        for(let row=0;row<8;row++)stroke(c,'#71595766',2,[[x,215+row*48],[x+28,217+row*48]]);
        stroke(c,'#69554f75',4,[[x+26,210],[x+57,183],[x+99,170],[x+141,184],[x+157,206]]);
        stroke(c,'#d8b993',7,[[x-14,198],[x+38,198]]);
      }
      c.save();c.translate(3300,335);c.strokeStyle='#d4b681';c.lineWidth=7;
      for(const r of [65,93]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
      c.rotate(t*.12);stroke(c,'#dec69b',7,[[-90,0],[90,0]]);oval(c,51,0,14,14,'#f5d889');c.restore();
      if(!g.roofOpen){
        c.fillStyle='#9f816d';c.fillRect(3440,177,405,16);
        stroke(c,'#fdefc8',3,[[3540,177],[3552,181],[3548,186],[3562,193]]);
      }else{
        const sun=c.createLinearGradient(0,80,0,410);sun.addColorStop(0,'#fff8cbaa');sun.addColorStop(1,'#fff6cd00');
        c.fillStyle=sun;c.beginPath();c.moveTo(3490,80);c.lineTo(3560,80);c.lineTo(3710,411);c.lineTo(3450,411);c.fill();
      }
    }
    if(realm===3&&local+width>940&&local<6700){
      const water=c.createLinearGradient(0,544,0,720);water.addColorStop(0,'#36475bbc');water.addColorStop(1,'#1d293fe8');
      c.fillStyle=water;c.fillRect(960,544,5750,250);
      for(let x=Math.floor(local/93)*93;x<local+width;x+=93)
        oval(c,x,555+(Math.abs(x)%113),23+7*Math.sin(t+x),1.3,'#a1cada66');
      if(local+width>2470&&local<3650){
        c.save();c.globalAlpha=.42;c.translate(3070+Math.sin(t*.44)*95,632);
        c.scale(.83,-.38);art.keeper({active:true,x:0,y:0,hp:0,shots:[]},t*.55);c.restore();
      }
    }
    if(local+width>end-210&&local<end+150){
      for(const k of [-1,1]){
        stroke(c,'#584d4d',10,[[end+k*63,576],[end+k*65,491],[end+k*48,452],[end+k*23,433],[end,427]]);
        for(let j=0;j<5;j++)oval(c,end+k*(61-j*4),509-j*14,10,4,'#a6c38e',k*.5);
      }
      bloom(c,end,427,t,true);
    }
    c.restore();
  }
  function platform(c,p,t,g){
    if(p.type==='moth'){moth(c,p.x+p.w/2,p.y+11,p.w,t,Math.max(0,Math.sin(p.phase||0)));return true;}
    if(p.type==='mirror'){
      const a=Math.max(.09,1-Math.abs(g.companion.x-p.x-p.w/2)/302);
      c.save();c.globalAlpha=.68;oval(c,p.x+p.w/2,550+(548-p.y)*.48,p.w*.48,4,'#bef7ed');
      c.globalAlpha=a;c.fillStyle='#7999ad';c.fillRect(p.x,p.y,p.w,9);
      c.fillStyle='#d7ffea';c.fillRect(p.x,p.y,p.w,3);c.restore();return true;
    }
    if(p.type==='sandlift'){
      const sand=c.createLinearGradient(0,p.y,0,720);sand.addColorStop(0,'#edc794');sand.addColorStop(.28,'#d3a57c');sand.addColorStop(1,'#ba8971');
      c.fillStyle=sand;c.fillRect(p.x,p.y,p.w,720-p.y);
      for(let i=0;i<30;i++)oval(c,p.x+i*32+14,p.y+4+(i*23)%97,7+i%6,1,'#a97d6552');
      c.fillStyle='#ffe0a3';c.fillRect(p.x,p.y,p.w,3);return true;
    }
    if(p.type==='balcony'||p.type==='bough'){
      const tree=p.type==='bough';c.fillStyle=tree?'#765944':'#947569';c.beginPath();
      c.moveTo(p.x,p.y);c.lineTo(p.x+p.w,p.y);c.lineTo(p.x+p.w-20,p.y+13);c.lineTo(p.x+19,p.y+25);c.fill();
      c.fillStyle=tree?'#a5c48a':'#ead0a7';c.fillRect(p.x,p.y,p.w,4);return true;
    }
    return false;
  }
  function gardenScene(c,g,t){
    const sky=c.createLinearGradient(0,0,0,220);
    sky.addColorStop(0,'#414f70');sky.addColorStop(.67,'#c4a3aa');sky.addColorStop(1,'#e6ceaa');
    c.fillStyle=sky;c.fillRect(0,0,720,220);
    oval(c,584,47,22,22,'#f8ddb0');
    for(let i=0;i<14;i++)oval(c,i*56,159+Math.sin(i)*14,68,45,'#647c78');
    oval(c,350,230,440,93,'#49645d');
    for(let id=0;id<12;id++){
      const x=48+id*56,y=169+(id%2)*17;
      oval(c,x,y+4,18,4,'#344d48');
      if(!g.petals.has(id)){oval(c,x,y,4,2,'#acb6a0');continue;}
      const realm=Math.floor(id/3),h=21+9*(id%3);
      if(realm===1){stroke(c,'#8a775c',3,[[x,y],[x,y-h]]);moth(c,x+Math.sin(t+id)*7,y-h-8,32,t+id);}
      else if(realm===2){
        oval(c,x,y-14,8,h*.69,'#73a88a');oval(c,x-7,y-14,6,4,'#8db19a');
        bloom(c,x,y-h*.69-13,t,true);
      }else{
        stroke(c,'#86a880',3,[[x,y],[x+4,y-h]]);
        oval(c,x-4,y-11,8,3,'#a5bf92',.4);
        if(realm===0)bloom(c,x+4,y-h,t,true);
        else{oval(c,x+4,y-h,11,12,'#e1efc530');oval(c,x+4,y-h,5,6,'#f1ecc6');}
      }
    }
    if(g.friend)fox(c,111,205,t,true);
  }
  return {gardenScene,layout,backdrop,platform,bloom,moth,fox,end,span};
})();
