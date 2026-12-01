/* ===================== 关注作者才能玩（B站 Toy） =====================
   和排行榜、云存档一样走 Toy SDK：toy.getAuthorRelation() 查当前用户有没有关注作者。
   - 已关注 / 作者本人：直接玩
   - 没关注：盖一层，点「去关注」跳到作者主页，关注完回来自动放行
   - 不在 B站 里、没登录、接口出错：不拦（免得网络一抖就进不去）
   SDK 不能替用户点关注，只能查状态 + 跳转。 */
(function(){
 var MID=""; // 作者 UID；留空就按作者昵称搜索
 var box=null,busy=false,nick="",avatar="",okOnce=false;
 function inToy(){try{return !!document.querySelector('script[src*="toy-sdk"]')||/(^|\.)(bilibili|bilibilitoy)\.com$/.test(location.hostname)}catch(e){return false}}
 function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function tmo(p,ms){return Promise.race([p,new Promise(function(_,j){setTimeout(function(){j(new Error("timeout"))},ms)})])}
 function getToy(n){if(window.toy)return Promise.resolve(window.toy);if(n<=0)return Promise.resolve(null);return wait(250).then(function(){return getToy(n-1)})}
 // "pass" 放行，"block" 拦住
 function check(){return getToy(40).then(function(t){if(!t||typeof t.getAuthorRelation!=="function")return "pass";
  return tmo(t.getAuthorRelation(),8000).then(function(r){if(!r||r.status!=="ok"||!r.data)return "pass";return (r.data.isFollowing||r.data.isAuthor)?"pass":"block"},function(){return "pass"})})}
 function loadAuthor(){var t=window.toy;if(!t||typeof t.getAuthorProfile!=="function")return;
  tmo(t.getAuthorProfile(),8000).then(function(r){if(r&&r.status==="ok"&&r.data){nick=r.data.nickname||"";avatar=r.data.avatar||"";paint()}},function(){})}
 function esc(s){return String(s||"").replace(/[<>&"]/g,"")}
 function css(){if(document.getElementById("fgCss"))return;var s=document.createElement("style");s.id="fgCss";s.textContent=
  "#fgOv{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(10,6,10,.86);font-family:inherit;color:#fff;-webkit-user-select:none;user-select:none;touch-action:none}"+
  "#fgOv .fgB{width:min(86vw,420px);padding:26px 22px 22px;border-radius:18px;background:#2a2026;box-shadow:0 0 0 3px #ffd86a,0 12px 40px rgba(0,0,0,.6);text-align:center}"+
  "#fgOv .fgAv{width:84px;height:84px;margin:0 auto 10px;border-radius:50%;overflow:hidden;background:#ffd86a;box-shadow:0 0 0 3px #fff;display:flex;align-items:center;justify-content:center;font-size:40px;color:#2a2026}"+
  "#fgOv .fgAv img{width:100%;height:100%;object-fit:cover}"+
  "#fgOv h3{margin:4px 0 6px;font-size:24px;color:#ffd86a}#fgOv p{margin:0 0 16px;font-size:16px;line-height:1.55;opacity:.9}"+
  "#fgOv button{display:block;width:100%;margin:10px 0 0;padding:12px 0;border:0;border-radius:12px;font:inherit;font-size:19px;cursor:pointer}"+
  "#fgOv .fgGo{background:#fb7299;color:#fff;box-shadow:0 4px 0 #c9456e}#fgOv .fgOk{background:#4a3c44;color:#fff}"+
  "#fgOv .fgMsg{min-height:20px;margin:10px 0 0;font-size:14px;color:#ffb3c6}";
  (document.head||document.documentElement).appendChild(s)}
 function paint(){if(!box)return;var av=avatar?String(avatar).replace(/^\/\//,"https://"):"";
  box.innerHTML='<div class="fgB"><div class="fgAv">'+(av?'<img referrerpolicy="no-referrer" src="'+esc(av)+'">':'蛙')+'</div>'+
  '<h3>关注'+(nick?' '+esc(nick)+' ':'作者')+'就能玩</h3><p>点个关注，游戏马上开。<br>关注完回到这里，会自动进入。</p>'+
  '<button class="fgGo">去关注</button><button class="fgOk">我关注好了</button><div class="fgMsg"></div></div>';
  box.querySelector(".fgGo").onclick=go;box.querySelector(".fgOk").onclick=function(){recheck(true)}}
 function msg(t){var m=box&&box.querySelector(".fgMsg");if(m)m.textContent=t||""}
 function go(){var t=window.toy;if(!t||typeof t.navigate!=="function")return msg("请在 B站 App 里打开");
  var req=MID?{type:"space",id:String(MID)}:nick?{type:"search",id:nick}:null;if(!req)return msg("正在读取作者信息，稍等再点");
  try{Promise.resolve(t.navigate(req)).catch(function(){msg("没跳过去，请到作者主页点关注")})}catch(e){msg("没跳过去，请到作者主页点关注")}}
 function show(){if(box)return;css();box=document.createElement("div");box.id="fgOv";
  ["pointerdown","pointerup","touchstart","touchend","mousedown","mouseup","click","wheel","keydown"].forEach(function(ev){box.addEventListener(ev,function(e){e.stopPropagation()},false)});
  document.body.appendChild(box);paint();loadAuthor()}
 function hide(){if(box){box.remove();box=null}}
 function recheck(manual){if(busy)return;busy=true;if(manual)msg("正在确认……");
  check().then(function(r){busy=false;if(r==="pass"){okOnce=true;hide()}else{show();if(manual)msg("还没看到关注，关注好了再点一次")}})}
 window.FOLLOW_GATE={recheck:recheck};
 function boot(){if(!inToy())return;recheck(false)}
 document.addEventListener("visibilitychange",function(){if(!document.hidden&&box)recheck(false)});
 window.addEventListener("pageshow",function(){if(box)recheck(false)});
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
