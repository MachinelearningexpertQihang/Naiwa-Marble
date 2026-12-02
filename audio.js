/* ===================== 奶蛙弹珠 · 声音（全部实时合成） =====================
   - 钉子会弹琴：每撞一下音阶往上走一格，锁在 C 大调五声音阶，怎么撞都好听
   - 普通钉木琴、金钉铃铛（带混响）、炸弹钉低音「咚」、弹簧钉「嘣」
   - 力度跟着撞击速度：撞得越狠越响越亮；同时最多 10 个声音，不会糊成噪音
   - 背景音乐：轻快电子木琴，连撞越多鼓点越密 */
const AU={ctx:null,on:true,bgmOn:true,voices:0,MAXV:10,
 init(){if(this.ctx)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();
  this.comp=c.createDynamicsCompressor();this.comp.threshold.value=-14;this.comp.ratio.value=4;this.comp.attack.value=.003;this.comp.release.value=.15;
  this.out=c.createGain();this.out.gain.value=.9;this.out.connect(this.comp);this.comp.connect(c.destination);
  this.sfx=c.createGain();this.sfx.gain.value=.85;this.sfx.connect(this.out);
  this.mus=c.createGain();this.mus.gain.value=.32;this.mus.connect(this.out);
  /* 混响：程序生成的衰减噪声 */
  const len=c.sampleRate*1.6,ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
  this.rev=c.createConvolver();this.rev.buffer=ir;this.revIn=c.createGain();this.revIn.gain.value=.5;this.revIn.connect(this.rev);this.rev.connect(this.out);
  const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;this.noiseBuf=nb},
 unlock(){this.init();if(this.ctx&&this.ctx.state!=="running")this.ctx.resume()},
 now(){return this.ctx.currentTime},
 ok(){return this.on&&this.ctx&&this.ctx.state==="running"},
 voice(dur){if(this.voices>=this.MAXV)return false;this.voices++;setTimeout(()=>this.voices--,dur*1000+30);return true},
 /* 一个带包络的振荡器 */
 tone(f,t,{type="sine",a=.002,d=.3,g=.3,to=null,dst=null,glide=0,det=0}={}){const c=this.ctx,o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(det)o.detune.value=det;
  if(glide)o.frequency.exponentialRampToValueAtTime(Math.max(20,glide),t+d*.8);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0001,t+a+d);
  o.connect(v);v.connect(dst||this.sfx);if(to)v.connect(to);o.start(t);o.stop(t+a+d+.05)},
 noise(t,{d=.1,g=.2,type="bandpass",f=2000,q=1,f2=null,dst=null}={}){const c=this.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),v=c.createGain();s.buffer=this.noiseBuf;fl.type=type;fl.frequency.setValueAtTime(f,t);fl.Q.value=q;
  if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(v);v.connect(dst||this.sfx);s.start(t,Math.random()*.5);s.stop(t+d+.02)},
 /* C 大调五声：C D E G A。第 i 下 → 音阶第 i 格，三个八度以后在最高八度里打转 */
 PENTA:[0,2,4,7,9],
 /* 从 C4 起往上爬三个八度（15 格）；再往后在最高的八度里来回走，不会越来越刺耳 */
 note(i){const s=i<15?this.PENTA[i%5]+12*Math.floor(i/5):24+this.PENTA[[0,1,2,3,4,3,2,1][(i-15)%8]];return 261.63*Math.pow(2,s/12)},
 /* 普通钉：木琴（基音 + 4 倍泛音快速衰减） */
 peg(i,spd){if(!this.ok()||!this.voice(.35))return;const t=this.now(),f=this.note(i),v=Math.min(1,.28+spd/1300);
  this.tone(f,t,{type:"sine",d:.32,g:.32*v});this.tone(f*4,t,{type:"sine",d:.05,g:.10*v});this.tone(f*2.01,t,{type:"triangle",d:.12,g:.06*v});
  this.noise(t,{d:.018,g:.05*v,f:3500,q:.8})},
 /* 金钉：铃铛（不协和泛音）+ 混响，高一个八度 */
 gold(i,spd){if(!this.ok()||!this.voice(1.2))return;const t=this.now(),f=this.note(i)*2,v=Math.min(1,.4+spd/1400);
  [[1,.22,1.1],[2.76,.10,.7],[5.4,.06,.4],[8.93,.03,.25]].forEach(([m,g,d])=>this.tone(f*m,t,{d,g:g*v,to:this.revIn}));
  this.tone(f*1.5,t+.06,{type:"triangle",d:.5,g:.06*v,to:this.revIn})},
 /* 炸弹钉：低音下滑 + 爆裂噪声 */
 bomb(){if(!this.ok())return;const t=this.now();this.tone(140,t,{type:"sine",d:.45,g:.7,glide:38});this.tone(70,t,{type:"triangle",d:.3,g:.4,glide:30});
  this.noise(t,{d:.35,g:.45,type:"lowpass",f:2400,f2:200,q:.5});this.noise(t+.02,{d:.6,g:.12,type:"bandpass",f:900,q:.6,dst:this.revIn})},
 /* 弹簧钉：嘣～（音高往上抖） */
 spring(spd){if(!this.ok()||!this.voice(.3))return;const t=this.now(),c=this.ctx,o=c.createOscillator(),v=c.createGain(),lfo=c.createOscillator(),lg=c.createGain();
  o.type="triangle";o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(520,t+.18);lfo.frequency.value=28;lg.gain.value=40;lfo.connect(lg);lg.connect(o.frequency);
  const g=Math.min(.45,.2+spd/3000);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(v);v.connect(this.sfx);o.start(t);lfo.start(t);o.stop(t+.3);lfo.stop(t+.3)},
 /* 墙、隔板：木头轻响 */
 wall(spd){if(!this.ok()||!this.voice(.08))return;const t=this.now(),g=Math.min(.18,spd/5000);this.noise(t,{d:.05,g,f:900,q:2});this.tone(180,t,{d:.05,g:g*.6})},
 /* 发射：「啾」 */
 shoot(){if(!this.ok())return;const t=this.now();this.noise(t,{d:.18,g:.25,f:600,f2:3200,q:1.4});this.tone(300,t,{type:"square",d:.08,g:.06,glide:900})},
 /* 分裂：三连「啵」 */
 split(){if(!this.ok())return;const t=this.now();[0,.035,.07].forEach((d,i)=>this.tone(700+i*180,t+d,{type:"sine",d:.09,g:.16,glide:1400+i*200}))},
 /* 落袋：按倍率给和弦 */
 pocket(m){if(!this.ok())return;const t=this.now(),base=m>=5?523.25:m>=3?440:m>=2?392:329.6;const ch=m>=5?[0,4,7,12,16]:m>=3?[0,4,7,12]:m>=2?[0,4,7]:[0,7];
  ch.forEach((s,i)=>this.tone(base*Math.pow(2,s/12),t+i*.045,{type:"triangle",d:m>=5?1:.5,g:.13,to:m>=3?this.revIn:null}));if(m>=5)this.noise(t,{d:.8,g:.05,type:"highpass",f:6000,dst:this.revIn})},
 /* 算分：滴答（越来越高） */
 tick(k){if(!this.ok()||!this.voice(.06))return;const t=this.now();this.tone(900+k*40,t,{type:"square",d:.03,g:.035})},
 coin(){if(!this.ok())return;const t=this.now();this.tone(988,t,{type:"square",d:.07,g:.06});this.tone(1319,t+.07,{type:"square",d:.25,g:.06,to:this.revIn})},
 mult(){if(!this.ok())return;const t=this.now();this.tone(220,t,{type:"sawtooth",d:.35,g:.08,glide:880});this.tone(330,t,{type:"sine",d:.35,g:.12,glide:1320})},
 /* 打到怪物 */
 punch(big){if(!this.ok())return;const t=this.now();this.tone(big?110:160,t,{type:"sine",d:.25,g:.6,glide:45});this.noise(t,{d:.12,g:.35,type:"lowpass",f:1800,q:.7})},
 win(){if(!this.ok())return;const t=this.now();[0,4,7,12,16,19,24].forEach((s,i)=>this.tone(523.25*Math.pow(2,s/12),t+i*.07,{type:"triangle",d:.6,g:.12,to:this.revIn}))},
 lose(){if(!this.ok())return;const t=this.now();[7,4,0,-5].forEach((s,i)=>this.tone(392*Math.pow(2,s/12),t+i*.16,{type:"triangle",d:.5,g:.12}))},
 /* 连撞 50 / 100：上扬 + 闪光声 */
 fever(){if(!this.ok())return;const t=this.now();this.tone(262,t,{type:"sawtooth",d:.7,g:.07,glide:1047});this.noise(t,{d:.9,g:.08,type:"highpass",f:5000,dst:this.revIn});[0,7,12,19,24].forEach((s,i)=>this.tone(523*Math.pow(2,s/12),t+.1+i*.05,{d:.5,g:.07,to:this.revIn}))},
 /* ---------------- 背景音乐：112 BPM，四和弦循环；heat 0~1 越高鼓越密 ---------------- */
 bgm:{on:false,next:0,step:0,heat:0,timer:null},
 PROG:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]], /* C Am F G */
 bgmStart(){if(!this.ctx||this.bgm.on)return;this.bgm.on=true;this.bgm.next=this.now()+.1;this.bgm.step=0;this.bgm.timer=setInterval(()=>this.bgmTick(),50)},
 bgmTick(){const B=this.bgm,c=this.ctx;if(!c)return;const sp=60/112/4;
  while(B.next<c.currentTime+.2){const s=B.step,t=B.next,bar=Math.floor(s/16)%4,ch=this.PROG[bar],k=s%16,h=B.heat;
   if(this.bgmOn&&this.on){const root=130.81*Math.pow(2,ch[0]/12);
    if(k===0||k===8||(h>.5&&k===12))this.tone(root/2,t,{type:"triangle",d:.35,g:.22,dst:this.mus});            /* 低音 */
    if(k%4===0){this.tone(55,t,{type:"sine",d:.16,g:.5,glide:38,dst:this.mus})}                               /* 底鼓 */
    if(k%8===4)this.noise(t,{d:.12,g:.18,f:1800,q:.7,dst:this.mus});                                           /* 军鼓 */
    if(k%2===0||h>.35)this.noise(t,{d:.025,g:h>.35?.05:.035,type:"highpass",f:7000,dst:this.mus});            /* 镲 */
    if(h>.7&&k%2===1)this.noise(t,{d:.02,g:.03,type:"highpass",f:9000,dst:this.mus});
    const mel=[0,2,1,2,0,2,1,2,0,2,1,2,0,1,2,1][k];if(k%2===0||h>.5){const n=ch[mel];this.tone(523.25*Math.pow(2,n/12),t,{type:"sine",d:.18,g:.07+h*.03,dst:this.mus});this.tone(523.25*Math.pow(2,n/12)*4,t,{d:.03,g:.015,dst:this.mus})}
    if(k===0)ch.forEach(n=>this.tone(261.63*Math.pow(2,n/12),t,{type:"triangle",a:.08,d:1.6,g:.025,dst:this.mus}))}
   B.step++;B.next+=sp}}};
