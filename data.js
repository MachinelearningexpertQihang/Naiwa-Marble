/* ===================== 奶蛙弹珠 · 数据 ===================== */

/* 弹珠：dmg 每颗钉的伤害；r 半径；g 重力倍数；e 弹性 */
const MARBLES={
 frog:{n:"奶蛙球",img:"nw",c:"#7bd06b",d:"每颗钉 {dmg} 伤害",dmg:2,r:13},
 chick:{n:"分裂奶鸡球",img:"ck",c:"#ffd23f",d:"撞到第一颗钉就分成 {split} 个，每颗钉 {dmg} 伤害",dmg:1,r:12,split:2},
 horse:{n:"穿透奶马球",img:"hr",c:"#f0a54a",d:"前 {pierce} 颗钉直接穿过去（照样算伤害），每颗钉 {dmg} 伤害",dmg:2,r:13,pierce:4},
 egg:{n:"爆炸奶蛋球",img:"eg",c:"#fff2c4",d:"每撞 {every} 颗钉炸一次，炸掉周围的钉；每颗钉 {dmg} 伤害",dmg:1,r:13,every:5},
 knight:{n:"铁甲重球",img:"kn",c:"#c9d2dc",d:"又重又硬，弹得低；每颗钉 {dmg} 伤害",dmg:3,r:16,g:1.25,e:.42},
 bouncy:{n:"弹簧奶蛙球",img:"n2",c:"#7dd3ff",d:"弹性超好，会多撞好几下；每颗钉 {dmg} 伤害",dmg:1,r:12,e:.88},
 gold:{n:"招财奶猫球",img:"ctcc",c:"#ffc83d",d:"每撞 10 颗钉 +1 金币；每颗钉 {dmg} 伤害",dmg:2,r:13,coin:10}};
// 升级：每级 dmg +1，特性再强一点
function mStat(m){const B=MARBLES[m.k],L=m.lv||0;const s=Object.assign({},B);s.dmg=B.dmg+L;if(B.split)s.split=B.split+(L>=2?1:0);if(B.pierce)s.pierce=B.pierce+2*L;if(B.every)s.every=Math.max(3,B.every-L);if(B.coin)s.coin=Math.max(6,B.coin-2*L);return s}
function mDesc(m){const s=mStat(m);return MARBLES[m.k].d.replace("{dmg}",s.dmg).replace("{split}",s.split).replace("{pierce}",s.pierce).replace("{every}",s.every)}
const mName=m=>MARBLES[m.k].n+(m.lv?` +${m.lv}`:"");

/* 伙伴（遗物）：被动效果，hooks 在 game.js 里查 */
const RELICS={
 crit3:{n:"暴击奶鸡",img:"ckr",d:"暴击钉 ×3（原来 ×2）"},
 coin:{n:"招财奶猫",img:"ct",d:"金币钉多给 2 金币"},
 boom:{n:"奶蛋爸爸",img:"egh",d:"炸弹钉炸得更远"},
 first:{n:"打头阵的奶蛙",img:"n1",d:"每发撞到的第一颗钉，伤害 +10"},
 vamp:{n:"吸血奶蛙",img:"v_vamp",d:"一发撞到 20 颗以上的钉，回复 3 生命"},
 wall:{n:"铁头奶马",img:"hrw",d:"弹珠每撞一次墙，伤害 +3"},
 shield:{n:"骑士之盾",img:"kn",d:"每场战斗开始，获得 12 护盾"},
 bucket:{n:"奶茶桶",img:"m6",d:"底下的格子效果翻倍"},
 sage:{n:"奶蛙长老",img:"v_sage",d:"每场战斗第一发伤害 ×2"},
 heal:{n:"泉水之心",img:"egsk",d:"每打赢一场，回复 6 生命"},
 combo:{n:"连珠奶蛙",img:"n4",d:"一发撞到第 30 颗钉起，每颗钉伤害再 +2"},
 champ:{n:"弹珠之王",img:"v_champ",d:"所有弹珠每颗钉伤害 +1",rare:1}};

/* 敌人：hp；atk 攻击力；cd 几发之后攻击；skill：armor 加护甲 / stone 把钉变石头 / grow 越来越凶 */
const ENEMIES={
 rat:{n:"捣蛋奶鼠",img:"e_v_ms",hp:50,atk:4,cd:2},
 chick:{n:"偷吃奶鸡",img:"e_v_ck",hp:62,atk:4,cd:1},
 snake:{n:"泥巴奶蛇",img:"e_sne",hp:79,atk:7,cd:2,skill:"stone"},
 dog:{n:"斗牌奶狗",img:"e_dga",hp:89,atk:9,cd:3},
 horse:{n:"奶马大叔",img:"e_hrl",hp:108,atk:6,cd:2,skill:"armor"},
 crow:{n:"乌鸡",img:"e_ckb",hp:115,atk:8,cd:2,skill:"grow"},
 scream:{n:"尖叫奶蛙",img:"e_hs",hp:132,atk:10,cd:2},
 egg:{n:"斑点奶蛋",img:"e_egs",hp:144,atk:8,cd:1,skill:"armor"},
 // 精英
 rock:{n:"岩甲奶蛙",img:"v_brock",hp:165,atk:10,cd:2,skill:"armor",elite:1},
 snowk:{n:"雪球大王",img:"v_snowk2",hp:175,atk:7,cd:1,skill:"grow",elite:1},
 lava:{n:"熔岩斗士",img:"v_lava",hp:235,atk:14,cd:2,skill:"stone",elite:1},
 dragon:{n:"深渊龙蛙",img:"v_bdragon2",hp:255,atk:12,cd:2,skill:"grow",elite:1},
 // 首领
 boss:{n:"奶蛙大魔王",img:"bx",hp:624,atk:15,cd:2,skill:"boss",boss:1}};

/* 一局的路线：12 个点 + 首领 */
const ROUTE=[
 {t:"fight",pool:["rat","chick"]},{t:"fight",pool:["chick","snake"]},{t:"fight",pool:["snake","dog"]},
 {t:"shop"},{t:"elite",pool:["rock","snowk"]},{t:"fight",pool:["horse","crow"]},{t:"rest"},
 {t:"fight",pool:["crow","scream"]},{t:"fight",pool:["scream","egg"]},{t:"elite",pool:["lava","dragon"]},
 {t:"shop"},{t:"rest"},{t:"boss",pool:["boss"]}];
const NODE_N={fight:"战斗",elite:"精英",shop:"奶茶铺",rest:"泉水",boss:"大魔王"};
const NODE_IC={fight:"⚔",elite:"☠",shop:"◆",rest:"♥",boss:"♛"};

/* 底下的格子（从左到右） */
const BUCKETS=[{n:"×1.5",k:"mul",v:1.5},{n:"+8",k:"add",v:8},{n:"+2 金币",k:"gold",v:2},{n:"+8",k:"add",v:8},{n:"×1.5",k:"mul",v:1.5}];
