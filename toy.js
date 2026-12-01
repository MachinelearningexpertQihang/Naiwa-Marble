/* ===================== 奶蛙弹珠 · B站 Toy：排行榜 =====================
   1 号榜：走得最远（关数×100，通关再加剩余生命）　2 号榜：最痛一球
   B站单个分数最多 16,777,215：伤害榜 1600 万以内照实记，超过的部分按「万」记。不在 B站 里就全部跳过。 */
const TOY={wait(){return new Promise(res=>{if(window.toy)return res(true);if(!document.querySelector('script[src*="toy-sdk"]'))return res(false);let n=0;const t=setInterval(()=>{if(window.toy||++n>40){clearInterval(t);res(!!window.toy)}},250)})},
 timeout(p,ms){return Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error("timeout")),ms))])}};
const LB={cache:{},BIG:{2:1},T:16000000,
 BOARDS:{1:{n:"走得最远",u:"分",d:"每过一关 100 分；打倒大魔王再加上剩下的生命"},2:{n:"最痛一球",u:"点",d:"一发弹珠打出的最高伤害"}},
 NOTE:"小字：B站排行榜单个分数最多只能记到 1677 万（平台上限）。伤害超过 1600 万的部分按「万」记。",
 enc(b,v){v=Math.max(0,Math.floor(+v||0));if(!this.BIG[b]||v<=this.T)return Math.min(16777215,v);return Math.min(16777215,this.T+Math.floor((v-this.T)/10000))},
 dec(b,e){e=+e||0;if(!this.BIG[b]||e<=this.T)return e;return this.T+(e-this.T)*10000},
 fmt(v){v=+v||0;return v>=1e8?(Math.floor(v/1e6)/100).toFixed(2)+" 亿":v.toLocaleString()},
 ok(){return !!(window.toy&&toy.submitScore&&toy.getRankList)},
 submit(b,score){score=Math.floor(+score||0);if(score<=0)return;M.lb=M.lb||{};if(score>(M.lb[b]||0)){M.lb[b]=score;saveMeta()}if(this.ok())TOY.timeout(toy.submitScore({board:b,score:this.enc(b,score)}),10000).catch(()=>{})},
 async get(b,per){const k=b+per,c=this.cache[k];if(c&&Date.now()-c.t<60000)return c;const o={t:Date.now(),list:[]};try{o.list=await TOY.timeout(toy.getRankList({board:b,period:per,limit:50}),8000)||[]}catch(e){o.err=1}if(!o.err)this.cache[k]=o;return o}};
async function rankScreen(){let b=1,per="week";
 const draw=async()=>{const B=LB.BOARDS[b];ov(`<div class="box lbBox"><h2>排行榜</h2><div class="lbTabs">${Object.entries(LB.BOARDS).map(([k,v])=>`<button class="btn sm ${+k===b?"gold":"dark"}" data-b="${k}">${v.n}</button>`).join("")}${[["week","本周"],["all","总榜"]].map(([k,v])=>`<button class="btn sm ${k===per?"gold":"dark"}" data-p="${k}">${v}</button>`).join("")}</div>
  <p class="lbD">${B.d}</p><p class="lbMe">我的最好：<b>${LB.fmt((M.lb||{})[b]||0)}</b> ${B.u}</p><div class="lbList" id="lbList">${LB.ok()?"正在读取……":"在 B站 里打开游戏，就能看到全服排行榜。"}</div>${LB.BIG[b]?`<p class="lbNote">${LB.NOTE}</p>`:""}<button class="btn" onclick="closeOv()">关上</button></div>`);
  $$(".lbTabs [data-b]").forEach(x=>x.onclick=()=>{b=+x.dataset.b;draw()});$$(".lbTabs [data-p]").forEach(x=>x.onclick=()=>{per=x.dataset.p;draw()});
  if(!LB.ok())return;const o=await LB.get(b,per);const el=$("#lbList");if(!el)return;if(o.err){el.textContent="全服榜暂时连不上，稍后再试。";return}if(!o.list.length){el.textContent="还没有人上榜。打一局，你就是第一名。";return}
  el.innerHTML=o.list.map((r,i)=>`<div class="lbRow"><b>${r.rank||i+1}</b><span>${String(r.nickname||"奶蛙").replace(/[<>&"]/g,"").slice(0,12)}</span><em>${LB.fmt(LB.dec(b,r.score))}</em></div>`).join("")};draw()}
addEventListener("load",()=>{TOY.wait().then(ok=>{if(ok)try{toy.setContainerMode&&toy.setContainerMode({orientation:"portrait"})}catch(e){}})});
