import * as T from '../vendor/three.module.min.js'
import { group, V } from './kit.js'
import { architecture } from './field-chapel.js'
import { apparatus } from './field-devices.js'
import { buildBatches } from './field-batch.js'
import { lightDeck, lighting, STEP } from './field-light.js'

const pi=Math.PI
const directions=[[0,-1],[1,0],[0,1],[-1,0]]
const key=p=>p.x+','+p.z
const variants={
  door:['door','locked','open'],cover:['cover'],vent:['vent','sealed'],
  terminal:['terminal','display'],power:['power','live'],barrel:['barrel'],
  turret:['turret','armed'],supply:['supply','depleted'],exit:['exit','ready'],
  cache:['cache','searched']
}
const devices=new Set(Object.values(variants).flat())
function deviceKind(o,powered,ready) {
  if(o.destroyed) return o.type==='door'?'rubble':o.type==='barrel'?'rubble':null
  if(o.type==='door') return o.open?'open':o.locked?'locked':'door'
  if(o.type==='vent') return o.sealed?'sealed':'vent'
  if(o.type==='turret') return o.active&&(o.portable||powered)?'armed':'turret'
  if(o.type==='exit') return ready?'ready':'exit'
  return variants[o.type]?.[o.active?1:0]
}

function relief(tile,nx) {
  const {room,x,z}=tile
  const index=Math.abs(nx ? z : x)
  if(room==='登艦區') {
    if(nx!==0) return ['saint','standard','rose'][index%3]
    return index===2?'standard':'rose'
  }
  if(room==='大祈禱艙') return ['saint','rose','standard','rose'][index%4]
  if(room==='聖錄室') return ['rose','saint','standard'][index%3]
  if(room==='軍械庫'||room==='調查隊營地') return index%3?'locker':'standard'
  if(room==='電力室'||room==='撤離甲板') return index%3?'pipes':'wheel'
  if(room==='接舷廊') return z===-5?'wheel':'pipes'
  return ['wheel','pipes','standard','locker'][index%4]
}

function floorKind(tile,hash) {
  const {room,x,z}=tile
  if((x===0&&[0,-8,-14].includes(z))||(x===5&&z===-20)) return 'seal'
  const center=room==='登艦區'||room==='大祈禱艙'
  if((center&&Math.abs(x)===2) || (room==='接舷廊'&&x!==0) || room==='電力室'&&z%2===0)
    return 'grate'
  if(hash%11===3) return 'shrapnel'
  return center&&x===0||hash%4===0?'plate':'steel'
}

// The mission owns the floor plan. Each site references one surveyed tile.
// Isolated connectors, L-shaped rooms and mixed wall lengths need no bounds
// or preauthored cutaway masks.
function arrange(state) {
  const tiles=state.map.tiles.map(t=>({...t,id:key(t),sight:0}))
  const lookup=new Map(tiles.map(t=>[t.id,t]))
  const items=new Map(state.objects.filter(o=>!o.portable).map(o=>[key(o),o]))
  const sites=[]
  function place(tile,kind,yaw=0,options={}) {
    const x=options.x??tile.x*STEP,z=options.z??tile.z*STEP
    const nx=Math.sin(yaw),nz=Math.cos(yaw)
    const matrix=new T.Matrix4().makeRotationY(yaw)
    const scale=options.scale||1
    matrix.scale(new V(scale,scale,scale)).setPosition(x,0,z)
    const y=options.high?2.44:options.device?1.13:0
    const sphere=new T.Sphere(new V(x,y,z),options.high?3.62:options.device?2.55:1.926)
    const site={...options,x,z,nx,nz,matrix,sphere,kind,tile,visible:false,enabled:true,brightness:1}
    sites.push(site)
    return site
  }
  for(const tile of tiles) {
    const {x,z,id,room}=tile
    const hash=Math.abs((x*7391+z*2857)*1297+919)
    const o=items.get(id)
    const floor=floorKind(tile,hash)
    const turn=room==='十字路口'&&x!==0?pi/2:0
    place(tile,floor,turn,{soot:floor==='shrapnel'})
    if(room==='接舷廊'&&(z===-3||z===-6)) place(tile,'threshold',z===-3?0:pi)
    for(const [dx,dz] of directions) {
      if(lookup.has((x+dx)+','+(z+dz))) continue
      const yaw=Math.atan2(-dx,-dz)
      const edge={x:(x+.5*dx)*STEP,z:(z+.5*dz)*STEP}
      place(tile,'sill',yaw,{...edge,base:true})
      const wall=place(tile,relief(tile,-dx),yaw,{...edge,high:true})
      if(room==='接舷廊') place(tile,'feed',yaw,{...edge,above:wall})
      // Only cells beyond this face can be obscured by it. Save their local
      // coordinates now so rotating the camera needs no per-frame raycaster.
      wall.behind=[]
      for(const other of tiles) {
        const rx=other.x*STEP-edge.x,rz=other.z*STEP-edge.z
        const depth=rx*dx+rz*dz
        if(depth<=0) continue
        wall.behind.push({other,depth,lateral:rz*dx-rx*dz})
      }
      if(!o&&(hash+dx)%4===0) place(tile,room==='接舷廊'||room==='電力室'?'steam':'rubble',yaw)
    }
    if(!o) {
      if(hash%7===0 || room==='登艦區'&&x===-1&&z===1) place(tile,'brass',hash%4*pi/2)
      else if(hash%8===1 && (room==='聖錄室'||room==='登艦區'||room==='大祈禱艙')) place(tile,'paper',hash%3*pi/2)
    }
    if(o) {
      let yaw=o.orientation==='x'?pi/2:0
      if(o.type==='cover') yaw=hash%3===0?pi/2:-.124
      const kinds=[...(variants[o.type]||[])]
      if(o.type==='door'||o.type==='barrel') kinds.push('rubble')
      for(const kind of kinds) {
        const solid=!['open','vent','sealed','rubble','exit','ready'].includes(kind)
        place(tile,kind,yaw,{device:true,solid,soot:kind==='rubble'})
      }
    }
    // A deployable sentry may be placed on a previously empty cell. Inactive
    // slots are just transforms, not allocated copies of the gun's geometry.
    place(tile,'armed',0,{portable:true,device:true,solid:true,scale:.734})
  }
  return {tiles,sites}
}

function wallVisible(wall,eye) {
  const x=eye.x-wall.x,z=eye.z-wall.z
  const near=x*wall.nx+z*wall.nz
  if(near<.21) return false
  const across=x*wall.nz-z*wall.nx
  for(const {other,depth,lateral} of wall.behind) {
    if(other.sight!==1) continue
    const fraction=depth/(depth+near)
    if(eye.y*fraction>5.32) continue
    const crossing=lateral+(across-lateral)*fraction
    if(Math.abs(crossing)<1.62) return false
  }
  return true
}

export function createField(scene,renderer,state) {
  const root=group(scene)
  root.name='M01 · Military Abbey'
  const {tiles,sites}=arrange(state)
  const atlas=lightDeck(tiles)
  const batches=buildBatches(root,sites,(kind,p,d)=>{
    if(devices.has(kind)) apparatus(p,d,kind)
    else architecture(kind,p,d)
  },atlas)
  const lights=lighting(scene,renderer,sites,atlas)
  const frustum=new T.Frustum(),projection=new T.Matrix4(),lastProjection=new T.Matrix4()
  let changed=true
  function sync(s) {
    const powered=s.objects.some(o=>o.type==='power'&&o.active)
    const ready=s.objectives.some(o=>o.id==='data'&&o.done)
    const byCell=new Map(s.objects.map(o=>[key(o),o]))
    for(const tile of tiles) {
      tile.sight=s.visible.has(tile.id) ? 1 : s.explored.has(tile.id) ? .148 : 0
      const obj=byCell.get(tile.id)
      tile.portable=!!obj?.portable
      tile.kind=obj?deviceKind(obj,powered,ready):null
    }
    for(const site of sites) {
      const t=site.tile
      if(site.device) site.enabled=!!site.portable===t.portable && site.kind===t.kind
      site.brightness=t.zone==='choir'&&!powered&&!site.portable ? .096 : 1
    }
    atlas.bake(sites)
    changed=true
  }
  function update(t,camera) {
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const dirty=changed||!lastProjection.equals(projection)
    if(dirty) {
      frustum.setFromProjectionMatrix(projection)
      for(const site of sites) {
        site.visible=site.enabled && site.tile.sight>0 && frustum.intersectsSphere(site.sphere)
        if(site.visible&&site.high)
          site.visible=site.tile.sight===1 && wallVisible(site,camera.position)
        if(site.above?.visible) site.visible=false
      }
      batches.submit()
      lastProjection.copy(projection)
      changed=false
    }
    lights.update(t,camera,dirty)
  }
  sync(state)
  return {
    update,sync,
    dispose(){
      root.removeFromParent()
      batches.dispose()
      lights.dispose()
    }
  }
}
