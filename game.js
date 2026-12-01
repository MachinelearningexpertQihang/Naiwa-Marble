/* ===================== 奶蛙弹珠 · 游戏 =====================
   竖屏 720×1280。上面是敌人，中间是钉板，拖动瞄准、松手发射。
   一局：12 个点（战斗 / 精英 / 奶茶铺 / 泉水）+ 奶蛙大魔王。 */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const IMG=k=>"img/"+k+".webp";
const VER="0.1";
const rnd=()=>Math.random(),ri=n=>Math.floor(rnd()*n),pick=a=>a[ri(a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const M=Object.assign({best:0,bestShot:0,wins:0,runs:0,hint:0,sfx:1},(()=>{try{return JSON.parse(localStorage.getItem("nb-meta")||"{}")}catch(e){return{}}})());
const saveMeta=()=>{try{localStorage.setItem("nb-meta",JSON.stringify(M))}catch(e){}};
let R=null,F=null;          // R：这一局；F：这一场战斗
let BOT=false;              // 测试用：自动瞄准

/* ---------- 适配：竖屏 720×1280；横屏两边模糊背景 ---------- */
let SCALE=1;
let STH=1280;
function fit(){const st=$("#stage");const W=innerWidth,H=innerHeight;STH=Math.round(Math.max(1280,Math.min(1600,720*H/W)));SCALE=Math.min(W/720,H/STH);st.style.height=STH+"px";st.style.setProperty("--h",STH+"px");st.style.transform=`translate(${(W-720*SCALE)/2}px,${(H-STH*SCALE)/2}px) scale(${SCALE})`;sizeCanvas()}
addEventListener("resize",fit);
function show(id){$$(".scr").forEach(e=>e.classList.toggle("on",e.id===id))}
function ov(html,cls=""){const o=$("#ov");o.className="on "+cls;o.innerHTML=html}
function closeOv(){const o=$("#ov");o.className="";o.innerHTML=""}
function toast(t,ms=1800){const d=$("#toast");d.innerHTML=t;d.classList.remove("on");void d.offsetWidth;d.classList.add("on");clearTimeout(d._t);d._t=setTimeout(()=>d.classList.remove("on"),ms)}
function setBg(k){$("#bgPic").style.backgroundImage=`url(img/bg/${k}.jpg)`;document.body.style.setProperty("--bg",`url(img/bg/${k}.jpg)`)}
const music=k=>{try{bgm(k)}catch(e){}};

/* ---------- 标题 ---------- */
function titleScreen(){show("title");setBg("castle");music("title");
 $("#title").innerHTML=`<div class="tLogo"><b>奶蛙弹珠</b><small>弹一弹 · 肉鸽</small></div><div class="tBalls">${["nw","ck","hr","eg","kn"].map((k,i)=>`<i style="--i:${i}"><img src="${IMG(k)}"></i>`).join("")}</div>
 <button class="btn gold big" id="tGo">开始</button><div class="tRow"><button class="btn dark sm" id="tSet">设置</button><button class="btn dark sm" id="tRank">排行榜</button></div>
 <div class="tBest">${M.best?`走得最远 <b>${M.best}</b> 关　最痛一球 <b>${M.bestShot.toLocaleString()}</b>　通关 <b>${M.wins}</b> 次`:"拖动瞄准，松手发射。把钉子撞个遍！"}</div><div class="tVer">v${VER} · 奶蛙工作室</div>`;
 $("#tGo").onclick=()=>{au();SFX.click();newRun()};$("#tSet").onclick=()=>{au();settings()};$("#tRank").onclick=()=>{au();SFX.click();if(typeof rankScreen==="function")rankScreen()}}
function settings(){ov(`<div class="box"><h2>设置</h2><div class="setRow"><span>音乐</span><button class="btn sm ${MU.on?"gold":"dark"}" id="sMu">${MU.on?"开":"关"}</button></div><div class="setRow"><span>音效</span><button class="btn sm ${M.sfx?"gold":"dark"}" id="sFx">${M.sfx?"开":"关"}</button></div><button class="btn" onclick="closeOv()">关上</button></div>`);
 $("#sMu").onclick=()=>{muToggle();settings()};$("#sFx").onclick=()=>{M.sfx=M.sfx?0:1;AU.on=!!M.sfx;saveMeta();settings()}}

/* ---------- 一局 ---------- */
function newRun(){R={hp:80,max:80,gold:20,bag:[{k:"frog",lv:0},{k:"frog",lv:0},{k:"chick",lv:0},{k:"horse",lv:0}],relics:[],node:0,shield:0,stats:{maxShot:0,dmg:0,shots:0,kills:0}};M.runs++;saveMeta();mapScreen()}
const has=k=>R&&R.relics.includes(k);

function mapScreen(){show("map");setBg("swamp");music("play");
 $("#map").innerHTML=`<div class="mpHead">${hud()}</div><h2 class="mpT">冒险路线</h2><div class="route">${ROUTE.map((n,i)=>`<div class="node ${n.t} ${i<R.node?"done":i===R.node?"now":""}"><i>${NODE_IC[n.t]}</i><span>${i+1}. ${NODE_N[n.t]}</span></div>`).join("")}</div>
 <button class="btn gold big" id="mGo">${NODE_N[ROUTE[R.node].t]}　→</button>`;
 const now=$(".node.now");if(now)now.scrollIntoView({block:"center"});
 $("#mGo").onclick=()=>{SFX.click();const n=ROUTE[R.node];if(n.t==="shop")shop();else if(n.t==="rest")rest();else startFight(n)}}
function hud(){return`<div class="hud"><div class="hpB"><i style="width:${R.hp/R.max*100}%"></i><span>♥ ${R.hp} / ${R.max}</span></div><span class="gd">◆ ${R.gold}</span><span class="rl">${R.relics.map(k=>`<img src="${IMG(RELICS[k].img)}" title="${RELICS[k].n}">`).join("")}</span></div>`}

/* ---------- 战斗 ---------- */
function startFight(node){const id=pick(node.pool),E=ENEMIES[id];const k=E.boss?1.25:1+R.node*.07;
 F={id,E,n:E.n,img:E.img,hp:Math.round(E.hp*k),max:Math.round(E.hp*k),atk:E.atk,cd:E.cd,cdMax:E.cd,armor:0,phase:1,elite:!!E.elite,boss:!!E.boss,
  pegs:makePegs(Math.random),pile:shuffle(R.bag.slice()),shots:0,over:false,shooting:false,ang:Math.PI/2};
 R.shield=has("shield")?12:0;
 show("fight");setBg(F.boss?"final":F.elite?"lava":["swamp","forest","castle","sky"][Math.min(3,Math.floor(R.node/3))]);music(F.boss?"final":F.elite?"boss":"play");
 renderFight();drawLoop();
 if(!M.hint){M.hint=1;saveMeta();ov(`<div class="box hint"><h2>怎么玩</h2><p>在钉板上<b>拖动</b>瞄准，<b>松手</b>发射。</p><p>弹珠每撞一颗钉就打一次伤害。<b class="r">红钉</b>暴击，<b class="k">黑钉</b>爆炸，<b class="b">蓝钉</b>把钉板刷满，<b class="y">金钉</b>给金币。</p><p>敌人头上写着几发之后打你，赶紧把它打倒！</p><button class="btn gold" onclick="closeOv()">开打</button></div>`)}
 if(BOT)setTimeout(botShoot,500)}
function curMarble(){if(!F.pile.length)F.pile=shuffle(R.bag.slice());return F.pile[0]}
function shotCtx(){const c={critX:has("crit3")?3:2,goldPlus:has("coin")?2:0,bombR:has("boom")?125:85,firstBonus:has("first")?10:0,comboPlus:has("combo")?2:0,dmgPlus:has("champ")?1:0};return c}
function renderFight(){if(!F)return;const E=F;
 $("#fTop").innerHTML=hud();
 $("#foe").innerHTML=`<div class="foeImg ${F.boss?"boss":F.elite?"elite":""}"><img src="${IMG(F.img)}"></div><div class="foeInfo"><b>${F.n}${F.elite?" <em>精英</em>":""}${F.boss?" <em>首领</em>":""}</b>
  <div class="hpB foe"><i style="width:${Math.max(0,F.hp)/F.max*100}%"></i><span>${Math.max(0,F.hp)} / ${F.max}</span></div>${F.armor?`<div class="armor">护甲 ${F.armor}</div>`:""}
  <div class="intent ${F.cd<=1?"hot":""}">${F.cd<=1?"下一发之后":F.cd+" 发之后"}攻击 <b>${F.atk}</b>${skillTxt()}</div></div><div id="foeSay"></div>`;
 const m=curMarble(),nx=F.pile.slice(1,4);
 $("#bag").innerHTML=`<div class="bNow"><i style="--c:${MARBLES[m.k].c}"><img src="${IMG(MARBLES[m.k].img)}"></i><div><b>${mName(m)}</b><small>${mDesc(m)}</small></div></div><div class="bNext">${nx.map(x=>`<i style="--c:${MARBLES[x.k].c}"><img src="${IMG(MARBLES[x.k].img)}"></i>`).join("")}<span>弹珠袋 ${R.bag.length}</span></div>${R.shield?`<div class="shield">护盾 ${R.shield}</div>`:""}`}
function skillTxt(){const s=F.E.skill;return s==="armor"?"，再加护甲":s==="stone"?"，把钉子变成石头":s==="grow"?"，越打越凶":s==="boss"?(F.phase>1?"，召唤石头 + 护甲":""):""}

/* ---------- 画钉板 ---------- */
const CV={c:null,x:null,q:2,img:{},parts:[],nums:[],flash:0,shake:0};
function sizeCanvas(){const c=$("#board");if(!c)return;const q=Math.max(1,Math.min(2,(devicePixelRatio||1)*SCALE*1.05));CV.q=q;c.width=Math.round(BW*q);c.height=Math.round(BH*q);CV.c=c;CV.x=c.getContext("2d")}
function imgOf(k){if(!CV.img[k]){const im=new Image();im.src=IMG(k);CV.img[k]=im}return CV.img[k]}
const PEG_COL={n:"#7bd06b",crit:"#ff3b3b",refresh:"#3aa0ff",bomb:"#2a2a2a",gold:"#ffc83d",stone:"#8a8a8a"};
const PEG_TX={crit:"暴",refresh:"刷",bomb:"炸",gold:"金"};
let RAF=0;
function drawLoop(){cancelAnimationFrame(RAF);const tick=()=>{if(!F||F.over&&!F.shooting){draw();return}draw();RAF=requestAnimationFrame(tick)};RAF=requestAnimationFrame(tick)}
function draw(){const x=CV.x;if(!x||!F)return;const q=CV.q;x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,BW,BH);
 let sx=0,sy=0;if(CV.shake>0){sx=(Math.random()-.5)*CV.shake;sy=(Math.random()-.5)*CV.shake;CV.shake*=.88;if(CV.shake<.4)CV.shake=0}x.translate(sx,sy);
 // 底板
 x.fillStyle="rgba(20,12,18,.55)";x.fillRect(0,0,BW,BH);
 // 底下的格子
 for(let i=0;i<5;i++){const B=BUCKETS[i],x0=i*BW/5;const on=F.lastBucket===i&&F.bucketT>0;x.fillStyle=on?"rgba(255,200,60,.45)":i%2?"rgba(255,255,255,.06)":"rgba(255,255,255,.1)";x.fillRect(x0+4,BK_TOP,BW/5-8,BH-BK_TOP);
  x.fillStyle=B.k==="mul"?"#ff6b6b":B.k==="gold"?"#ffc83d":"#7dd3ff";x.font="bold 26px NPixel, sans-serif";x.textAlign="center";x.fillText(B.n,x0+BW/10,BK_TOP+56)}
 if(F.bucketT>0)F.bucketT-=1/60;
 x.fillStyle="#c99a52";for(const dx of DIV_X)x.fillRect(dx-4,BK_TOP,8,BH-BK_TOP);
 // 发射器
 const W=F.W;
 if(!F.shooting&&!F.over){const m=mStat(curMarble());const pts=aimPath(F.ang,F.pegs,m);pts.forEach((p,i)=>{x.globalAlpha=.95-.5*i/pts.length;x.fillStyle="#fff";x.beginPath();x.arc(p[0],p[1],4.2,0,7);x.fill()});x.globalAlpha=1;const e=pts[pts.length-1];if(e){x.beginPath();x.arc(e[0],e[1],m.r,0,7);x.lineWidth=3;x.strokeStyle="rgba(255,255,255,.8)";x.setLineDash([6,5]);x.stroke();x.setLineDash([])}}
 x.save();x.translate(LX,LY);x.rotate(F.ang-Math.PI/2);x.fillStyle="#3e2b1d";x.fillRect(-14,-6,28,40);x.fillStyle="#c99a52";x.fillRect(-10,20,20,16);x.restore();
 x.beginPath();x.arc(LX,LY,24,0,7);x.fillStyle="#2c1e15";x.fill();x.lineWidth=4;x.strokeStyle="#c99a52";x.stroke();
 if(!F.shooting&&!F.over){const m=curMarble();drawBall(x,LX,LY,MARBLES[m.k].img,MARBLES[m.k].c,mStat(m).r)}
 // 钉子
 for(const p of F.pegs){if(!p.alive)continue;const c=PEG_COL[p.k];x.globalAlpha=p.hit?.45:1;
  x.beginPath();x.arc(p.x,p.y,p.r+(p.hit?2:0),0,7);x.fillStyle=c;x.fill();x.lineWidth=2.5;x.strokeStyle=p.hit?"#fff":"rgba(0,0,0,.45)";x.stroke();
  if(p.k==="n"){x.fillStyle="#fff";x.beginPath();x.arc(p.x-4,p.y-3,3.2,0,7);x.arc(p.x+4,p.y-3,3.2,0,7);x.fill();x.fillStyle="#111";x.beginPath();x.arc(p.x-4,p.y-3,1.5,0,7);x.arc(p.x+4,p.y-3,1.5,0,7);x.fill()}
  else if(PEG_TX[p.k]){x.fillStyle=p.k==="gold"?"#5a3a00":"#fff";x.font="bold 15px NPixel, sans-serif";x.textAlign="center";x.fillText(PEG_TX[p.k],p.x,p.y+5)}
  else if(p.k==="stone"){x.strokeStyle="#555";x.beginPath();x.moveTo(p.x-5,p.y-4);x.lineTo(p.x+3,p.y+5);x.stroke()}
  x.globalAlpha=1}
 // 弹珠
 if(W)for(const b of W.balls)if(b.alive)drawBall(x,b.x,b.y,b.m.img,b.m.c,b.r);
 // 火花和数字
 CV.parts=CV.parts.filter(p=>(p.t-=1/60)>0);for(const p of CV.parts){p.x+=p.vx/60;p.y+=p.vy/60;p.vy+=600/60;x.globalAlpha=Math.min(1,p.t*2);x.fillStyle=p.c;x.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}x.globalAlpha=1;
 CV.nums=CV.nums.filter(n=>(n.t-=1/60)>0);for(const n of CV.nums){n.y-=40/60;x.globalAlpha=Math.min(1,n.t*2);x.font=`bold ${n.big?30:22}px NPixel, sans-serif`;x.textAlign="center";x.lineWidth=4;x.strokeStyle="#000";x.strokeText(n.s,n.x,n.y);x.fillStyle=n.c||"#fff";x.fillText(n.s,n.x,n.y)}x.globalAlpha=1;
 // 本发计数
 if(F.shooting&&W){const S=W.shot;x.font="bold 34px NPixel, sans-serif";x.textAlign="right";x.lineWidth=5;x.strokeStyle="#000";const t=`${S.hits} 钉 · ${S.dmg}${S.critX>1?` ×${S.critX}`:""}`;x.strokeText(t,BW-16,40);x.fillStyle=S.critX>1?"#ff6b6b":"#ffd23f";x.fillText(t,BW-16,40)}
 if(CV.flash>0){x.fillStyle=`rgba(255,80,80,${CV.flash})`;x.fillRect(-20,-20,BW+40,BH+40);CV.flash-=.04}
 x.setTransform(1,0,0,1,0,0)}
function drawBall(x,cx,cy,img,c,r){x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.fillStyle=c;x.fill();x.clip();const im=imgOf(img);if(im.complete&&im.naturalWidth)x.drawImage(im,cx-r*1.15,cy-r*1.15,r*2.3,r*2.3);x.restore();x.beginPath();x.arc(cx,cy,r,0,7);x.lineWidth=3;x.strokeStyle="#fff";x.stroke()}
function spark(px,py,c,n=8,sp=260){for(let i=0;i<n;i++){const a=Math.random()*7;CV.parts.push({x:px,y:py,vx:Math.cos(a)*sp*Math.random(),vy:Math.sin(a)*sp*Math.random()-120,t:.5+Math.random()*.3,c,s:4+Math.random()*4})}}

/* ---------- 瞄准和发射 ---------- */
function boardXY(e){const r=CV.c.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*BW,y:(e.clientY-r.top)/r.height*BH}}
function aimAt(p){let a=Math.atan2(p.y-LY,p.x-LX);if(a<0)a=p.x<LX?Math.PI*.96:Math.PI*.04;F.ang=Math.max(Math.PI*.04,Math.min(Math.PI*.96,a))}
function bindBoard(){const c=$("#board");let down=false;
 c.addEventListener("pointerdown",e=>{if(!F||F.shooting||F.over||$("#ov.on"))return;down=true;au();aimAt(boardXY(e));try{c.setPointerCapture(e.pointerId)}catch(x){}});
 c.addEventListener("pointermove",e=>{if(down&&F&&!F.shooting)aimAt(boardXY(e))});
 const up=e=>{if(!down)return;down=false;if(F&&!F.shooting&&!F.over)shoot()};c.addEventListener("pointerup",up);c.addEventListener("pointercancel",()=>{down=false})}
async function shoot(){if(F.shooting||F.over)return;F.shooting=true;R.stats.shots++;const m=curMarble();const st=Object.assign(mStat(m),{img:MARBLES[m.k].img,c:MARBLES[m.k].c});
 const W=newShot(F.pegs,st,F.ang,shotCtx());F.W=W;SFX.slide&&SFX.slide();drawLoop();
 let acc=0,last=performance.now(),slow=1,hitN=0;
 await new Promise(res=>{const loop=now=>{let dt=Math.min(.05,(now-last)/1000);last=now;
   // 快进：一发拖太久就加速；慢动作：最后一颗弹珠掉到钉子下面时
   const lone=W.balls.filter(b=>b.alive);slow=BOT?10:W.t>5?2.2:(lone.length===1&&lone[0].y>BK_TOP-60&&W.shot.hits>=12)?.38:1;
   acc+=dt*slow;let alive=true;while(acc>=1/120){alive=step(W);acc-=1/120;if(!alive)break}
   for(const ev of W.ev.splice(0)){
    if(ev.t==="hit"){hitN++;CV.nums.push({x:ev.x,y:ev.y-14,s:"+"+ev.d,t:.7,c:ev.k==="crit"?"#ff6b6b":"#fff"});spark(ev.x,ev.y,PEG_COL[ev.k]||"#fff",5,180);if(M.sfx)pegSfx(hitN)}
    else if(ev.t==="crit"){CV.flash=.25;CV.nums.push({x:ev.x,y:ev.y-30,s:`暴击 ×${W.ctx.critX}`,t:1,c:"#ff6b6b",big:1});SFX.xmult&&SFX.xmult()}
    else if(ev.t==="boom"){CV.shake=Math.max(CV.shake,10);spark(ev.x,ev.y,"#ffb03a",24,420);SFX.boom&&SFX.boom()}
    else if(ev.t==="gold"){CV.nums.push({x:ev.x,y:ev.y-30,s:"+金币",t:.9,c:"#ffc83d"});SFX.coin&&SFX.coin()}
    else if(ev.t==="refresh"){CV.nums.push({x:ev.x,y:ev.y-30,s:"刷新！",t:1,c:"#7dd3ff",big:1});SFX.shine&&SFX.shine()}
    else if(ev.t==="split"){spark(ev.x,ev.y,"#ffd23f",12,300);SFX.pick&&SFX.pick()}
    else if(ev.t==="wall"&&has("wall")){W.shot.add+=3;CV.nums.push({x:ev.x,y:ev.y,s:"+3",t:.6,c:"#f0a54a"})}
    else if(ev.t==="stone"){SFX.click&&SFX.click()}
    else if(ev.t==="exit"){F.lastBucket=ev.k;F.bucketT=1.2}}
   if(!alive){res();return}requestAnimationFrame(loop)};requestAnimationFrame(loop)});
 await resolveShot(W)}
function pegSfx(n){const c=AU.ctx;if(!c||!AU.on)return;const semi=[0,2,4,7,9][n%5]+12*Math.floor(Math.min(n,24)/5);tone(330*Math.pow(2,semi/12),.07,"triangle",.05);if(n%3===0)sx("tick",.3,1+Math.min(1.5,n*.03))}

async function resolveShot(W){const S=W.shot;const B=BUCKETS[S.bucket==null?2:S.bucket];const bx=has("bucket")?2:1;
 let base=S.dmg+S.add,mul=S.critX;const notes=[];
 if(B.k==="add"){base+=B.v*bx;notes.push(`格子 +${B.v*bx}`)}else if(B.k==="mul"){mul*=1+(B.v-1)*bx;notes.push(`格子 ×${(1+(B.v-1)*bx)}`)}else{R.gold+=B.v*bx;notes.push(`格子 +${B.v*bx} 金币`)}
 if(has("sage")&&F.shots===0){mul*=2;notes.push("长老 ×2")}
 let tot=Math.round(base*mul);R.gold+=S.gold;
 if(has("vamp")&&S.hits>=20){R.hp=Math.min(R.max,R.hp+3);notes.push("吸血 +3 生命")}
 R.stats.dmg+=tot;if(tot>R.stats.maxShot)R.stats.maxShot=tot;if(tot>M.bestShot){M.bestShot=tot;saveMeta()}
 // 打到敌人：先扣护甲
 const big=tot>=F.max*.35;if(big){CV.shake=16;SFX.bigBomb?SFX.bigBomb(2):0}else SFX.score&&SFX.score();
 const ab=Math.min(F.armor,tot);F.armor-=ab;const real=tot-ab;
 bigNum(tot,notes,ab);await countHp(real);
 F.shots++;F.pile.shift();
 // 钉子：撞过的拿掉；碰到刷新钉 / 剩得太少就重新铺满
 for(const p of F.pegs)if(p.hit){p.alive=false}
 const left=F.pegs.filter(p=>p.alive&&p.k!=="stone").length;
 if(S.refresh||left<22){const st=F.pegs.filter(p=>p.alive&&p.k==="stone").length;F.pegs=makePegs(Math.random,{stone:st});toast(S.refresh?"钉板刷新了！":"钉子快没了，重新铺满")}
 F.W=null;F.shooting=false;
 if(F.hp<=0)return fightWin();
 await enemyTurn();renderFight();if(R.hp<=0)return runOver(false);
 if(BOT)setTimeout(botShoot,250)}
function bigNum(tot,notes,ab){const d=document.createElement("div");d.className="bigNum"+(tot>=F.max*.35?" huge":"");d.innerHTML=`${tot.toLocaleString()}${notes.length?`<small>${notes.join("　")}</small>`:""}${ab?`<small>护甲挡掉 ${ab}</small>`:""}`;$("#fx").appendChild(d);setTimeout(()=>d.remove(),1400)}
async function countHp(d){const h0=F.hp,N=18;const im=$(".foeImg img");if(im&&d>0){im.classList.remove("hit");void im.offsetWidth;im.classList.add("hit")}
 for(let i=1;i<=N;i++){F.hp=Math.round(h0-d*(1-Math.pow(1-i/N,3)));const b=$("#foe .hpB i"),s=$("#foe .hpB span");if(b)b.style.width=Math.max(0,F.hp)/F.max*100+"%";if(s)s.textContent=`${Math.max(0,F.hp)} / ${F.max}`;await sleep(BOT?2:28)}F.hp=h0-d}
async function enemyTurn(){F.cd--;const sk=F.E.skill;
 if(F.boss&&F.phase===1&&F.hp<F.max/2){F.phase=2;F.atk+=6;addStones(F.pegs,Math.random,8);F.armor+=25;say("……打得不错。那就认真玩玩。");toast("<b>大魔王·第二形态</b>：钉子变成石头，还加了护甲");await sleep(BOT?5:700)}
 if(F.cd>0){renderFight();return}
 F.cd=F.cdMax;let dmg=F.atk;const sh=Math.min(R.shield,dmg);R.shield-=sh;dmg-=sh;R.hp-=dmg;
 const im=$(".foeImg img");if(im){im.classList.remove("atk");void im.offsetWidth;im.classList.add("atk")}
 $("#stage").classList.remove("hurt");void $("#stage").offsetWidth;$("#stage").classList.add("hurt");SFX.bad&&SFX.bad();
 toast(`${F.n} 打了你 <b>${F.atk}</b>${sh?`（护盾挡掉 ${sh}）`:""}`);
 if(sk==="armor"||sk==="boss")F.armor+=F.elite||F.boss?9:6;
 if(sk==="stone"||(sk==="boss"&&F.phase>1))addStones(F.pegs,Math.random,F.elite||F.boss?5:3);
 if(sk==="grow")F.atk+=2;
 await sleep(BOT?30:500)}
function say(t){const d=$("#foeSay");if(!d)return;d.textContent=t;d.classList.remove("on");void d.offsetWidth;d.classList.add("on")}

/* ---------- 打赢 / 奖励 ---------- */
async function fightWin(){F.over=true;R.stats.kills++;SFX.win&&SFX.win();try{jingle("win")}catch(e){}
 const im=$(".foeImg img");if(im)im.classList.add("ko");await sleep(BOT?50:900);
 if(has("heal"))R.hp=Math.min(R.max,R.hp+6);
 const g=F.boss?0:F.elite?22:8+ri(5);R.gold+=g;
 if(F.boss)return runOver(true);
 R.node++;
 if(F.elite)return relicReward(g);
 marbleReward(g)}
function marbleReward(g){const opts=[];const ks=Object.keys(MARBLES);
 while(opts.length<3){if(rnd()<.4&&R.bag.length){const m=pick(R.bag);if(!opts.some(o=>o.up===m)&&(m.lv||0)<3)opts.push({up:m})}else{const k=pick(ks);if(!opts.some(o=>o.k===k))opts.push({k})}}
 ov(`<div class="box rw"><h2>打赢了！</h2><p>金币 +${g}　选一样带走</p><div class="rwRow">${opts.map((o,i)=>{const m=o.up?{k:o.up.k,lv:(o.up.lv||0)+1}:{k:o.k,lv:0};return`<div class="rwIt" data-i="${i}"><i style="--c:${MARBLES[m.k].c}"><img src="${IMG(MARBLES[m.k].img)}"></i><b>${o.up?"升级 ":"新弹珠 "}${mName(m)}</b><p>${mDesc(m)}</p></div>`}).join("")}</div><button class="btn dark" id="rwSkip">都不要</button></div>`);
 $$(".rwIt").forEach(e=>e.onclick=()=>{const o=opts[+e.dataset.i];if(o.up)o.up.lv=(o.up.lv||0)+1;else R.bag.push({k:o.k,lv:0});SFX.shine&&SFX.shine();closeOv();mapScreen()});
 $("#rwSkip").onclick=()=>{closeOv();mapScreen()};if(BOT)setTimeout(()=>{const i=Math.max(0,opts.findIndex(o=>o.up));const e=$$(".rwIt")[i];e&&e.click()},50)}
function relicReward(g){const pool=Object.keys(RELICS).filter(k=>!R.relics.includes(k));const opts=shuffle(pool).slice(0,3);
 ov(`<div class="box rw"><h2>精英倒下了！</h2><p>金币 +${g}　挑一个奶蛙伙伴</p><div class="rwRow">${opts.map((k,i)=>`<div class="rwIt rel" data-i="${i}"><i><img src="${IMG(RELICS[k].img)}"></i><b>${RELICS[k].n}</b><p>${RELICS[k].d}</p></div>`).join("")}</div></div>`);
 $$(".rwIt").forEach(e=>e.onclick=()=>{const k=opts[+e.dataset.i];R.relics.push(k);if(k==="champ"){}SFX.shine&&SFX.shine();closeOv();mapScreen()});if(BOT)setTimeout(()=>{const e=$(".rwIt");e&&e.click()},50)}

/* ---------- 奶茶铺 / 泉水 ---------- */
function shop(){setBg("forest");music("shop");const ks=Object.keys(MARBLES);const items=[...shuffle(ks.slice()).slice(0,3).map(k=>({t:"m",k,p:28})),...shuffle(Object.keys(RELICS).filter(k=>!R.relics.includes(k))).slice(0,2).map(k=>({t:"r",k,p:RELICS[k].rare?70:50})),{t:"heal",p:20},{t:"up",p:35}];
 const draw=()=>{ov(`<div class="box shop"><h2>奶茶铺</h2><p>金币 <b>◆ ${R.gold}</b>　生命 ♥ ${R.hp}/${R.max}</p><div class="shGrid">${items.map((it,i)=>{let ic,n,d;
   if(it.t==="m"){ic=`<i style="--c:${MARBLES[it.k].c}"><img src="${IMG(MARBLES[it.k].img)}"></i>`;n=MARBLES[it.k].n;d=mDesc({k:it.k})}
   else if(it.t==="r"){ic=`<i><img src="${IMG(RELICS[it.k].img)}"></i>`;n=RELICS[it.k].n;d=RELICS[it.k].d}
   else if(it.t==="heal"){ic=`<i class="ico">♥</i>`;n="一杯热奶茶";d="回复 20 生命"}else{ic=`<i class="ico">↑</i>`;n="打磨";d="随机升级一颗弹珠"}
   return`<div class="shIt ${it.sold?"sold":""}" data-i="${i}">${ic}<b>${n}</b><p>${d}</p><span class="pr">${it.sold?"已买":"◆ "+it.p}</span></div>`}).join("")}</div><button class="btn gold" id="shGo">走了</button></div>`,"shopOv");
  $$(".shIt").forEach(e=>e.onclick=()=>{const it=items[+e.dataset.i];if(it.sold||R.gold<it.p){SFX.bad&&SFX.bad();return}R.gold-=it.p;it.sold=1;
   if(it.t==="m")R.bag.push({k:it.k,lv:0});else if(it.t==="r")R.relics.push(it.k);else if(it.t==="heal")R.hp=Math.min(R.max,R.hp+20);else{const m=pick(R.bag.filter(x=>(x.lv||0)<3)||R.bag);if(m){m.lv=(m.lv||0)+1;toast(`${mName(m)} 变强了`)}}
   SFX.coins&&SFX.coins();draw()});
  $("#shGo").onclick=()=>{closeOv();R.node++;mapScreen()};if(BOT)setTimeout(()=>{const h=items.findIndex(x=>x.t==="heal");if(R.gold>=20&&R.hp<R.max*.7&&!items[h].sold){$$(".shIt")[h].click()}const u=items.findIndex(x=>x.t==="up"&&!x.sold);if(u>=0&&R.gold>=35){$$(".shIt")[u].click()}const r=items.findIndex(x=>x.t==="r"&&!x.sold);if(r>=0&&R.gold>=items[r].p){$$(".shIt")[r].click()}$("#shGo")&&$("#shGo").click()},60)};draw()}
function rest(){setBg("sky");const hv=Math.round(R.max*.3);
 ov(`<div class="box"><h2>泉水边</h2><p>歇一歇，还是磨一磨弹珠？</p><div class="rwRow two"><div class="rwIt" id="rHeal"><i class="ico">♥</i><b>泡一泡</b><p>回复 ${hv} 生命</p></div><div class="rwIt" id="rUp"><i class="ico">↑</i><b>磨一磨</b><p>挑一颗弹珠升一级</p></div></div></div>`);
 $("#rHeal").onclick=()=>{R.hp=Math.min(R.max,R.hp+hv);SFX.shine&&SFX.shine();closeOv();R.node++;mapScreen()};
 $("#rUp").onclick=()=>{ov(`<div class="box rw"><h2>升级哪一颗？</h2><div class="rwRow wrap">${R.bag.map((m,i)=>`<div class="rwIt sm" data-i="${i}"><i style="--c:${MARBLES[m.k].c}"><img src="${IMG(MARBLES[m.k].img)}"></i><b>${mName(m)}</b></div>`).join("")}</div></div>`);
  $$(".rwIt").forEach(e=>e.onclick=()=>{const m=R.bag[+e.dataset.i];m.lv=(m.lv||0)+1;SFX.shine&&SFX.shine();closeOv();R.node++;mapScreen()})};
 if(BOT)setTimeout(()=>$("#rHeal").click(),60)}

/* ---------- 一局结束 ---------- */
function runOver(win){F&&(F.over=true);const far=win?ROUTE.length:R.node;if(far>M.best)M.best=far;if(win)M.wins++;saveMeta();try{jingle(win?"end":"lose")}catch(e){}
 try{if(typeof LB!=="undefined"){LB.submit(1,far*100+(win?Math.max(0,R.hp):0));LB.submit(2,R.stats.maxShot)}}catch(e){}
 show("result");setBg(win?"sky":"castle");
 $("#result").innerHTML=`<div class="box res ${win?"win":"lose"}"><h2>${win?"打倒奶蛙大魔王！":"弹珠撒了一地……"}</h2>${win?`<img src="${IMG("bx")}" class="resPic ko">`:`<img src="${IMG(F?F.img:"bx")}" class="resPic">`}
 <div class="stG"><div><small>走到</small><b>第 ${Math.min(far+ (win?0:1),ROUTE.length)} 关</b></div><div><small>最痛一球</small><b>${R.stats.maxShot.toLocaleString()}</b></div><div><small>总伤害</small><b>${R.stats.dmg.toLocaleString()}</b></div><div><small>打倒</small><b>${R.stats.kills} 只</b></div></div>
 <div class="resBag">${R.bag.map(m=>`<i style="--c:${MARBLES[m.k].c}" title="${mName(m)}"><img src="${IMG(MARBLES[m.k].img)}"></i>`).join("")}</div>
 <button class="btn gold big" id="reGo">再来一局</button><button class="btn dark" id="reHome">回主页</button></div>`;
 $("#reGo").onclick=()=>{SFX.click();newRun()};$("#reHome").onclick=()=>{SFX.click();titleScreen()}}

/* ---------- 测试用机器人：把几个角度都预演一遍，挑伤害最高的 ---------- */
function botShoot(){if(!F||F.shooting||F.over||!BOT)return;const m=Object.assign(mStat(curMarble()),{img:"",c:""});let best=-1,ba=Math.PI/2;
 for(let i=0;i<14;i++){const a=Math.PI*(.06+.88*i/13);const s=simulate(F.pegs,m,a,shotCtx());const v=(s.dmg+s.add)*s.critX;if(v>best){best=v;ba=a}}F.ang=ba;shoot()}

addEventListener("load",()=>{fit();bindBoard();AU.on=!!M.sfx;titleScreen()});
