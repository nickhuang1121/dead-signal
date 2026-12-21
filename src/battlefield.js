import * as T from '../vendor/three.module.min.js'
import {createField} from './field.js'
import {createActors} from './actors.js'
import {createImpact} from './impact.js'
import {ground} from './atmosphere.js'
import {icon} from './glyphs.js'

const V=T.Vector3, clamp=T.MathUtils.clamp
const grid=2.4, vec=(p,h=0)=>new V(p.x*grid,h,p.z*grid)
const key=p=>p.x+','+p.z
const angle=d=>Math.atan2(d.x,d.z)
const diff=a=>Math.atan2(Math.sin(a),Math.cos(a))
const isShown=(s,u)=>!u.dead&&!u.evacuated&&(u.team==='player'||s.visible.has(key(u)))
const $=id=>document.getElementById(id)

function ink(scene,color,kind){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const g=c.getContext('2d')
  g.strokeStyle=g.fillStyle=color
  g.lineWidth=3
  if(kind==='unit'){
    const circle=(r,a=0,b=Math.PI*2)=>{
      g.beginPath();g.arc(128,128,r,a,b);g.stroke()
    }
    circle(107)
    g.lineWidth=7
    for(let n=0;n<4;n++)circle(116,n*Math.PI/2-.29,n*Math.PI/2+.29)
    g.beginPath();g.moveTo(128,255);g.lineTo(105,226);g.lineTo(151,226);g.fill()
  }else{
    g.globalAlpha=kind==='tile'?.05:.19
    g.fillRect(7,7,242,242)
    g.globalAlpha=kind==='tile'?.34:.75
    g.strokeRect(6,6,244,244)
    g.globalAlpha=kind==='tile'?.77:1
    g.lineWidth=5
    for(let i=0;i<4;i++){
      g.beginPath();g.moveTo(6,33);g.lineTo(6,6);g.lineTo(33,6);g.stroke()
      g.translate(256,0);g.rotate(Math.PI/2)
    }
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(grid,grid).rotateX(-Math.PI/2),mat,512)
  mesh.count=0
  mesh.renderOrder=kind==='unit'?5:2
  mesh.frustumCulled=false
  scene.add(mesh)
  const m=new T.Matrix4()
  return (tiles,y=.041)=>{
    mesh.count=Math.min(tiles.length,512)
    for(let i=0;i<mesh.count;i++){
      const p=tiles[i]
      m.makeRotationY(p.facing?angle(p.facing):0)
      mesh.setMatrixAt(i,m.setPosition(p.x*grid,y,p.z*grid))
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function battlefield(state,sound){
  const canvas=$('world'), touch=matchMedia('(pointer:coarse)').matches
  const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.16
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.enabled=true
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.1,145)
  const field=createField(scene,renderer,state)
  const actors=createActors(), bodies=new Map(),pool=new Map(), markers=[],canvasFX=createImpact(scene)
  const tiles=ink(scene,'#f1d697','tile'),selected=ink(scene,'#ffd783','unit')
  const hostile=ink(scene,'#e55b42','unit'),path=ink(scene,'#ffe6a3','area')
  const area=ink(scene,'#95d8d1','area'),danger=ink(scene,'#ff7258','area'),cursor=ink(scene,'#fff7cd','area')
  const hoverTile=ink(scene,'#dfc589','area')
  const here=new V(),goal=new V(),ray=new T.Raycaster(),floor=new T.Plane(new V(0,1,0),0)
  const projection=new V()
  let w,h,quality=touch?1:2,dynamicScale=1,defaultZoom=20,focusId=null
  let yaw=.42,pitch=.91,distance=20,azimuth=yaw,tilt=pitch,zoom=distance
  let time=0,previous=0,frames=0,refreshed=0,frameTask=null,playing=false
  const minX=Math.min(...state.map.tiles.map(t=>t.x)),maxX=Math.max(...state.map.tiles.map(t=>t.x))
  const minZ=Math.min(...state.map.tiles.map(t=>t.z)),maxZ=Math.max(...state.map.tiles.map(t=>t.z))
  function resolution(){
    const dpr=Math.min(devicePixelRatio,[.9,1.4,1.9][quality],Math.sqrt([510000,1230000,2650000][quality]/(w*h)))
    renderer.setSize(Math.round(w*dpr*dynamicScale),Math.round(h*dpr*dynamicScale),false)
  }
  function setQuality(q){
    quality=q
    dynamicScale=1
    renderer.shadowMap.enabled=q!==0
    resolution()
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    const changed=(camera.aspect<1)!==(w<h)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const old=defaultZoom
    defaultZoom=Math.max(22.75,19.65/camera.aspect)
    if(!focusId){
      zoom*=defaultZoom/old
      if(changed)azimuth=w<h?.105:.42
    }
    resolution()
  }
  function project(point){
    projection.copy(point).project(camera)
    if(projection.z<0||projection.z>1)return null
    return {x:(projection.x+1)*w*.5,y:(1-projection.y)*h*.5}
  }
  function cell(x,y){
    ray.setFromCamera({x:x*2/w-1,y:1-y*2/h},camera)
    const hit=ray.ray.intersectPlane(floor,new V())
    return hit?{x:Math.round(hit.x/grid),z:Math.round(hit.z/grid)}:null
  }
  function pan(dx,dy){
    if(focusId)focusId=null
    const step=zoom*2*Math.tan(camera.fov*Math.PI/360)/h
    const y=dy/Math.sin(tilt)
    goal.x=clamp(goal.x-(dx*Math.cos(azimuth)+y*Math.sin(azimuth))*step,minX*grid,maxX*grid)
    goal.z=clamp(goal.z+(dx*Math.sin(azimuth)-y*Math.cos(azimuth))*step,minZ*grid,maxZ*grid)
  }
  function orbit(y,x,factor=1){
    azimuth+=y
    tilt=clamp(tilt+x,.31,1.43)
    zoom=clamp(zoom*factor,4.3,Math.max(43,defaultZoom*1.53))
    if(focusId&&zoom>defaultZoom*.72)focusId=null
  }
  function look(p,reset=false,snap=false){
    if(reset||focusId){
      tilt=w<h?.89:.855;azimuth=w<h?.105:.42;zoom=defaultZoom
    }
    focusId=null
    goal.copy(vec(p,.82))
    // Leave a little more room ahead of the squad for the next move.
    goal.z-=Math.cos(azimuth)*grid*(w<h?.84:1.03)
    goal.x-=Math.sin(azimuth)*grid*(w<h?.84:1.03)
    if(snap){here.copy(goal);yaw=azimuth;pitch=tilt;distance=zoom}
  }
  function focus(p){
    if(focusId===p.id){look(p,true);return}
    focusId=p.id
    goal.copy(vec(p,1.45))
    azimuth=yaw+diff(angle(p.facing)+.39-yaw)
    tilt=.37
    zoom=Math.max(6.9,4.3/camera.aspect)
  }
  function keep(p){
    const pt=project(vec(p,1.4))
    if(focusId||!pt||pt.x<.16*w||pt.x>.84*w||pt.y<.2*h||pt.y>.7*h)look(p)
  }

  function body(u){
    let b=bodies.get(u.id)
    if(!b){
      let spare=pool.get(u.role)
      if(!spare)pool.set(u.role,spare=[])
      b=spare.pop()
      if(!b){
        b=actors.make(u.role)
        b.role=u.role
        ground(b.root,0,0,2.46,2.06,.93,.025)
        b.pose={walk:0,shoot:0,melee:0,hit:0,down:0}
        scene.add(b.root)
      }
      for(const k in b.pose)b.pose[k]=0
      b.root.visible=true
      b.root.position.copy(vec(u,.018))
      b.root.rotation.y=angle(u.facing)
      bodies.set(u.id,b)
    }
    return b
  }
  function tag(p,point,style,html){
    const el=document.createElement('div')
    el.className='tag '+style
    el.innerHTML=html
    $('markers').append(el)
    markers.push({p,point,el})
  }
  function sync(s){
    state=s
    field.sync(s)
    $('markers').replaceChildren()
    markers.length=0
    for(const [id,b] of bodies){
      if(s.units.some(u=>u.id===id&&isShown(s,u)&&u.role===b.role))continue
      b.root.visible=false
      pool.get(b.role).push(b)
      bodies.delete(id)
    }
    const enemies=[]
    for(const u of s.units){
      if(!isShown(s,u))continue
      const b=body(u)
      b.root.position.copy(vec(u,.018))
      b.root.rotation.y=angle(u.facing)
      b.pose.down=+u.down
      b.pose.guard=+!!u.effects['架盾']
      const p={id:u.id,x:u.x,z:u.z}
      const head=vec(p,u.down?1.55:u.role==='breaker'?3.94:3.55)
      if(u.team==='enemy'){
        enemies.push(p)
        tag(p,head,'foe','<span>'+u.name+'</span><b><i style="width:'+u.hp/u.maxHp*100+'%"></i></b>')
      }else{
        const symbol=u.down?'medkit':u.overwatch?'overwatch':u.role
        tag(p,head,'ally'+(u.down?' wounded':u.ap?'':' spent')+(u.hp<u.maxHp&&!u.down?' damaged':''),icon(symbol))
      }
    }
    for(const o of s.objects){
      if(o.destroyed||o.type==='cover'||!s.visible.has(key(o)))continue
      tag({id:o.id,x:o.x,z:o.z},vec(o,({vent:.55,exit:.65,door:2.85,barrel:1.65})[o.type]||2.12),
        'device '+o.type+(o.active?' active':''),icon(o.locked?'lock':o.type))
    }
    for(const p of s.signals)tag(p,vec(p,.8),'signal',icon('signal'))
    hostile(enemies,.052)
  }
  function highlight(u,reachable,preview){
    const mode=preview?.type
    const aoe=preview?.area||[]
    selected(u?[u]:[],.057)
    for(const m of markers)m.el.classList.toggle('current',!!u&&u.id===m.p.id)
    tiles(aoe.length?[]:reachable)
    area(mode==='overwatch'||mode==='guard'?aoe:[],.046)
    danger(mode==='grenade'||mode==='burst'||mode==='shoot'?aoe:[],.048)
    path(preview?.path||[],.051)
    cursor(preview&&Number.isFinite(preview.x)&&key(preview)!==key(u)?[preview]:[],.054)
    hoverTile([])
  }
  function pick(x,y,groundOnly=false){
    if(!groundOnly){
      for(const m of [...markers].reverse()){
        if(m.el.hidden)continue
        if(Math.abs(m.sx-x)<17&&Math.abs(m.sy-y)<16)return m.p
      }
      let best=1,found=null
      for(const u of state.units){
        if(!isShown(state,u))continue
        const feet=project(vec(u,.22)),head=project(vec(u,u.down?1:2.68))
        if(!feet||!head)continue
        const mid=project(vec(u,1.36)),side=project(vec(u,1.36).add(new V(Math.cos(yaw),0,-Math.sin(yaw))))
        if(!side||!mid)continue
        const radius=Math.max(13,Math.abs(mid.x-side.x)*.87)
        const d=Math.hypot((x-mid.x)/radius,(y-(feet.y+head.y)/2)/(Math.abs(feet.y-head.y)/2+radius*.45))
        if(d<best){found=u;best=d}
      }
      if(found)return {id:found.id,x:found.x,z:found.z}
    }
    const p=cell(x,y)
    if(!p||!state.explored.has(key(p)))return null
    if(groundOnly)return p
    const occupant=state.units.find(u=>key(p)===key(u)&&isShown(state,u))
    const obj=state.objects.find(o=>key(p)===key(o)&&!o.destroyed&&state.visible.has(key(o)))
    return {...p,id:(occupant||obj)?.id}
  }
  function hover(x,y){
    const p=cell(x,y)
    const ok=p&&state.explored.has(key(p))
    hoverTile(ok&&!playing&&!focusId?[p]:[],.061)
    canvas.style.cursor=ok?'pointer':'grab'
  }
  function screenPoint(p,h=1.35){return project(vec(p,h))}
  function tags(){
    for(const m of markers){
      const p=project(m.point)
      if(p&&m.el.classList.contains('foe')&&p.y>-38)p.y=Math.max(p.y,21)
      const hide=playing||!!focusId||!p||p.x<-20||p.x>w+20||p.y<-20||p.y>h+20
      if(m.el.hidden!==hide)m.el.hidden=hide
      if(hide)continue
      m.sx=p.x;m.sy=p.y
      m.el.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-50%)'
    }
  }

  function portrait(u){
    const b=body(u)
    const studio=new T.Scene()
    studio.environment=scene.environment
    studio.environmentIntensity=.75
    studio.background=new T.Color(0x1b1815)
    studio.add(new T.HemisphereLight(0xfff1db,0x614835,1.24))
    for(const [x,y,z,col,power] of [[2,5,3,0xffe3b3,3.7],[-3,2,0,0xbde0ff,2],[0,3,-3,0xff9841,4]]){
      const l=new T.DirectionalLight(col,power)
      l.position.set(x,y,z)
      studio.add(l)
    }
    studio.add(b.root)
    b.root.position.set(0,0,0)
    b.root.rotation.y=.52
    b.update(0,b.pose)
    const lens=new T.PerspectiveCamera(24,1,.08,10)
    lens.position.set(0,2.73,2.52)
    lens.lookAt(0,2.42,0)
    renderer.setSize(176,176,false)
    renderer.render(studio,lens)
    const url=canvas.toDataURL('image/webp',.93)
    scene.add(b.root)
    return url
  }
  async function load(){
    const portraits={}
    for(const u of state.units.filter(u=>u.team==='player')){
      $('loader').querySelector('p').textContent='整備部隊　·　'+u.name
      await new Promise(requestAnimationFrame)
      portraits[u.role]=portrait(u)
    }
    $('loader').querySelector('p').textContent='接入船艙訊號'
    await new Promise(requestAnimationFrame)
    resize()
    sync(state)
    look(state.units[0],true,true)
    draw(performance.now())
    renderer.setAnimationLoop(draw)
    $('loader').classList.add('loaded')
    return portraits
  }
  function animate(ms,fn){
    return new Promise(resolve=>{
      const start=performance.now()
      frameTask=now=>{
        const p=clamp((now-start)/ms,0,1)
        fn(p)
        if(p>=1){frameTask=null;resolve()}
      }
    })
  }
  function float(p,msg,good=false){
    const pos=project(vec(p,2.64))
    if(!pos)return
    const el=document.createElement('span')
    el.className='float'+(good?' positive':'')
    el.textContent=msg
    el.style.left=pos.x+'px'
    el.style.top=pos.y+'px'
    $('markers').append(el)
    el.addEventListener('animationend',()=>el.remove(),{once:true})
  }
  async function play(events,cinema,report){
    playing=true
    highlight(null,[],null)
    hostile([])
    let closeup=false
    const old={zoom,tilt,azimuth,at:goal.clone()}
    const shown=events.filter(e=>e.visible)
    for(const e of shown){
      const {type,actor,target,from}=e
      if(e.text)report(e)
      const unit=state.units.find(u=>u.id===actor)
      let b=bodies.get(actor),v=bodies.get(target)
      if(!b&&unit&&(type==='move'||type==='shoot'||type==='melee')){
        b=body({...unit,...(from||e)})
      }
      if(type==='move'&&b){
        const a=vec(from,.018),end=vec(e,.018)
        if(e.vent||from.x===e.x&&from.z===e.z){b.root.position.copy(end);continue}
        if(unit.team==='player')keep(e)
        const start=b.root.rotation.y,turn=diff(angle(end.clone().sub(a))-start)
        sound.play(type)
        await animate(cinema?unit.team==='player'?196:130:68,p=>{
          b.root.position.lerpVectors(a,end,p)
          b.root.rotation.y=start+turn*Math.min(p*2,1)
          b.pose.walk=Math.sin(p*Math.PI)
        })
      }else if(type==='shoot'||type==='melee'){
        const end=vec(e,1.62),a=vec(from||unit,1.92)
        if(b)b.root.rotation.y=angle(end.clone().sub(a))
        if(cinema&&!closeup&&!e.watch&&unit?.team==='player'){
          goal.lerpVectors(a,end,.51)
          const length=a.distanceTo(end)
          azimuth=yaw+diff(angle(end.clone().sub(a))-1.22-yaw)
          tilt=.46
          zoom=Math.max(7.7,(length+5)*1.65/camera.aspect)
          if(zoom>defaultZoom)zoom=defaultZoom
          closeup=true
          await animate(305,()=>{})
        }else if(cinema&&!closeup)keep(e)
        let count=0
        const burst=e.mode==='burst'?unit.burst:1
        await animate(cinema?burst>1?790:495:223,p=>{
          const k=Math.sin(p*Math.PI)
          if(b)b.pose[type]=k
          if(v&&e.hit)v.pose.hit=p>.3?Math.sin((p-.3)/.7*Math.PI):0
          if(p>=(cinema?.26:.13)+count*.18&&count<burst){
            sound.play(type)
            const origin=b?.muzzle?.getWorldPosition(new V())||a
            const hit=e.hit?end:end.clone().add(new V(1.2,1.1,-.7))
            canvasFX.impact(type,origin,hit,e.hit,unit?.role==='spitter',e.broken)
            if(e.broken&&count===0)sound.play('armor')
            if(count===0&&(!e.hit||e.damage))float(e,e.hit?(e.broken?'碎甲 ':e.critical?'暴擊 ':'')+'−'+e.damage:'未命中',!e.hit)
            count++
          }
        })
      }else if(type==='death'||type==='down'||type==='revive'){
        if(v)await animate(cinema?405:144,p=>v.pose.down=type==='revive'?1-p:p)
      }else if(type==='explosion'){
        const at=vec(e,1)
        sound.play(type)
        canvasFX.impact(type,at,at,true)
        await animate(cinema?505:246,()=>{})
      }else if(type==='damage'){
        float(e,(e.broken?'碎甲 ':'')+'−'+e.damage)
        if(e.broken){sound.play('armor');canvasFX.impact('melee',vec(e,1),vec(e,1),true,false,true)}
      }
      else if(type==='signal'||type==='spawn')continue
      else if(type==='turn')sound.play(type)
      else if(e.text){
        sound.play(type)
        await animate(cinema?226:84,()=>{})
      }
    }
    if(closeup) {
      zoom=old.zoom;tilt=old.tilt;azimuth=old.azimuth;goal.copy(old.at)
    }
    playing=false
    sync(state)
  }
  function draw(now){
    const dt=clamp((now-previous)/1000,0,.15)
    time+=dt;previous=now
    if(frameTask)frameTask(now)
    const fade=1-Math.exp(-dt*12)
    here.lerp(goal,fade)
    yaw+=diff(azimuth-yaw)*fade
    pitch+=(tilt-pitch)*fade
    distance+=(zoom-distance)*fade
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(here)
    camera.lookAt(here)
    camera.updateMatrixWorld()
    for(const b of bodies.values())b.update(time,b.pose)
    field.update(time,camera)
    canvasFX.update(dt)
    tags()
    renderer.render(scene,camera)
    frames++
    if(now-refreshed>=1250){
      const fps=frames*1000/(now-refreshed)
      const info=renderer.info.render
      if(!$('stats').hidden)$('stats').textContent=Math.round(fps)+' FPS · '+canvas.width+' × '+canvas.height+'\n'+info.calls+' calls · '+Math.round(info.triangles/1000)+'k tris'
      if(touch&&frames>6){
        const next=clamp(dynamicScale+(fps<26?-.08:fps>43?.04:0),.66,1)
        if(next!==dynamicScale){dynamicScale=next;resolution()}
      }
      frames=0;refreshed=now
    }
  }
  window.addEventListener('resize',resize)
  return {load,sync,highlight,screenPoint,pan,orbit,look,keep,focus,pick,hover,play,setQuality}
}
