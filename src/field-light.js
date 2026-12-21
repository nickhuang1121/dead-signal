import * as T from '../vendor/three.module.min.js'
import { group, rng, V } from './kit.js'
import { studio, sun, point, glow } from './atmosphere.js'

export const STEP=2.4

// The four channels store warm bounce, contact shading, red bounce and live
// candlelight. Sources are rasterised in deck space when a switch changes.
export function lightDeck(tiles) {
  const xs=tiles.map(t=>t.x), zs=tiles.map(t=>t.z)
  const left=Math.min(...xs)-2, top=Math.min(...zs)-2
  const pitch=10
  const width=(Math.max(...xs)-left+2)*pitch
  const height=(Math.max(...zs)-top+2)*pitch
  const scale=pitch/STEP
  const data=new Uint8Array(width*height*4)
  const texture=new T.DataTexture(data,width,height)
  texture.magFilter=texture.minFilter=T.LinearFilter
  const transform=new T.Vector4(scale/width,scale/height,-left*pitch/width,-top*pitch/height)
  const anchors={lamps:[],alerts:[],candles:[]}
  const oscillation={value:new T.Vector2(1,1)}
  function stamp(x,z,r,channel,energy) {
    const u=x*scale-left*pitch-.5,v=z*scale-top*pitch-.5
    const span=r*scale
    for(let j=Math.max(0,Math.ceil(v-span));j<Math.min(height,v+span);j++) {
      for(let i=Math.max(0,Math.ceil(u-span));i<Math.min(width,u+span);i++) {
        const f=1-((u-i)**2+(v-j)**2)/(span*span)
        if(f<=0) continue
        const index=(j*width+i)*4+channel
        data[index]=Math.min(255,data[index]+Math.round(255*energy*f*f))
      }
    }
  }
  return {
    transform,texture,anchors,oscillation,
    lamp(site, family, pos) {anchors[family].push({site,pos})},
    bake(sites) {
      data.fill(0)
      for(const s of sites) {
        if(!s.enabled || !s.tile.sight) continue
        if(s.base) stamp(s.x,s.z,1.58,1,.85)
        if(s.solid) stamp(s.x,s.z,1.91,1,.98)
        if(s.soot) stamp(s.x,s.z,1.6,1,.44)
      }
      for(const [family,lights] of Object.entries(anchors)) for(const {site,pos} of lights) {
        if(!site.enabled || !site.tile.sight) continue
        const e=site.tile.sight
        if(family==='lamps') stamp(pos.x,pos.z,3.89,0,.98*e)
        if(family==='alerts') stamp(pos.x,pos.z,2.81,2,.71*e)
        if(family==='candles') stamp(pos.x,pos.z,2.12,3,.272*e)
      }
      texture.needsUpdate=true
    }
  }
}

function aureoles(parent,atlas) {
  const lists=[]
  for(const [family,color,d] of [['lamps',0xffa246,4.27],['alerts',0xff2a08,2.84],['candles',0xffbc52,1.57]]) {
    const entries=atlas.anchors[family]
    const mat=glow(parent,entries.map(a=>a.pos),color,d,.86)
    const points=parent.children[parent.children.length-1]
    points.frustumCulled=false
    const g=points.geometry
    lists.push({family,entries,g,mat})
  }
  return {
    refresh() {
      for(const {family,entries,g} of lists) {
        let k=0
        for(const {site,pos} of entries) {
          if(site.visible && site.tile.sight===1 && (family==='candles'||site.brightness>.25))
            g.attributes.position.setXYZ(k++,pos.x,pos.y,pos.z)
        }
        g.setDrawRange(0,k)
        if(k) g.attributes.position.needsUpdate=true
      }
    },
    animate(flame,alarm) {
      lists[0].mat.opacity=.71+flame*.12
      lists[1].mat.opacity=.71*alarm
      lists[2].mat.opacity=.83*flame
    }
  }
}

// All steam plumes share the same softly feathered point sprites.
function atmosphere(parent,sites) {
  const vents=sites.filter(s=>s.kind==='vent'||s.kind==='steam')
  const paint=document.createElement('canvas')
  paint.width=paint.height=64
  const c=paint.getContext('2d')
  const air=c.createRadialGradient(32,32,0,32,32,32)
  air.addColorStop(0,'#ffffffeb')
  air.addColorStop(.4,'#ffffff85')
  air.addColorStop(1,'#ffffff00')
  c.fillStyle=air
  c.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(paint)
  const random=rng(17382)
  function cloud(n,size,opacity,color) {
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
    geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(n*4),4))
    const material=new T.PointsMaterial({
      map,size,opacity,color,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    })
    const obj=new T.Points(geometry,material)
    obj.frustumCulled=false
    parent.add(obj)
    return geometry
  }
  const vapor=cloud(8*vents.length,2.57,.129,0xc9d6dc)
  const dust=cloud(272,.069,.78,0xf9cf96)
  const specks=Array.from({length:272},()=>new V((random()-.5)*18,random()*5,(random()-.5)*17))
  return {
    update(t,focus) {
      let count=0
      for(const s of vents) {
        if(!s.visible || s.tile.sight!==1) continue
        const f=Math.max(.08,Math.sin(s.z*.37+s.x+t*.85))
        for(let i=0;i<8;i++) {
          const v=(t*.31+i*.125+Math.abs(s.x*.81))%1
          vapor.attributes.position.setXYZ(count,s.x+Math.sin(i+4*v)*.34*v,.066+v*1.95,s.z+.39*v)
          vapor.attributes.color.setXYZW(count,1,1,1,f*(1-v)**1.53)
          count++
        }
      }
      vapor.setDrawRange(0,count)
      vapor.attributes.position.needsUpdate=vapor.attributes.color.needsUpdate=true
      for(let i=0;i<specks.length;i++) {
        const v=specks[i], h=(v.y+t*(.034+.009*(i%7)))%5
        const x=v.x+18*Math.round((focus.x-v.x)/18)
        const z=v.z+17*Math.round((focus.z-v.z)/17)
        const falloff=Math.max(0,1-((x-focus.x)**2+(z-focus.z)**2)/69)
        dust.attributes.position.setXYZ(i,x+.12*Math.sin(t*.46+i),h,z+.12*Math.sin(t*.29-i))
        dust.attributes.color.setXYZW(i,1,1,1,falloff*Math.sin(Math.PI*h/5))
      }
      dust.attributes.position.needsUpdate=dust.attributes.color.needsUpdate=true
    },
    dispose(){map.dispose()}
  }
}

export function lighting(scene,renderer,sites,atlas) {
  const root=group(scene)
  const before={background:scene.background,fog:scene.fog,environment:scene.environment,environmentIntensity:scene.environmentIntensity}
  const environment=before.environment||studio()
  scene.environment=environment
  scene.environmentIntensity=.348
  scene.background=new T.Color(0x090a0c)
  scene.fog=new T.Fog(0x12181b,17,38)
  root.add(new T.HemisphereLight(0xafc4d8,0x493727,.497))
  const key=sun(root,0xffe1b8,2.54,-8,13,5)
  root.add(key.target)
  const shadow=key.shadow
  const extent=11.5
  Object.assign(shadow.camera,{near:.8,far:43,top:extent,bottom:-extent,left:-extent,right:extent})
  shadow.camera.updateProjectionMatrix()
  shadow.bias=-.00045
  shadow.normalBias=.028
  shadow.mapSize.setScalar(Math.min(1536,renderer.capabilities.maxTextureSize))
  sun(root,0xb3d6ff,1.85,3.9,3.34,-7)
  sun(root,0xff9742,.87,-7,1,-2)
  const lamps=[point(root,0xff9631,0,0,3,0,5.7),point(root,0xffad5b,0,0,3,0,5.7)]
  const corridor=sites.filter(s=>s.kind==='threshold')
  const inspection=point(root,0xafcff1,0,0,4.3,0,8.4)
  for(const s of corridor) {
    inspection.position.x+=s.x/corridor.length
    inspection.position.z+=s.z/corridor.length
  }
  const glowPoints=aureoles(root,atlas)
  const air=atmosphere(root,sites)
  const focus=new V(),offset=new V(-9.7,15.2,6.7),target=new V()
  let lastTime=0
  return {
    update(t,camera,dirty) {
      const dt=Math.min(.16,Math.max(0,t-lastTime))
      const flare=.93+.106*Math.cos(11.2*t)+.072*Math.sin(16.4*t)
      const pulse=.814+.307*Math.sin(t*2.85)
      atlas.oscillation.value.set(flare,pulse)
      glowPoints.animate(flare,pulse)
      if(dirty) glowPoints.refresh()
      camera.getWorldDirection(focus)
      const depth=Math.max(2,(camera.position.y-.9)/Math.max(.19,-focus.y))
      focus.multiplyScalar(depth).add(camera.position)
      key.castShadow=renderer.shadowMap.enabled
      key.position.copy(focus).add(offset)
      key.target.position.copy(focus)
      scene.fog.near=Math.max(2,depth-1.5)
      scene.fog.far=depth+19
      inspection.intensity=corridor.some(s=>s.visible&&s.tile.sight===1)?24.3:0
      // Two close practicals for specular reflections on moving armour.
      let nearest=null
      for (const light of lamps) {
        let best=73,source=null
        for(const entry of atlas.anchors.lamps) {
          const s=entry.site
          if(!s.visible || s.tile.sight!==1 || s.brightness<.37 || entry===nearest) continue
          const dist=entry.pos.distanceToSquared(focus)
          if(dist<best) {best=dist;source=entry}
        }
        const gain=source ? 7.5 : 0
        if(source && source!==light.userData.source && light.intensity>.14) {
          light.intensity*=Math.exp(-dt*18)
        } else {
          light.userData.source=source
          if(source) {
            const s=source.site
            target.copy(source.pos)
            target.x+=s.nx*.49
            target.z+=s.nz*.49
            light.position.copy(target)
          }
          light.intensity=T.MathUtils.lerp(light.intensity,gain,lastTime===0?1:1-Math.exp(-dt*15))
        }
        nearest=source
      }
      air.update(t,focus)
      lastTime=t
    },
    dispose() {
      root.removeFromParent()
      root.traverse(o=>{if(o.isPoints){o.geometry.dispose();o.material.dispose()}})
      shadow.dispose()
      air.dispose()
      atlas.texture.dispose()
      if(!before.environment) environment.dispose()
      Object.assign(scene,before)
    }
  }
}
