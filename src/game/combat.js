import {adjacent,canSee,direction,dist,dot,key,neighbours,pos,sight,standing} from './grid.js'
import {moveCost} from './data.js'

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export function status(u,name,duration){
  if(duration>0) u.effects[name]=duration
  else delete u.effects[name]
  u.statuses=Object.keys(u.effects)
}
export function tick(u){
  for(const [name,time] of Object.entries(u.effects))status(u,name,time-1)
}
export function faceTarget(u,p){
  if(dist(u,p)>0)u.facing=direction(u,p)
}

// Preview and execution share the same modifiers. The minimum and maximum
// include directional resistance, durability and the possible critical bonus.
export function forecast(g,u,v,type){
  const close=type==='melee',aim=type==='aim',burst=type==='burst'
  const d=dist(u,v),from=direction(v,u)
  const arc=dot(v.facing||{x:0,z:0},from)
  const side=arc>.58?'正面':arc<-.58?'背面':'側面'
  const wound=u.hp<u.maxHp*.4
  const cover=!close&&neighbours(v).some(p=>g.objectAt(p.x,p.z)?.type==='cover'&&dot(direction(v,p),from)>.56)
  const shield=!close&&g.state.units.some(t=>t!==v&&t.role==='knight'&&standing(t)&&t.effects['架盾']&&
    t.team===v.team&&dist(t,v)<=2.25&&dot(direction(t,v),t.facing)<-.62&&dot(t.facing,direction(t,u))>.55)
  const pierce=(close&&u.role!=='knight'&&u.team==='player'?1:u.pierce)+(aim?2:0)
  const armor=v.armor||0,base=armor?Math.ceil(v.defense*armor/v.maxArmor):0
  const front=v.role==='knight'&&arc>.58?(v.effects['架盾']?6:3):0
  const blocked=Math.max(0,base-pierce-(arc<-.58?2:0))+front+(shield?3:0)
  const power=(close?u.melee:u.power)+(burst?4:0)+(aim?2:0)+(u.effects['祝禱']?2:0)
  const raw=Math.round(power*(u.team==='enemy'?g.settings.damage:1))
  const min=Math.max(1,raw-blocked)
  const crit=v.type==='barrel'?0:(u.critical+(aim?14:0))+(arc<-.58?14:0)
  const chance=clamp((close?100:u.accuracy-Math.max(0,d-2)*4)+(aim?19:0)+(burst?3:0)
    -(cover?23:0)-(shield?12:0)-(wound?9:0)+(arc<-.58?9:0)
    -(u.role==='heavy'&&u.moved?10:0)+(u.effects['祝禱']?9:0)
    +(u.team==='player'?g.settings.accuracy:0)-(u.effects['壓制']?16:0),40,100)
  if(v.type==='barrel')return {min:10,max:12,chance:Math.round(chance),crit,pierce:0,side:'範圍爆炸',
    cover,area:blastArea(g,v),armorDamage:5}
  return {min,max:min+3,chance:Math.round(chance),crit,pierce,side,cover,shield,blocked,
    armorDamage:Math.min(armor,Math.ceil(raw*.28)+pierce+(u.role==='spitter'?3:0))}
}

export function hurt(g,u,v,damage,wear){
  v.armor=Math.max(0,v.armor-wear)
  v.hp=Math.max(0,v.hp-damage)
  if(v.hp>0)return
  v.overwatch=null
  v.ap=0
  if(v.team==='enemy'){
    v.dead=true
    g.emit('death',u,v,v.name+' 已被擊殺')
  }else{
    v.down=true
    v.downTurn=g.state.turn
    v.bleed=g.settings.bleed
    status(v,'架盾',0)
    g.emit('down',u,v,v.name+' 倒地，剩 '+v.bleed+' 回合可救援')
  }
}
function blastFootprint(g,p){
  return g.state.map.tiles.filter(t=>dist(t,p)<=1.5&&sight(g,p,t)).map(pos)
}
// The preview and public animation must not disclose a hidden side passage.
// The explosion still propagates there, even when no operative can see it.
export function blastArea(g,p){
  return blastFootprint(g,p).filter(g.seen)
}
export function explode(g,u,p){
  if(p.type==='barrel'){
    if(p.destroyed)return
    p.destroyed=true
  }
  const area=blastFootprint(g,p)
  g.emit('explosion',u,p,'爆炸衝擊鄰近格',{area:area.filter(g.seen)})
  const inside=v=>area.some(t=>key(t)===key(v))
  for(const v of g.state.units.filter(a=>standing(a)&&inside(a))){
    const damage=Math.max(4,(p.type==='barrel'?12:9)-(v.armor?2:0))
    g.emit('damage',u,v,v.name+' 受爆炸傷害 '+damage,{damage,broken:v.armor>0&&v.armor<=5})
    hurt(g,u,v,damage,5)
  }
  for(const o of g.state.objects)if(o.type==='barrel'&&!o.destroyed&&inside(o))explode(g,u,o)
}
export function attack(g,u,v,type,watch=false){
  const close=type==='melee',stats=forecast(g,u,v,type)
  if(!close)u.ammo-=type==='burst'?u.burst:1
  if(!watch)faceTarget(u,v)
  const hit=g.random()*100<stats.chance,critical=hit&&g.random()*100<stats.crit
  const damage=hit&&!v.type?(critical?stats.max:stats.min):0
  const broken=hit&&v.armor>0&&v.armor<=stats.armorDamage
  const text=u.name+(watch?' 警戒攔射 ':' 攻擊 ')+v.name+(!hit?' 未命中':v.type?' 引爆':(critical?' 暴擊 ':' −')+damage)
  g.emit(close?'melee':'shoot',u,v,text,{from:pos(u),hit,damage,critical,broken,watch,mode:type,armorDamage:hit?stats.armorDamage:0})
  if(hit){
    if(v.type==='barrel')explode(g,u,v)
    else {
      hurt(g,u,v,damage,stats.armorDamage)
      if(u.role==='spitter'&&!close&&standing(v))status(v,'腐蝕',2)
    }
  }
  if(type==='burst'){
    for(const enemy of g.state.units)if(enemy.team!==u.team&&standing(enemy)&&
      dist(v,enemy)<=1.5&&sight(g,v,enemy))status(enemy,'壓制',1)
  }
}
export function intercept(g,target){
  for(const u of g.state.units){
    const w=u.overwatch
    if(!w||!standing(u)||!standing(target)||u.team===target.team||u.ammo<=0)continue
    if(dist(u,target)>u.range||dot(w.direction,direction(u,target))<.63||!canSee(g,u,target))continue
    attack(g,u,target,'shoot',true)
    if(--w.shots<=0||!u.ammo)u.overwatch=null
  }
}
export function moveStep(g,u,p,cost=moveCost(u),vent=false){
  const from=pos(u),was=g.seen(u)
  u.ap-=cost
  u.moved++
  faceTarget(u,p)
  Object.assign(u,pos(p))
  status(u,'架盾',0)
  if(u.team==='player')g.refresh()
  const visible=g.seen(u)
  g.emit('move',u,null,'',{from:!was&&visible?pos(u):from,vent,visible})
  if(u.team==='enemy')intercept(g,u)
}
export function inReach(g,u,p,range){
  return range===1?adjacent(u,p):dist(u,p)<=range&&canSee(g,u,p)
}
