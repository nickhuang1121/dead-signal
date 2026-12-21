import {moveCost} from './data.js'

export const key=p=>p.x+','+p.z
export const pos=p=>({x:p.x,z:p.z})
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)===1
export const living=u=>!u.dead&&!u.evacuated
export const standing=u=>living(u)&&!u.down
export const direction=(a,b)=>{
  const d=dist(a,b)||1
  return {x:(b.x-a.x)/d,z:(b.z-a.z)/d}
}
export const dot=(a,b)=>a.x*b.x+a.z*b.z
export const opaque=o=>o?.type==='door'&&!o.open&&!o.destroyed
export const blocks=o=>o&&!o.destroyed&&!['vent','exit'].includes(o.type)&&(o.type!=='door'||!o.open)
export const neighbours=p=>[{x:p.x,z:p.z-1},{x:p.x-1,z:p.z},{x:p.x+1,z:p.z},{x:p.x,z:p.z+1}]

// Walk a ray between cell centres. A corner is opaque only when its two
// orthogonal neighbours close both ways through the bend.
export function sight(g,a,b){
  let {x,z}=a
  const dx=b.x-x,dz=b.z-z, sx=Math.sign(dx),sz=Math.sign(dz)
  const wall=(i,j)=>!g.tiles.has(i+','+j)||opaque(g.objectAt(i,j))
  let ix=1,iz=1
  while(x!==b.x||z!==b.z){
    const tx=ix*Math.abs(dz),tz=iz*Math.abs(dx)
    if(tx===tz&&wall(x+sx,z)&&wall(x,z+sz)) return false
    if(tx<=tz){x+=sx;ix+=2}
    if(tz<=tx){z+=sz;iz+=2}
    if((x!==b.x||z!==b.z)&&wall(x,z))return false
  }
  return true
}
export function canSee(g,a,b){
  const zone=g.tiles.get(key(b))?.zone
  const dark=zone!=='ship'&&!g.state.objects.some(o=>o.type==='power'&&o.zone===zone&&o.active)
  return dist(a,b)<=(dark?4:9)&&sight(g,a,b)
}
export function refresh(g){
  const s=g.state
  const eyes=s.units.filter(u=>u.team==='player'&&standing(u))
  s.visible.clear()
  for(const tile of s.map.tiles){
    if(!eyes.some(p=>canSee(g,p,tile)))continue
    const id=key(tile)
    s.visible.add(id)
    s.explored.add(id)
  }
}

// Public routes ignore unseen occupants. Execution rechecks each step and
// stops on contact, so movement previews cannot locate an enemy in the fog.
export function routes(g,u,budget=u.ap) {
  const start={...pos(u),cost:0,path:[]}
  const queue=[start],found=new Map([[key(u),start]])
  const occupants=new Map(g.state.units.filter(living).map(a=>[key(a),a]))
  for(let i=0;i<queue.length;i++){
    const at=queue[i],step=moveCost(u,u.moved+at.path.length)
    for(const p of neighbours(at)){
      const k=key(p),o=g.objectAt(p.x,p.z),who=occupants.get(k)
      if(found.has(k)||!g.tiles.has(k))continue
      if(u.team==='player'&&!g.state.explored.has(k))continue
      if(blocks(o))continue
      if(who&&(u.team==='enemy'||who.team!==u.team&&g.state.visible.has(k)))continue
      const cost=at.cost+step
      if(cost>budget)continue
      const next={...p,cost,path:[...at.path,p]}
      found.set(k,next)
      queue.push(next)
    }
  }
  found.delete(key(u))
  return [...found.values()].filter(p=>{
    const who=occupants.get(key(p))
    return !who||u.team==='player'&&who.team==='enemy'&&!g.state.visible.has(key(p))
  })
}
export function arc(g,u,face){
  return g.state.map.tiles.filter(p=>dist(u,p)>0&&dist(u,p)<=u.range&&
    dot(face,direction(u,p))>=.63&&canSee(g,u,p)).map(pos)
}
