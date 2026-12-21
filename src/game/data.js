export const settings={
  easy:{rank:0,damage:.76,interval:3,aggro:6,bleed:5,kits:4,accuracy:6},
  normal:{rank:1,damage:1,interval:2,aggro:8,bleed:3,kits:2,accuracy:0},
  hard:{rank:2,damage:1.16,interval:1,aggro:10,bleed:2,kits:1,accuracy:-3}
}

export const costs={move:1,shoot:2,aim:3,melee:2,reload:2,overwatch:2,guard:1,burst:3,
  heal:2,revive:3,cleanse:1,bless:2,repair:2,hack:2,deploy:3,reclaim:1,seal:2,door:1,smash:2,
  lock:1,unlock:1,power:1,turret:2,terminal:2,download:2,cache:1,supply:1,exit:1,
  medkit:1,medkitRevive:2,grenade:2}
export const enemyCosts={move:1,shoot:2,melee:2,reload:2,door:1,smash:2,vent:2}
export const mobility={playerAp:6,heavyFreeSteps:4,heavySurcharge:1,suppressed:{player:2,enemy:3}}
export function moveCost(u,moved=u.moved){
  if(u.team==='enemy')return enemyCosts.move
  return costs.move+(u.role==='heavy'&&moved>=mobility.heavyFreeSteps?mobility.heavySurcharge:0)
}
export function turnAp(u){
  return Math.max(0,u.maxAp-(u.effects['壓制']?mobility.suppressed[u.team]:0))
}
export const labels={
  move:'移動',shoot:'射擊',aim:'精準射擊',melee:'近戰',reload:'裝填',overwatch:'警戒',
  guard:'架盾',burst:'壓制連射',heal:'療傷',revive:'救起',cleanse:'淨化',bless:'祝禱',
  repair:'修復裝甲',hack:'破解門鎖',deploy:'架設砲塔',reclaim:'收回砲塔',seal:'封閉通風口',door:'開門',
  lock:'鎖上艙門',unlock:'解除門鎖',smash:'破門',power:'接通電力',turret:'啟動砲塔',terminal:'啟動終端',download:'下載資料',
  cache:'搜查遺物',supply:'回收物資',exit:'撤離',medkit:'急救包',grenade:'破片手榴彈'
}

// Durability, protection and piercing are independent. The target's remaining
// plating determines how much of its nominal protection still applies.
export const weapons={
  carbine:{weapon:'裂誓重型卡賓槍',ammo:6,range:8,power:7,pierce:2,melee:6,intercepts:2},
  siegeGun:{weapon:'喪鐘多管機砲',ammo:9,range:9,power:8,pierce:3,melee:5,burst:3,intercepts:2},
  towerSword:{weapon:'聖門塔盾與長劍',ammo:0,range:1,power:11,pierce:5,melee:11},
  crosier:{weapon:'守夜聖杖與短銃',ammo:5,range:6,power:5,pierce:1,melee:5},
  riveter:{weapon:'鉗爪蒸汽鉚釘槍',ammo:5,range:7,power:6,pierce:3,melee:6},
  talons:{weapon:'撕裂長爪',ammo:0,range:1,power:6,pierce:1,melee:6},
  spine:{weapon:'破甲骨刺',ammo:0,range:1,power:10,pierce:5,melee:10},
  acid:{weapon:'腐酸囊',ammo:4,range:6,power:5,pierce:2,melee:3}
}
export const roles={
  assault:{name:'突擊兵',hp:19,armor:11,defense:3,...weapons.carbine,
    trait:'移動後仍可穩定射擊，警戒可攔射兩次。'},
  heavy:{name:'重火力兵',hp:22,armor:14,defense:4,...weapons.siegeGun,
    trait:'連射消耗 3 發，壓制目標與鄰敵。每回合第 '+(mobility.heavyFreeSteps+1)+' 格起移動需 '+(costs.move+mobility.heavySurcharge)+' AP。'},
  knight:{name:'聖盾騎士',hp:26,armor:18,defense:5,...weapons.towerSword,
    trait:'正面抵禦傷害，架盾保護身後兩格的隊友。移動會解除架盾。'},
  priest:{name:'戰地神官',hp:17,armor:8,defense:2,...weapons.crosier,
    trait:'三格內療傷、淨化、祝禱。鄰格可救起倒地隊員，無需急救包。'},
  engineer:{name:'機械工匠',hp:18,armor:10,defense:3,...weapons.riveter,
    trait:'修復鄰近裝甲、鎖門、破解側門、封閉通風口、啟動或架設砲塔。'},
  hunter:{name:'獵殺者',hp:10,armor:3,defense:1,...weapons.talons,ap:7,
    trait:'能穿越通風管，偏好從側翼獵殺受傷者。'},
  breaker:{name:'破甲獸',hp:23,armor:13,defense:5,...weapons.spine,ap:5,
    trait:'重甲緩行，可撞毀艙門。背面較脆弱。'},
  spitter:{name:'腐蝕者',hp:12,armor:4,defense:2,...weapons.acid,ap:5,
    trait:'遠距酸液會持續破壞裝甲，喜歡瞄準重裝單位。'}
}

export function makeUnit(role,x,z,id=role){
  const stats=roles[role],team=stats.ap?'enemy':'player'
  return {accuracy:98,critical:6,intercepts:1,...stats,role,x,z,id,team,facing:{x:0,z:team==='player'?-1:1},
    maxHp:stats.hp,maxArmor:stats.armor,maxAmmo:stats.ammo,ap:stats.ap||mobility.playerAp,maxAp:stats.ap||mobility.playerAp,
    statuses:[],effects:{},down:false,dead:false,evacuated:false,overwatch:null,moved:0}
}
