import {enemyCosts as cost,makeUnit,turnAp} from './data.js'
import {adjacent,blocks,canSee,direction,dist,dot,key,neighbours,opaque,standing} from './grid.js'
import {attack,moveStep,tick} from './combat.js'
import {useDevice} from './devices.js'

const targets=g=>g.state.units.filter(u=>u.team==='player'&&standing(u))
const vents=g=>g.state.objects.filter(o=>o.type==='vent'&&!o.sealed&&!g.unitAt(o.x,o.z))

function passable(g,u,p) {
  const door=g.objectAt(p.x,p.z)
  const breach=u.role==='breaker'&&(!door?.requires||g.done(door.requires))
  return g.tiles.has(key(p))&&(!blocks(door)||opaque(door)&&(!door.locked||breach))
}
// A distance field around the victim keeps pursuit moving around walls. A
// hunter may take an equally short route into a blind flank instead of chasing
// the unit with the smallest straight-line distance.
function field(g,u,v){
  const d=new Map([[key(v),0]]),queue=[v]
  for(let i=0;i<queue.length;i++){
    for(const p of neighbours(queue[i])){
      const k=key(p)
      if(d.has(k)||!passable(g,u,p))continue
      d.set(k,d.get(key(queue[i]))+1)
      queue.push(p)
    }
  }
  return p=>d.get(key(p))??999
}

function priority(u,v){
  const flank=dot(v.facing,direction(v,u))
  const bonus=u.role==='hunter'?(v.hp/v.maxHp)*2+flank*1.5:
    u.role==='spitter'?-v.armor*.18:u.role==='breaker'?-v.armor*.085:0
  return dist(u,v)+bonus
}

function hunt(g,u){
  const party=targets(g)
  if(!party.length)return
  const seen=party.filter(v=>canSee(g,u,v))
  if(seen.length||g.state.alarmTurn!=null||party.some(v=>dist(u,v)<g.settings.aggro*.54))u.alert=true
  if(!u.alert)return
  u.moved=0
  u.ap=turnAp(u)
  if(u.role==='spitter'&&!u.ammo&&u.ap>=cost.reload){u.ammo=u.maxAmmo;u.ap-=cost.reload}
  const visited=new Set([key(u)])
  let jumped=false,hidden=false
  const fields=new Map()
  while(u.ap>0&&standing(u)){
    const choices=targets(g)
    if(!choices.length)break
    const attackable=choices.filter(v=>adjacent(u,v)||u.ammo>0&&dist(u,v)<=u.range&&canSee(g,u,v))
    const pool=attackable.length?attackable:choices
    const v=pool.sort((a,b)=>priority(u,a)-priority(u,b))[0]
    if(!fields.has(v))fields.set(v,field(g,u,v))
    const steps=fields.get(v),ranged=u.role==='spitter'&&u.ammo>0
    const kind=ranged?'shoot':'melee',canFire=attackable.length>0
    const retreat=ranged&&dist(u,v)<2.4&&u.ap>=cost.move+cost.shoot
    if(canFire&&!retreat){
      if(u.ap<cost[kind])break
      attack(g,u,v,kind)
      u.ap-=cost[kind]
      // A full charge leaves the breaker recovering until its next activation.
      if(u.role==='breaker')break
      continue
    }
    if(!jumped&&u.role==='hunter'&&u.ap>=cost.vent&&g.objectAt(u.x,u.z)?.type==='vent'&&
      !g.objectAt(u.x,u.z).sealed){
      const out=vents(g).filter(o=>(steps(u)-steps(o))*cost.move>cost.vent&&dist(o,v)>2)
      if(out.length){
        const dest=g.pick(out)
        moveStep(g,u,dest,cost.vent,true)
        visited.add(key(u))
        jumped=true
        if(!g.seen(u))g.noise(u,'通風管異響')
        continue
      }
    }
    let candidate=null,score=Infinity
    for(const p of neighbours(u)){
      if(visited.has(key(p))||g.unitAt(p.x,p.z)||!passable(g,u,p))continue
      let cost=steps(p)+g.random()*.38
      if(ranged){
        if(retreat)cost=canSee(g,p,v)?-dist(p,v):9
        else if(canSee(g,p,v)&&dist(p,v)<=u.range)cost-=4
      }else if(u.role==='hunter'){
        cost+=dot(v.facing,direction(v,p))*.89
        if(!g.seen(p))cost-=.38
        const o=g.objectAt(p.x,p.z)
        if(!jumped&&o?.type==='vent'&&!o.sealed&&vents(g).some(a=>steps(a)+3<steps(u)))cost-=5
      }
      if(cost<score){candidate=p;score=cost}
    }
    if(!candidate||score>steps(u)+1.4){
      if(canFire&&u.ap>=cost[kind]){attack(g,u,v,kind);u.ap-=cost[kind];continue}
      break
    }
    const door=g.objectAt(candidate.x,candidate.z)
    if(opaque(door)){
      const breach=u.role==='breaker'
      const costToOpen=breach?cost.smash:cost.door
      if(u.ap<costToOpen)break
      u.ap-=costToOpen
      useDevice(g,u,door,{type:breach?'smash':'door',label:breach?'撞毀艙門':'開啟艙門'})
      if(!g.seen(door))g.noise(door,breach?'遠處破門聲':'艙門異響')
      g.refresh()
    }else{
      if(u.ap<cost.move)break
      moveStep(g,u,candidate)
      visited.add(key(candidate))
      hidden=!g.seen(u)
    }
  }
  if(hidden&&standing(u)&&!g.seen(u))g.noise(u,'不明移動')
  tick(u)
}

export function enemyPhase(g) {
  for(const u of g.state.units)if(u.team==='enemy'&&standing(u))hunt(g,u)
  const s=g.state,party=targets(g)
  if(s.alarmTurn==null||!party.length||!g.mission.reinforcement?.length)return
  const elapsed=s.turn-s.alarmTurn
  if(elapsed===0||elapsed%g.settings.interval&&elapsed<5)return
  const available=vents(g).filter(v=>party.every(t=>dist(t,v)>2))
  for(let i=0;i<(elapsed>=5?2:1)&&available.length;i++){
    const near=available.filter(v=>party.some(t=>dist(v,t)<=10))
    const p=g.pick(near.length?near:available)
    available.splice(available.indexOf(p),1)
    const u=makeUnit(g.pick(g.mission.reinforcement),p.x,p.z,'enemy-'+s.units.length)
    u.alert=true
    u.ap=0
    s.units.push(u)
    if(!g.seen(u))g.noise(p,'通風管異響')
    g.emit('spawn',u,null,u.name+' 從通風口爬出')
  }
}
