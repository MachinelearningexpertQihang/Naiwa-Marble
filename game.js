/* ===================== 奶蛙弹珠 · 原型 0.1 =====================
   只验证手感：一个钉子阵、3 种弹珠、金钉 / 炸弹钉 / 弹簧钉、底部口袋、一个怪物血条 */
const VER="0.1";
const $=s=>document.querySelector(s);
const cv=$("#cv"),cx=cv.getContext("2d");
const IMG={};["nw","ck","hr","v_lava","v_sage","v_brock","bg"].forEach(k=>{const i=new Image();i.src=k==="bg"?"img/bg.jpg":`img/${k}.webp`;IMG[k]=i});
const LAUNCH={x:360,y:292},SPEED=820;
const MONS=[{n:"熔岩奶蛙",img:"v_lava"},{n:"贤者奶蛙",img:"v_sage"},{n:"岩石奶蛙",img:"v_brock"}];
let S=null,G=null; /* S：物理世界；G：这一局 */
/* ---------- 关卡 ---------- */
function buildLevel(lv,seed){const r=rng(seed);const pegs=[];const rows=9,top=440,gap=72;
 /* 钉子间距一定比最大的弹珠宽：横向空隙 60、斜向空隙 59 > 奶马直径 48，靠墙空隙 74，球不会卡在钉子中间 */
 for(let i=0;i<rows;i++){const y=top+i*gap,odd=i%2;for(let x=odd?150:108;x<=(odd?570:612);x+=84){if(r()<.12)continue;pegs.push({x,y,k:"n"})}}
 const pick=(k,n,ok)=>{let t=0;while(n>0&&t++<500){const p=pegs[Math.floor(r()*pegs.length)];if(p.k==="n"&&(!ok||ok(p))){p.k=k;n--}}};
 pick("g",7+Math.min(4,lv));pick("b",2,p=>p.y>480&&p.y<1000);pick("s",3,p=>p.y>700);
 pegs.forEach(p=>{p.r=PEGS[p.k].r;p.cd={};p.pop=0;p.lit=false;p.dead=false;p.hp=0});
 const segs=[{x1:22,y1:250,x2:22,y2:1280},{x1:698,y1:250,x2:698,y2:1280},{x1:22,y1:250,x2:698,y2:250},
  {x1:22,y1:1060,x2:76,y2:1150,w:3},{x1:698,y1:1060,x2:644,y2:1150,w:3}];
 const edges=[22,170,300,420,550,698],mult=[1,2,5,2,1],pockets=[];
 for(let i=0;i<5;i++)pockets.push({x1:edges[i],x2:edges[i+1],m:mult[i],glow:0});
 for(let i=1;i<5;i++)segs.push({x1:edges[i],y1:1168,x2:edges[i],y2:1280,w:5,div:1});
 return{pegs,segs,pockets,floor:1262,balls:[],t:0,rnd:r}}
function newGame(){G={lv:0,hpMax:0,hp:0,bag:[],queue:[],shots:0,state:"aim",shot:null,score:0,bestHits:0,best:+(localStorage.getItem("nwp-best")||0)};nextLevel()}
function nextLevel(){G.lv++;G.hpMax=Math.round(260*Math.pow(1.75,G.lv-1));G.hp=G.hpMax;G.mon=MONS[(G.lv-1)%MONS.length];G.monHit=0;G.monShow=G.hpMax;
 S=buildLevel(G.lv,(Date.now()&0xffff)+G.lv*7919);G.bag=["frog","frog","frog","chick","chick","horse"];G.queue=[];refill();G.shots=5;G.state="aim";G.aim=null;hideOv()}
function refill(){while(G.queue.length<4){const b=G.bag.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(S.rnd()*(i+1));[b[i],b[j]]=[b[j],b[i]]}G.queue.push(...b)}}
/* ---------- 发射 ---------- */
function aimDir(px,py){let dx=px-LAUNCH.x,dy=py-LAUNCH.y;if(dy<30)dy=30;const L=Math.sqrt(dx*dx+dy*dy);dx/=L;dy/=L;const lim=.94;if(dx>lim){dx=lim;dy=Math.sqrt(1-lim*lim)}if(dx<-lim){dx=-lim;dy=Math.sqrt(1-lim*lim)}return[dx,dy]}
function shoot(){if(G.state!=="aim"||!G.aim)return;const[dx,dy]=G.aim;const type=G.queue.shift();refill();G.shots--;
 S.balls=[newBall(type,LAUNCH.x+dx*30,LAUNCH.y+dy*30,dx*SPEED,dy*SPEED,1)];G.nid=2;
 G.shot={chips:0,mult:1,hits:0,pocket:0,type,fever:0,ballsOut:1};G.state="fly";G.aim=null;G.preview=null;AU.shoot();kick(4);buzz(8);G.recoil=1}
/* ---------- 物理事件：计分、声音、特效 ---------- */
function onEv(k,b,o,spd){const sh=G.shot;
 if(k==="peg"){const p=o;p.pop=1;
  if(b.type==="chick"&&!b.split){b.split=true;doSplit(b)}
  if(p.k==="s"){sh.chips+=2;AU.spring(spd);burst(p.x,p.y,"#7ee8fa",6,spd);hitCount(b,p,spd,true);return}
  if(p.k==="b"){if(p.dead)return;explode(p,b);return}
  const first=!p.lit;p.lit=true;hitCount(b,p,spd,first)}
 else if(k==="wall"){AU.wall(spd)}
 else if(k==="pocket"){o.glow=1;sh.pocket=Math.max(sh.pocket,o.m);AU.pocket(o.m);burst(b.x,S.floor,o.m>=5?"#ffd84a":"#ffffff",o.m>=5?24:10,600);if(o.m>=5){kick(8);buzz(20)}
  float(b.x,S.floor-40,`×${o.m}`,o.m>=5?"#ffd84a":"#fff",o.m>=5?54:38)}}
function hitCount(b,p,spd,score){const sh=G.shot;const T=b.T;sh.hits++;const i=sh.hits-1;
 if(p.k==="g"){if(score){sh.mult+=1;float(p.x,p.y-22,"倍率 +1","#ffd84a",26)}AU.gold(i,spd);burst(p.x,p.y,"#ffd84a",12,spd);stop(.035);kick(5);buzz(12)}
 else{if(score){const c=5*T.chip;sh.chips+=c;float(p.x,p.y-18,"+"+c,"#fff",20)}AU.peg(i,spd);burst(p.x,p.y,"#fff4c2",4+Math.min(6,spd/250),spd)}
 AU.bgm.heat=Math.min(1,sh.hits/60);
 if(sh.hits===30||sh.hits===60||sh.hits===100||(sh.hits>100&&sh.hits%50===0))fever(b)}
function explode(p,b){const sh=G.shot;p.dead=true;p.lit=true;sh.chips+=10;sh.hits++;AU.bomb();stop(.07);kick(16);buzz(35);
 ring(p.x,p.y);burst(p.x,p.y,"#ff7b3a",30,1200);float(p.x,p.y-30,"轰！","#ff8a4a",44);let n=0;
 for(const q of S.pegs){if(q.dead||q===p||q.k==="s")continue;const dx=q.x-p.x,dy=q.y-p.y;if(dx*dx+dy*dy<125*125){q.dead=true;n++;const d=Math.sqrt(dx*dx+dy*dy);
   setTimeout(()=>{if(!G.shot)return;sh.hits++;if(q.k==="g"){sh.mult+=1;AU.gold(sh.hits,800);float(q.x,q.y,"倍率 +1","#ffd84a",24)}else if(q.k==="b"){sh.chips+=10;AU.bomb()}else{sh.chips+=5;AU.peg(sh.hits,700)}burst(q.x,q.y,"#ffb36b",8,700)},40+d*1.6)}}}
function doSplit(b){AU.split();burst(b.x,b.y,"#ffb347",14,900);float(b.x,b.y-30,"分裂！","#ffb347",30);const sp=Math.sqrt(b.vx*b.vx+b.vy*b.vy)*.9;
 for(const a of[-.55,.55]){const c=Math.cos(a),s=Math.sin(a);const nb=newBall("mini",b.x,b.y,(b.vx*c-b.vy*s)/Math.max(1,Math.sqrt(b.vx*b.vx+b.vy*b.vy))*sp,(b.vx*s+b.vy*c)/Math.max(1,Math.sqrt(b.vx*b.vx+b.vy*b.vy))*sp,G.nid++);nb.split=true;S.balls.push(nb);G.shot.ballsOut++}}
function fever(b){AU.fever();G.slow=.75;G.zoom={x:b.x,y:b.y,t:.9};G.vig=1.2;float(b.x,b.y-60,`${G.shot.hits} 连撞！`,"#ffd84a",60);buzz(40)}
/* ---------- 特效 ---------- */
const FX={parts:[],floats:[],rings:[]};let SHAKE=0,HITSTOP=0;
function burst(x,y,col,n,spd){const k=Math.min(1.6,.5+spd/900);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(80+Math.random()*260)*k;FX.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,life:.35+Math.random()*.35,max:.7,col,sz:2+Math.random()*3})}}
function float(x,y,t,col,sz){FX.floats.push({x,y,t,col,sz,life:.9})}
function ring(x,y){FX.rings.push({x,y,life:.45})}
function kick(a){SHAKE=Math.max(SHAKE,a)}
function stop(t){HITSTOP=Math.max(HITSTOP,t)}
function buzz(ms){try{if(SET.vib&&navigator.vibrate)navigator.vibrate(ms)}catch(e){}}
/* ---------- 一球结束：算分 → 打怪 ---------- */
function shotEnd(){const sh=G.shot;G.state="tally";const pocket=sh.pocket||1;const dmg=sh.chips*sh.mult*pocket;sh.dmg=dmg;
 AU.bgm.heat=0;G.tally={t:0,sh,shown:0};
 const steps=[()=>{AU.tick(1)},()=>{AU.mult()},()=>{AU.coin();G.proj={x:360,y:1100,t:0}}];let i=0;
 const go=()=>{if(i<steps.length){steps[i]();G.tally.stage=++i;setTimeout(go,i===3?0:380)}};go();
 setTimeout(()=>{G.hp=Math.max(0,G.hp-dmg);G.monHit=1;AU.punch(dmg>G.hpMax*.3);kick(dmg>G.hpMax*.3?14:7);buzz(25);float(560,170,"-"+dmg.toLocaleString(),"#ff6b6b",58);
  G.score+=dmg;if(sh.hits>G.bestHits)G.bestHits=sh.hits;
  S.pegs.forEach(p=>{if(p.lit&&!p.dead&&p.k!=="s"){p.dead=true;p.fade=1}});
  setTimeout(()=>{G.tally=null;G.shot=null;
   if(G.hp<=0){G.state="win";AU.win();showOv(`<h2>打倒了 ${G.mon.n}！</h2><p>第 ${G.lv} 关通过</p><button class="btn gold" id="oNext">下一关</button>`);$("#oNext").onclick=()=>{AU.unlock();nextLevel()}}
   else if(G.shots<=0){G.state="lose";AU.lose();const best=Math.max(G.best,G.score);localStorage.setItem("nwp-best",best);G.best=best;
    showOv(`<h2>弹珠用完了</h2><p>打到第 ${G.lv} 关 · 总伤害 ${G.score.toLocaleString()}</p><p class="sm">最高 ${best.toLocaleString()}</p><button class="btn gold" id="oAgain">再来一局</button>`);$("#oAgain").onclick=()=>{AU.unlock();newGame()}}
   else{G.state="aim"}},900)},1250)}
/* ---------- 输入 ---------- */
let PTR=null;
function toWorld(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
cv.addEventListener("pointerdown",e=>{AU.unlock();if(G.state!=="aim")return;PTR=toWorld(e);setAim(PTR);cv.setPointerCapture(e.pointerId)});
cv.addEventListener("pointermove",e=>{if(!PTR||G.state!=="aim")return;PTR=toWorld(e);setAim(PTR)});
cv.addEventListener("pointerup",e=>{if(!PTR)return;PTR=null;shoot()});
cv.addEventListener("pointercancel",()=>{PTR=null});
function setAim([x,y]){G.aim=aimDir(x,y);const[dx,dy]=G.aim;G.preview=predict(S,G.queue[0],LAUNCH.x+dx*30,LAUNCH.y+dy*30,dx*SPEED,dy*SPEED,2)}
/* ---------- 主循环 ---------- */
let last=0,acc=0;
function frame(ts){requestAnimationFrame(frame);let dt=Math.min(.05,(ts-last)/1000||0);last=ts;
 if(G.slow){G.slow-=dt;}const scale=G.slow>0?.38:1;
 if(G.state==="fly"){if(HITSTOP>0){HITSTOP-=dt}else{acc+=dt*scale;let n=0;while(acc>=DT&&n<40){step(S,onEv);acc-=DT;n++}}
  G.shot.age=(G.shot.age||0)+dt;if(G.shot.age>14)S.balls.forEach(b=>{if(b.alive&&!b.ghost){b.ghost=true;b.vx*=.3}}); /* 保险：14 秒还没落袋，直接穿过钉子落下去 */
  if(!S.balls.some(b=>b.alive)){acc=0;shotEnd()}}
 for(const b of S.balls){if(!b.alive)continue;b.trail.push([b.x,b.y]);if(b.trail.length>14)b.trail.shift();b.rot=(b.rot||0)+b.vx*dt/b.r}
 const fd=dt*scale;FX.parts=FX.parts.filter(p=>(p.life-=dt)>0);FX.parts.forEach(p=>{p.x+=p.vx*fd;p.y+=p.vy*fd;p.vy+=900*fd;p.vx*=.98});
 FX.floats=FX.floats.filter(f=>(f.life-=dt)>0);FX.floats.forEach(f=>f.y-=40*dt);FX.rings=FX.rings.filter(r=>(r.life-=dt)>0);
 S.pegs.forEach(p=>{p.pop*=Math.pow(.0005,dt);if(p.fade)p.fade=Math.max(0,p.fade-dt*3)});S.pockets.forEach(p=>p.glow*=Math.pow(.05,dt));
 SHAKE*=Math.pow(.004,dt);if(G.zoom&&(G.zoom.t-=dt)<=0)G.zoom=null;if(G.vig)G.vig=Math.max(0,G.vig-dt);G.monHit=Math.max(0,G.monHit-dt*3);G.recoil=Math.max(0,(G.recoil||0)-dt*5);
 G.monShow+=(G.hp-G.monShow)*Math.min(1,dt*6);if(G.proj){G.proj.t+=dt/.35;if(G.proj.t>=1)G.proj=null}
 draw()}
/* ---------- 画 ---------- */
function draw(){const c=cx;c.save();c.setTransform(cv.width/W,0,0,cv.height/H,0,0);
 c.fillStyle="#1b1530";c.fillRect(0,0,W,H);if(IMG.bg.complete){c.globalAlpha=.35;c.drawImage(IMG.bg,0,0,W,H);c.globalAlpha=1}
 const g=c.createLinearGradient(0,240,0,H);g.addColorStop(0,"rgba(20,14,40,.55)");g.addColorStop(1,"rgba(10,8,24,.85)");c.fillStyle=g;c.fillRect(22,250,676,H-250);
 if(SHAKE>.3)c.translate((Math.random()-.5)*SHAKE,(Math.random()-.5)*SHAKE);
 if(G.zoom){const z=1+.07*Math.min(1,G.zoom.t*2);c.translate(G.zoom.x,G.zoom.y);c.scale(z,z);c.translate(-G.zoom.x,-G.zoom.y)}
 drawTop(c);
 /* 口袋 */
 S.pockets.forEach(p=>{const gl=p.glow,col=p.m>=5?"255,216,74":p.m>=2?"126,232,250":"255,255,255";c.fillStyle=`rgba(${col},${.08+gl*.35})`;c.fillRect(p.x1+3,1170,p.x2-p.x1-6,110);
  c.fillStyle=`rgba(${col},${.75+gl*.25})`;c.font=`900 ${p.m>=5?40:30}px 'NW Black','Noto Sans SC',sans-serif`;c.textAlign="center";c.fillText("×"+p.m,(p.x1+p.x2)/2,1238)});
 /* 墙、隔板、挡板 */
 c.lineCap="round";S.segs.forEach(s=>{c.strokeStyle=s.div?"#c9b48a":"#8a7a5c";c.lineWidth=(s.w||3)*2;c.beginPath();c.moveTo(s.x1,s.y1);c.lineTo(s.x2,s.y2);c.stroke()});
 /* 钉子 */
 for(const p of S.pegs){if(p.dead&&!p.fade)continue;const sc=1+.5*p.pop,r=(PEGS[p.k].dr||p.r)*sc;c.globalAlpha=p.dead?p.fade:1;
  if(p.lit||p.pop>.05){c.fillStyle=p.k==="g"?"rgba(255,216,74,.35)":"rgba(255,244,194,.28)";c.beginPath();c.arc(p.x,p.y,r+8+6*p.pop,0,7);c.fill()}
  const col=p.k==="g"?(p.lit?"#fff3a0":"#ffc928"):p.k==="b"?"#ff5a3c":p.k==="s"?"#56d8f5":(p.lit?"#fff6d6":"#b9a6e8");
  c.fillStyle=col;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();c.fillStyle="rgba(255,255,255,.55)";c.beginPath();c.arc(p.x-r*.3,p.y-r*.35,r*.35,0,7);c.fill();
  if(p.k==="b"){c.fillStyle="#2a0d06";c.font=`900 ${16*sc}px sans-serif`;c.textAlign="center";c.fillText("✸",p.x,p.y+6*sc)}
  if(p.k==="s"){c.strokeStyle="#e6fbff";c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,r*.55,0,7);c.stroke()}
  c.globalAlpha=1}
 /* 瞄准线 */
 if(G.state==="aim"&&G.preview){c.setLineDash([2,12]);c.lineWidth=5;c.strokeStyle="rgba(255,255,255,.75)";c.beginPath();G.preview.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([])}
 /* 弹珠 */
 for(const b of S.balls){if(!b.alive)continue;const T=b.T;
  for(let i=1;i<b.trail.length;i++){const a=i/b.trail.length;c.strokeStyle=T.tail;c.globalAlpha=a*.55;c.lineWidth=b.r*1.4*a;c.beginPath();c.moveTo(b.trail[i-1][0],b.trail[i-1][1]);c.lineTo(b.trail[i][0],b.trail[i][1]);c.stroke()}c.globalAlpha=1;
  drawBall(c,b.x,b.y,b.r,b.type,b.rot||0)}
 /* 发射台 */
 drawLauncher(c);
 /* 特效 */
 FX.rings.forEach(r=>{const k=1-r.life/.45;c.strokeStyle=`rgba(255,140,60,${1-k})`;c.lineWidth=10*(1-k)+2;c.beginPath();c.arc(r.x,r.y,20+k*120,0,7);c.stroke()});
 FX.parts.forEach(p=>{c.globalAlpha=Math.min(1,p.life*2.5);c.fillStyle=p.col;c.fillRect(p.x-p.sz/2,p.y-p.sz/2,p.sz,p.sz)});c.globalAlpha=1;
 FX.floats.forEach(f=>{c.globalAlpha=Math.min(1,f.life*2);c.font=`900 ${f.sz}px 'NW Black','Noto Sans SC',sans-serif`;c.textAlign="center";c.lineWidth=5;c.strokeStyle="rgba(20,10,30,.8)";c.strokeText(f.t,f.x,f.y);c.fillStyle=f.col;c.fillText(f.t,f.x,f.y)});c.globalAlpha=1;
 /* 这一球的分数 */
 if(G.shot)drawShot(c);
 if(G.proj){const t=G.proj.t,x=360+(560-360)*t,y=1100+(150-1100)*t-Math.sin(t*Math.PI)*120;c.fillStyle="#ffd84a";c.shadowColor="#ffd84a";c.shadowBlur=30;c.beginPath();c.arc(x,y,16,0,7);c.fill();c.shadowBlur=0}
 c.restore();
 if(G.vig>0){c.save();c.setTransform(cv.width/W,0,0,cv.height/H,0,0);const v=c.createRadialGradient(360,640,300,360,640,800);v.addColorStop(0,"rgba(255,200,60,0)");v.addColorStop(1,`rgba(255,200,60,${.35*Math.min(1,G.vig)})`);c.fillStyle=v;c.fillRect(0,0,W,H);c.restore()}}
function drawBall(c,x,y,r,type,rot){const T=BALLS[type],im=IMG[T.img];c.save();c.translate(x,y);c.rotate(rot*.25);
 c.fillStyle=T.col;c.beginPath();c.arc(0,0,r,0,7);c.fill();
 if(im&&im.complete&&im.naturalWidth){c.save();c.beginPath();c.arc(0,0,r-2,0,7);c.clip();const s=(r*2.6)/im.naturalWidth;const w=im.naturalWidth*s,h=im.naturalHeight*s;c.drawImage(im,-w/2,-r*1.05,w,h);c.restore()}
 c.strokeStyle="rgba(60,30,10,.55)";c.lineWidth=2.5;c.beginPath();c.arc(0,0,r,0,7);c.stroke();c.fillStyle="rgba(255,255,255,.35)";c.beginPath();c.arc(-r*.35,-r*.4,r*.28,0,7);c.fill();c.restore()}
function drawLauncher(c){const x=LAUNCH.x,y=LAUNCH.y;let ang=Math.PI/2;if(G.aim)ang=Math.atan2(G.aim[1],G.aim[0]);
 c.save();c.translate(x,y);c.rotate(ang-Math.PI/2);c.fillStyle="#5b4a7a";c.fillRect(-16,-6-(G.recoil||0)*-8,32,46);c.restore();
 c.fillStyle="#3a2d55";c.beginPath();c.arc(x,y,30,0,7);c.fill();c.strokeStyle="#c9b48a";c.lineWidth=4;c.stroke();
 if(G.state==="aim"&&G.queue[0])drawBall(c,x,y,BALLS[G.queue[0]].r,G.queue[0],0)}
function drawTop(c){/* 怪物 + 血条 */const m=G.mon,im=IMG[m.img];const hx=470,hy=40,hw=210;
 if(im&&im.complete){const s=Math.min(190/im.naturalHeight,200/im.naturalWidth);const w=im.naturalWidth*s,h=im.naturalHeight*s;c.save();const sh=G.monHit;c.translate(575+(Math.random()-.5)*16*sh,24);if(sh>.01){c.filter=`brightness(${1+sh*1.5})`}c.drawImage(im,-w/2,0,w,h);c.restore()}
 c.fillStyle="rgba(0,0,0,.5)";c.fillRect(hx,212,hw,18);const k=Math.max(0,G.monShow/G.hpMax);c.fillStyle=k>.5?"#7be36b":k>.25?"#ffc928":"#ff5a5a";c.fillRect(hx+2,214,(hw-4)*k,14);
 c.fillStyle="#fff";c.font="900 15px 'NW Black','Noto Sans SC',sans-serif";c.textAlign="center";c.fillText(`${(G.hp<=0?0:Math.max(G.hp,Math.round(G.monShow))).toLocaleString()} / ${G.hpMax.toLocaleString()}`,hx+hw/2,226);
 c.textAlign="left";c.fillStyle="#ffe7a8";c.font="44px 'NW Brush','Zhi Mang Xing',serif";c.fillText(`第 ${G.lv} 关`,36,70);c.fillStyle="#fff";c.font="900 18px 'NW Black','Noto Sans SC',sans-serif";c.fillText(G.mon.n,36,100);
 /* 剩下的弹珠 */
 c.font="900 16px 'NW Black','Noto Sans SC',sans-serif";c.fillStyle="#cfc3ee";c.fillText(`弹珠 ${G.shots}`,36,140);for(let i=0;i<Math.min(G.shots,6);i++){const t=G.queue[i];if(t)drawBall(c,52+i*46,176,i===0?18:15,t,0)}
 c.fillStyle="#a99bd0";c.font="900 14px 'NW Black','Noto Sans SC',sans-serif";c.fillText(G.queue[0]?BALLS[G.queue[0]].n+"："+BALLS[G.queue[0]].d:"",36,226)}
function drawShot(c){const sh=G.shot;const y=G.tally?640:300;c.textAlign="center";
 if(!G.tally){c.font="900 22px 'NW Black','Noto Sans SC',sans-serif";c.fillStyle="rgba(255,255,255,.9)";c.fillText(`${sh.hits} 连撞`,140,300);
  c.font="900 30px 'NW Black','Noto Sans SC',sans-serif";c.fillStyle="#7ee8fa";c.fillText(sh.chips,520,300);c.fillStyle="#fff";c.fillText("×",572,300);c.fillStyle="#ffd84a";c.fillText(sh.mult,615,300);return}
 const st=G.tally.stage||0;c.fillStyle="rgba(10,6,24,.72)";c.fillRect(60,560,600,170);c.strokeStyle="#c9b48a";c.lineWidth=3;c.strokeRect(60,560,600,170);
 c.font="900 26px 'NW Black','Noto Sans SC',sans-serif";c.fillStyle="#cfc3ee";c.fillText(`${sh.hits} 连撞`,360,598);
 c.font="900 46px 'NW Black','Noto Sans SC',sans-serif";const parts=[[String(sh.chips),"#7ee8fa"],[" × ","#fff"],[String(sh.mult),"#ffd84a"],[" × ","#fff"],["口袋 ×"+(sh.pocket||1),"#ffb36b"]].slice(0,st>=2?5:3);
 const ws=parts.map(([t])=>c.measureText(t).width),tot=ws.reduce((a,b)=>a+b,0);let x=360-tot/2;c.textAlign="left";parts.forEach(([t,col],i)=>{c.fillStyle=col;c.fillText(t,x,660);x+=ws[i]});c.textAlign="center";
 if(st>=3){c.font="900 40px 'NW Black','Noto Sans SC',sans-serif";c.fillStyle="#ff6b6b";c.fillText("= "+sh.dmg.toLocaleString()+" 伤害",360,712)}}
/* ---------- 界面 ---------- */
const SET={vib:true};
function showOv(h){const o=$("#ov");o.innerHTML=`<div class="box">${h}</div>`;o.classList.add("on")}
function hideOv(){$("#ov").classList.remove("on")}
function fit(){const dpr=Math.min(2,window.devicePixelRatio||1);const vw=innerWidth,vh=innerHeight;const s=Math.min(vw/W,vh/H);const w=W*s,h=H*s;
 cv.style.width=w+"px";cv.style.height=h+"px";cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
addEventListener("resize",fit);
$("#mute").onclick=e=>{e.stopPropagation();AU.on=!AU.on;$("#mute").textContent=AU.on?"🔊":"🔇"};
function start(){AU.unlock();AU.bgmStart();hideOv()}
fit();newGame();
showOv(`<h1>奶蛙弹珠</h1><p class="sub">手感原型 ${VER}</p><p>按住屏幕瞄准，松手发射。<br>撞到的钉子越多越好：<b class="y">金钉</b>加倍率，<b class="r">炸弹钉</b>会炸掉一片，<b class="c">弹簧钉</b>把球弹得更远。<br>最后掉进底下的口袋，<b class="y">×5</b> 在正中间。</p><button class="btn gold" id="oGo">点一下开始</button>`);
$("#oGo").onclick=start;
requestAnimationFrame(frame);
