/* ===================== 奶蛙弹珠 · 物理 =====================
   固定步长 1/120 秒的圆形物理：重力、弹性、钉子、墙、底下的隔板。
   不碰界面：game.js 用它画画面，机器人也用它来「预演」一发。 */
const BW=720,BH=860,LX=360,LY=46,SHOOT_V=920,GRAV=1500,PEG_R=11,EXIT_Y=BH+30;
const BK_TOP=770;   // 底下格子的隔板从这里往下
let PRNG=Math.random;
function mkRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}

/* 钉子布局：交错排列，挖掉一些洞，再撒特殊钉 */
function makePegs(rng,opt={}){const P=[];const rows=11,top=170,gap=52,sx=64;
 const shape=Math.floor(rng()*3);
 for(let r=0;r<rows;r++){const off=r%2?sx/2:0;for(let x=40+off;x<=BW-40;x+=sx){const y=top+r*gap;
   if(shape===1&&Math.abs(x-BW/2)<(rows-r)*18&&r<6)continue;        // 上面开个 V 口
   if(shape===2&&Math.hypot(x-BW/2,y-430)<90)continue;               // 中间一个空洞
   if(rng()<.12)continue;P.push({x,y,r:PEG_R,k:"n",alive:true,hit:false})}}
 const put=(k,n)=>{for(let i=0;i<n;i++){const c=P.filter(p=>p.k==="n");if(!c.length)return;c[Math.floor(rng()*c.length)].k=k}};
 put("crit",2);put("refresh",1);put("bomb",2);put("gold",2);if(opt.stone)put("stone",opt.stone);
 return P}
function addStones(P,rng,n){const c=P.filter(p=>p.alive&&p.k==="n");for(let i=0;i<n&&c.length;i++){const j=Math.floor(rng()*c.length);c[j].k="stone";c.splice(j,1)}}

const DIV_X=[1,2,3,4].map(i=>i*BW/5);
/* 一发：world = {pegs, balls, shot, t}；step() 推进 1/120 秒 */
function newShot(pegs,m,ang,ctx){const v={vx:Math.cos(ang)*SHOOT_V,vy:Math.sin(ang)*SHOOT_V};
 const W={pegs,balls:[],t:0,ev:[],ctx,shot:{hits:0,dmg:0,add:0,critX:1,gold:0,refresh:false,wall:0,bucket:null,firstDone:false,coinN:0}};
 W.balls.push(mkBall(LX,LY,v.vx,v.vy,m));return W}
function mkBall(x,y,vx,vy,m){return{x,y,vx,vy,r:m.r,m,e:m.e||.62,g:m.g||1,pierce:m.pierce||0,split:m.split||0,eggN:0,slow:0,alive:true,id:Math.random()}}

function hitPeg(W,p,b,why){if(p.hit||!p.alive)return false;p.hit=true;const S=W.shot,C=W.ctx;
 if(p.k==="stone"){W.ev.push({t:"stone",x:p.x,y:p.y});return true}
 let d=b?b.m.dmg:C.baseDmg;d+=C.dmgPlus||0;if(!S.firstDone){S.firstDone=true;d+=C.firstBonus||0}if(S.hits>=30)d+=C.comboPlus||0;
 S.hits++;S.dmg+=d;W.ev.push({t:"hit",x:p.x,y:p.y,d,k:p.k,n:S.hits,why});
 if(p.k==="crit"){S.critX=Math.max(S.critX,C.critX||2);W.ev.push({t:"crit",x:p.x,y:p.y})}
 else if(p.k==="gold"){S.gold+=1+(C.goldPlus||0);W.ev.push({t:"gold",x:p.x,y:p.y})}
 else if(p.k==="refresh"){S.refresh=true;W.ev.push({t:"refresh",x:p.x,y:p.y})}
 else if(p.k==="bomb")explode(W,p.x,p.y,C.bombR||85,b);
 if(b&&b.m.coin){S.coinN++;if(S.coinN%b.m.coin===0){S.gold++;W.ev.push({t:"gold",x:p.x,y:p.y})}}
 if(b&&b.m.every){b.eggN++;if(b.eggN%b.m.every===0)explode(W,p.x,p.y,90,b)}
 return true}
function explode(W,x,y,R,b){W.ev.push({t:"boom",x,y,R});for(const q of W.pegs){if(q.alive&&!q.hit&&Math.hypot(q.x-x,q.y-y)<R)hitPeg(W,q,b,"boom")}}

function step(W,dt=1/120){W.t+=dt;const S=W.shot;
 for(const b of W.balls){if(!b.alive)continue;
  b.vy+=GRAV*b.g*dt;const sp=Math.hypot(b.vx,b.vy);if(sp>1700){b.vx*=1700/sp;b.vy*=1700/sp}
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  // 墙
  if(b.x<b.r){b.x=b.r;if(b.vx<0){b.vx=-b.vx*.8;S.wall++;W.ev.push({t:"wall",x:b.x,y:b.y})}}
  if(b.x>BW-b.r){b.x=BW-b.r;if(b.vx>0){b.vx=-b.vx*.8;S.wall++;W.ev.push({t:"wall",x:b.x,y:b.y})}}
  if(b.y<b.r){b.y=b.r;if(b.vy<0)b.vy=-b.vy*.6}
  // 钉子
  for(const p of W.pegs){if(!p.alive)continue;const dx=b.x-p.x,dy=b.y-p.y,rr=b.r+p.r;if(dx*dx+dy*dy>=rr*rr)continue;const d=Math.sqrt(dx*dx+dy*dy)||.01;
   const fresh=!p.hit&&p.k!=="stone";
   if(fresh&&b.pierce>0){b.pierce--;hitPeg(W,p,b,"pierce");continue}
   const nx=dx/d,ny=dy/d;b.x=p.x+nx*(rr+.1);b.y=p.y+ny*(rr+.1);const vn=b.vx*nx+b.vy*ny;
   if(vn<0){b.vx-=(1+b.e)*vn*nx;b.vy-=(1+b.e)*vn*ny;b.vx*=.985;b.vy*=.985;b.vx+=(PRNG()-.5)*8}
   const was=p.hit;hitPeg(W,p,b);
   if(!was&&b.split>0){const n=b.split;b.split=0;for(let i=1;i<n;i++){const a=Math.atan2(b.vy,b.vx)+(i%2?.6:-.6)*Math.ceil(i/2);const s=Math.hypot(b.vx,b.vy)*.9;const c=mkBall(b.x,b.y,Math.cos(a)*s,Math.sin(a)*s,b.m);c.split=0;c.pierce=0;W.balls.push(c)}W.ev.push({t:"split",x:b.x,y:b.y,n})}}
  // 底下的隔板（竖着的短墙）
  if(b.y>BK_TOP-b.r){for(const x of DIV_X){const dx=b.x-x;if(Math.abs(dx)<b.r+4){if(b.y<BK_TOP){const dy=b.y-BK_TOP;const d=Math.hypot(dx,dy);if(d<b.r+4){const nx=dx/(d||1),ny=dy/(d||1);b.x=x+nx*(b.r+4.1);b.y=BK_TOP+ny*(b.r+4.1);const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.5*vn*nx;b.vy-=1.5*vn*ny}}}
     else{b.x=x+Math.sign(dx||1)*(b.r+4.1);b.vx=-b.vx*.5}}}}
  // 卡住了：一直很慢 → 推一把；太久 → 直接掉下去
  if(Math.hypot(b.vx,b.vy)<40){b.slow+=dt;if(b.slow>.8){b.vx+=(PRNG()-.5)*500;b.vy=-200;b.slow=0;W.ev.push({t:"nudge",x:b.x,y:b.y})}}else b.slow=0;
  // 一直没往下走（卡在两颗钉中间来回弹）→ 3 秒后往旁边拨一下
  if(b.y>(b.maxY||0)+4){b.maxY=b.y;b.prog=0}else{b.prog=(b.prog||0)+dt;if(b.prog>2.5){b.prog=0;b.vx=(PRNG()<.5?-1:1)*(260+PRNG()*200);b.vy=60;b.x+=Math.sign(b.vx)*3;W.ev.push({t:"nudge",x:b.x,y:b.y})}}
  if(b.y>EXIT_Y){b.alive=false;const k=Math.max(0,Math.min(4,Math.floor(b.x/(BW/5))));if(S.bucket===null)S.bucket=k;W.ev.push({t:"exit",x:b.x,k})}}
 if(W.t>18)for(const b of W.balls)b.alive=false;
 return W.balls.some(b=>b.alive)}

/* 预演：用一份钉子的副本把一发跑完，返回大概伤害（机器人瞄准用） */
function simulate(pegs,m,ang,ctx){const save=PRNG;PRNG=mkRng(7);const cp=pegs.map(p=>({...p}));const W=newShot(cp,m,ang,ctx);let n=0;while(step(W)&&n<2400)n++;PRNG=save;return W.shot}

/* 瞄准线：不撞钉子的抛物线，碰到第一颗钉就停 */
function aimPath(ang,pegs,m){const pts=[];let x=LX,y=LY,vx=Math.cos(ang)*SHOOT_V,vy=Math.sin(ang)*SHOOT_V;const dt=1/90;
 for(let i=0;i<120;i++){vy+=GRAV*(m.g||1)*dt;x+=vx*dt;y+=vy*dt;if(x<m.r||x>BW-m.r){vx=-vx;x=Math.max(m.r,Math.min(BW-m.r,x))}pts.push([x,y]);if(pegs.some(p=>p.alive&&Math.hypot(p.x-x,p.y-y)<p.r+m.r))break;if(y>BH)break}return pts}

if(typeof module!=="undefined")module.exports={makePegs,newShot,step,simulate,mkRng,BW,BH};
