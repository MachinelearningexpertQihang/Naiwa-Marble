/* ===================== 奶蛙弹珠 · 物理 =====================
   - 固定步长 240 次/秒，画面 60 帧：快球不会穿过钉子，也不会卡进钉子里
   - 只用 + - * / 和 Math.sqrt（IEEE 精确），同一个种子在所有手机上结果一样（每日挑战、回放）
   - 碰撞按真实的圆 / 线段算：蹭边轻轻偏，正面撞弹回来
   世界坐标：720 × 1280，y 向下 */
const W=720,H=1280,DT=1/240;
const PH={grav:1500,maxV:2600};
/* 可复现的随机数 */
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
/* 弹珠种类：半径、重力倍数、反弹、空气阻力、每撞一下的筹码倍数 */
const BALLS={
 frog:{n:"奶蛙",img:"nw",r:21,g:1,e:.66,drag:.0006,chip:1,col:"#ffd75e",tail:"#ffe08a",d:"普通弹珠，撞钉子加筹码"},
 chick:{n:"奶鸡",img:"ck",r:19,g:.86,e:.74,drag:.0009,chip:1,col:"#ffb347",tail:"#ff9a3c",d:"第一次撞到钉子，分裂成 3 颗"},
 horse:{n:"奶马",img:"hr",r:24,g:1.18,e:.48,drag:.0004,chip:2,col:"#e9c46a",tail:"#c9a227",d:"又大又沉，撞一下算两下"},
 mini:{n:"小奶鸡",img:"ck",r:13,g:.86,e:.74,drag:.0009,chip:1,col:"#ffb347",tail:"#ff9a3c",d:""}};
/* 钉子种类：半径、反弹系数（>1 会加速） */
const PEGS={n:{r:12,e:1},g:{r:12,e:1},b:{r:12,e:1,dr:15},s:{r:12,e:1.22,dr:15}}; /* 碰撞一律按 12 算（dr 只是画得大一点），保证缝隙够宽 */
const SEG_E=.55; /* 墙和隔板 */
function newBall(type,x,y,vx,vy,id){const T=BALLS[type];return{id,type,x,y,vx,vy,r:T.r,T,alive:true,hits:0,split:false,still:0,trail:[],born:0}}
/* 一步物理。ev(kind,ball,obj,speed) 回调用来计分、发声、出特效 */
function step(S,ev){
 for(const b of S.balls){if(!b.alive)continue;const T=b.T;
  b.vy+=PH.grav*T.g*DT;const sp2=b.vx*b.vx+b.vy*b.vy;
  const k=1-T.drag*Math.sqrt(sp2)*DT;b.vx*=k;b.vy*=k;
  if(sp2>PH.maxV*PH.maxV){const s=PH.maxV/Math.sqrt(sp2);b.vx*=s;b.vy*=s}
  b.x+=b.vx*DT;b.y+=b.vy*DT;
  /* 钉子 */
  if(!b.ghost)for(const p of S.pegs){if(p.dead)continue;const dx=b.x-p.x,dy=b.y-p.y,R=b.r+p.r;if(dx>R||dx<-R||dy>R||dy<-R)continue;const d2=dx*dx+dy*dy;if(d2>=R*R||d2===0)continue;
   const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;b.x=p.x+nx*R;b.y=p.y+ny*R;const vn=b.vx*nx+b.vy*ny;if(vn>=0)continue;
   const imp=-vn;/* 撞得越狠弹得越多，慢慢蹭就少弹：节奏一直是脆的 */
   let e=T.e*PEGS[p.k].e*(.82+.18*Math.min(1,imp/900));
   b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;
   const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty;b.vx-=vt*tx*.04;b.vy-=vt*ty*.04;/* 一点点摩擦 */
   const out=b.vx*nx+b.vy*ny;if(out<70){b.vx+=nx*(70-out);b.vy+=ny*(70-out)}/* 不会贴在钉子上 */
   if(ny<-.9&&b.vx*b.vx<90*90){const sg=nx>.02?1:nx<-.02?-1:(S.rnd()<.5?-1:1);b.vx+=sg*55}/* 正好顶在钉子正上方：往旁边滑下去，不会立在上面 */
   if(imp>25&&(p.cd[b.id]||0)<=S.t)ev("peg",b,p,imp);p.cd[b.id]=S.t+.06}
  /* 线段：墙、隔板、斜挡板 */
  for(const s of S.segs){const ex=s.x2-s.x1,ey=s.y2-s.y1,L2=ex*ex+ey*ey;let u=((b.x-s.x1)*ex+(b.y-s.y1)*ey)/L2;u=u<0?0:u>1?1:u;
   const cx=s.x1+ex*u,cy=s.y1+ey*u,dx=b.x-cx,dy=b.y-cy,d2=dx*dx+dy*dy,R=b.r+(s.w||0);if(d2>=R*R||d2===0)continue;
   const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;b.x=cx+nx*R;b.y=cy+ny*R;const vn=b.vx*nx+b.vy*ny;if(vn>=0)continue;
   const e=(s.e||SEG_E);b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;b.vx*=.995;if(-vn>120)ev("wall",b,s,-vn)}
  /* 弹珠互撞（奶鸡分裂后） */
  for(const c of S.balls){if(c===b||!c.alive||c.id<b.id)continue;const dx=b.x-c.x,dy=b.y-c.y,R=b.r+c.r,d2=dx*dx+dy*dy;if(d2>=R*R||d2===0)continue;
   const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,ov=(R-d)/2;b.x+=nx*ov;b.y+=ny*ov;c.x-=nx*ov;c.y-=ny*ov;
   const rv=(b.vx-c.vx)*nx+(b.vy-c.vy)*ny;if(rv>=0)continue;const ma=b.r*b.r,mb=c.r*c.r,j=-(1.8)*rv/(1/ma+1/mb);
   b.vx+=j/ma*nx;b.vy+=j/ma*ny;c.vx-=j/mb*nx;c.vy-=j/mb*ny}
  /* 卡住了（几乎不动超过 0.8 秒）：轻轻推一下 */
  /* 卡住了（0.6 秒里几乎没挪窝）：往旁边推一下 */
  if(!b.anc||S.t-b.anc.t>.6){if(b.anc&&Math.abs(b.x-b.anc.x)+Math.abs(b.y-b.anc.y)<10){b.vx+=(S.rnd()<.5?-1:1)*(120+S.rnd()*80);b.vy+=40}b.anc={x:b.x,y:b.y,t:S.t}}
  /* 落袋 */
  if(b.y>S.floor-b.r){b.alive=false;let i=0;for(let k=0;k<S.pockets.length;k++)if(b.x>=S.pockets[k].x1)i=k;ev("pocket",b,S.pockets[i],0)}
  if(b.x<-60||b.x>W+60){b.alive=false;ev("pocket",b,S.pockets[0],0)}}
 S.t+=DT}
/* 瞄准预测：用同一套物理把一颗假弹珠往前推，记下路线，撞到第 2 次就停 */
function predict(S,type,x,y,vx,vy,maxHits){const G={balls:[newBall(type,x,y,vx,vy,-1)],pegs:S.pegs,segs:S.segs,pockets:S.pockets,floor:S.floor,t:0,rnd:()=>.5};
 const pts=[[x,y]];let hits=0;const cd=new Map();const ev=(k,b,p)=>{if(k==="peg"||k==="wall"){hits++;pts.push([b.x,b.y])}};
 const saved=S.pegs.map(p=>p.cd);S.pegs.forEach(p=>p.cd={});
 for(let i=0;i<240*1.4&&hits<maxHits&&G.balls[0].alive;i++){step(G,ev);if(i%6===0)pts.push([G.balls[0].x,G.balls[0].y])}
 pts.push([G.balls[0].x,G.balls[0].y]);S.pegs.forEach((p,i)=>p.cd=saved[i]);return pts}
