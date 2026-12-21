import * as T from '../vendor/three.module.min.js'
import { OrbitControls } from '../vendor/controls/OrbitControls.js'
import { V, group } from './kit.js'
import { batch } from './batch.js'
import { createSoldier } from './soldier.js'
import { createPlinth } from './plinth.js'
import { createPenitent } from './penitent.js'
import { buildNave } from './nave.js'
import { models, loadModel } from './models.js'
import { studio, sun, point, glow, ground, particles, backdrop, cathedral } from './atmosphere.js'

const $=id=>document.getElementById(id)
const canvas=$('world'), loader=$('loader')
const clamp=T.MathUtils.clamp
const touch=matchMedia('(pointer:coarse)').matches
const preferences={
  get(key){try{return localStorage.getItem('dead-signal.'+key)}catch{return null}},
  set(key,value){try{localStorage.setItem('dead-signal.'+key,value)}catch{}}
}
const profiles=[
  {dpr:.94,pixels:610000,shadows:0},
  {dpr:1.4,pixels:1210000,shadows:1024},
  {dpr:1.85,pixels:2650000,shadows:2048}
]

async function launch(){
  const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance',alpha:false})
  renderer.autoClear=false
  renderer.info.autoReset=false
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.16
  renderer.shadowMap.type=T.PCFShadowMap
  const camera=new T.PerspectiveCamera(39,1,.038,58)
  const pivot=camera.clone()
  const controls=new OrbitControls(pivot,canvas)
  controls.enableDamping=true
  controls.dampingFactor=.096
  controls.rotateSpeed=.64
  controls.zoomSpeed=.84
  controls.screenSpacePanning=true
  const model=new T.Scene(), field=new T.Scene()
  model.environment=field.environment=studio()
  model.environmentIntensity=.61
  const platform=group(model)
  const soldier=await loadModel(models.soldier,createSoldier)
  const plinth=createPlinth()
  batch(plinth.root)
  platform.add(soldier.root,plinth.root)
  const candleGlow=glow(platform,plinth.candles,0xffb05b,.71,.83)
  const candleLight=point(platform,0xff9d39,.68,.82,.49,.67,1.63)
  model.add(new T.HemisphereLight(0xbfcfd9,0x614431,.46))
  sun(model,0xffab54,4.82,2,2.4,-3.5)
  sun(model,0xa9d6ff,1.25,3.68,1.4,.47)
  sun(model,0xc6e6ff,2.73,-2.1,1.1,-2.52)
  const dust=particles(model,188,5.4,4,-.29)
  const nave=buildNave()
  batch(nave.root)
  const ambient=cathedral(field,nave)
  const background=backdrop(renderer)
  const enemy=await loadModel(models.penitent,createPenitent)
  const actors=group(field)
  actors.add(enemy.root)
  enemy.root.position.set(1.25,.013,-1.65)
  enemy.root.rotation.y=-.556
  const soldierMount=group(actors,-1.25,.013,1.9)
  soldierMount.rotation.y=2.09
  for(const [body,feet] of [[soldierMount,[[-.37,.16],[.34,-.12]]],[enemy.root,[[-.39,.32],[.49,-.42]]]]){
    ground(body,0,0,2.21,1.78,.79)
    for(const [x,z] of feet)ground(body,x,z,.78,.94,.98)
  }
  ground(nave.root,0,0,4.36,4.23,.86,.018).name='plinthShadow'
  const enemyLight=point(actors,0xff7534,9,1.86,2.46,-2.89,4)
  point(actors,0xdaeeff,9,-1.25,3.85,2.61,5)
  point(actors,0xffad51,7.7,-2.42,1.6,.84,3.6)
  point(actors,0xc6ddff,8,1.58,3.67,-.49,4.3)
  const key=sun(model,0xffebcb,3.25,-3.57,6,4.36)
  key.castShadow=true
  key.shadow.bias=-.00035
  key.shadow.normalBias=.009
  key.shadow.radius=1.7
  const shadowCamera=key.shadow.camera
  shadowCamera.near=.5
  shadowCamera.far=21

  let mode='model', stageModel, width, height, baseDistance, aspect
  let quality=clamp(Number(preferences.get('quality')??(touch?1:2))||0,0,2)
  let scale=1, lastMode=0, time=0, previous=0, refreshed=0, frames=0, ready=false
  let lastPosition=new V(), lastTarget=new V()
  const buttons=[...document.querySelectorAll('[data-mode]')]
  const qualityBtns=[...document.querySelectorAll('[data-quality]')]
  function resolution() {
    const preset=profiles[quality]
    const dpr=Math.min(window.devicePixelRatio,preset.dpr,Math.sqrt(preset.pixels/(width*height)))*scale
    const w=Math.round(width*dpr),h=Math.round(height*dpr)
    renderer.setSize(w,h,false)
    background.resize(w,h)
  }
  function setQuality(index){
    quality=index
    qualityBtns.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)))
    const size=profiles[index].shadows
    renderer.shadowMap.enabled=!!size
    key.castShadow=!!size
    if(key.shadow.map){
      key.shadow.map.dispose()
      key.shadow.map=null
    }
    key.shadow.mapSize.setScalar(size||512)
    scale=1
    resolution()
  }
  function stage(mini){
    if(stageModel===mini)return
    stageModel=mini
    actors.visible=!mini
    nave.root.position.y=mini?-.253:0
    nave.root.getObjectByName('plinthShadow').visible=mini
    ;(mini?platform:soldierMount).add(soldier.root)
    ;(mini?model:field).add(key,key.target)
    key.target.position.set(0,mini?1.27:0,0)
    key.position.set(mini?-4.21:-3.61,mini?6:8,mini?3.45:2.4)
    key.intensity=mini?3.21:2.37
    const span=mini?2.05:5.72
    Object.assign(shadowCamera,{left:-span,right:span,bottom:-span,top:span})
    shadowCamera.updateProjectionMatrix()
    key.shadow.needsUpdate=true
    lastPosition.setScalar(100)
  }
  function reset(){
    lastMode=time
    controls.enabled=mode!=='cinema'
    controls.enableDamping=false
    controls.update()
    controls.enableDamping=true
    if(mode==='model'){
      stage(true)
      pivot.fov=38
      const h=height<520?4.96:4.64
      baseDistance=Math.max(h,2.67/aspect)/(2*Math.tan(pivot.fov*Math.PI/360))
      controls.target.set(0,height<520?1.04:aspect<.64?1.16:1.015,0)
      pivot.position.setFromSphericalCoords(baseDistance,1.393,.294).add(controls.target)
      Object.assign(controls,{minPolarAngle:.21,maxPolarAngle:1.762,minDistance:1.52,maxDistance:baseDistance*1.37,minAzimuthAngle:-Infinity,maxAzimuthAngle:Infinity})
    }else{
      stage(false)
      pivot.fov=43
      const portrait=aspect<1
      baseDistance=Math.max(10.45,5.83/aspect)
      controls.target.set(0,.82,-.12)
      pivot.position.setFromSphericalCoords(baseDistance,portrait?.68:.974,portrait?-.287:.546).add(controls.target)
      Object.assign(controls,{minPolarAngle:.12,maxPolarAngle:1.459,minDistance:2.6,maxDistance:baseDistance*1.46,minAzimuthAngle:-1.41,maxAzimuthAngle:1.41})
    }
    platform.rotation.y=0
    pivot.updateProjectionMatrix()
    controls.update()
  }
  function resize(){
    width=canvas.clientWidth
    height=canvas.clientHeight
    aspect=width/height
    pivot.aspect=camera.aspect=aspect
    resolution()
    reset()
  }
  function setMode(name){
    mode=name
    document.body.dataset.mode=name
    buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode)))
    $('curtain').style.opacity='0'
    close()
    reset()
  }
  function close(){
    $('settings').hidden=true
    $('options').setAttribute('aria-expanded','false')
  }
  $('options').onclick=()=>{
    $('settings').hidden=!$('settings').hidden
    $('options').setAttribute('aria-expanded',String(!$('settings').hidden))
  }
  $('fullscreen').hidden=!document.fullscreenEnabled
  $('fullscreen').onclick=async()=>{
    close()
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement
    $('fullscreen').setAttribute('aria-label',full?'離開全螢幕':'全螢幕')
    $('fullscreen').title=full?'離開全螢幕':'全螢幕'
  })
  $('monitor').onchange=()=>{
    $('stats').hidden=!$('monitor').checked
    if(!$('stats').textContent)$('stats').textContent='… FPS'
  }
  $('reset').onclick=()=>{ reset();close() }
  canvas.addEventListener('dblclick',reset)
  canvas.addEventListener('pointerdown',close)
  buttons.forEach(btn=>{btn.onclick=()=>setMode(btn.dataset.mode)})
  qualityBtns.forEach((btn,i)=>{btn.onclick=()=>{setQuality(i);preferences.set('quality',String(i))}})
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape')close()
    if(e.key==='Home')reset()
    if(e.key==='f'||e.key==='F')$('monitor').click()
    if(['1','2','3'].includes(e.key))setMode(buttons[Number(e.key)-1].dataset.mode)
  })
  window.addEventListener('resize',resize)
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    loader.classList.remove('loaded')
    loader.querySelector('p').textContent='正在恢復繪圖環境…'
  })
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  resize()
  setQuality(quality)
  setMode('model')

  const focus=new V(), eye=new V(), offset=new V()
  const cuts=[
    // duration, miniature, lens, start/end camera and start/end focus
    [9,true,33,[1.56,2.01,2.79],[-.53,2.39,2.88],[.14,1.94,0],[0,2.14,.03]],
    [7,true,32,[-1.54,1.36,2.62],[1.32,1.16,2.63],[-.2,1.4,.46],[.49,1.63,.44]],
    [9,false,38,[-1.18,1.42,1.6],[1.87,2.29,1.73],[1.22,1.72,-1.65],[1.14,1.94,-1.58]],
    [10,false,43,[3.04,2.36,5.15],[4.43,6.66,6.29],[0,1.26,-.34],[0,.74,-.51]],
    [9,true,36,[-2.83,1.6,4.92],[1.36,1.72,6.48],[0,1.31,0],[0,1.17,0]]
  ]
  const duration=cuts.reduce((a,c)=>a+c[0],0)
  function cinema(){
    let seconds=(time-lastMode)%duration
    for(const [length,mini,fov,from,to,a,b] of cuts){
      if(seconds>=length){seconds-=length;continue}
      stage(mini)
      const u=seconds/length
      const t=u*.33+.67*u*u*(3-2*u)
      eye.fromArray(from).lerp(offset.fromArray(to),t)
      focus.fromArray(a).lerp(offset.fromArray(b),t)
      if(aspect<.92) {
        const pull=Math.min(1.6,Math.pow(.92/aspect,.66))
        eye.sub(focus).multiplyScalar(pull).add(focus)
        if(!mini&&eye.z>4.5)eye.x*=.45
      }
      camera.position.copy(eye)
      camera.fov=fov
      camera.lookAt(focus)
      $('curtain').style.opacity=String(clamp(1-Math.min(seconds,length-seconds)/.44,0,1))
      break
    }
  }
  function orbit(){
    controls.update()
    focus.copy(controls.target)
    if(stageModel)focus.clamp(new V(-.98,.08,-.37),new V(.98,2.79,.37))
    else focus.clamp(new V(-2.2,.14,-5.8),new V(2.2,2.96,2.24))
    pivot.position.add(offset.subVectors(focus,controls.target))
    controls.target.copy(focus)
    camera.fov=pivot.fov
    if(stageModel){
      platform.rotation.y=-controls.getAzimuthalAngle()
      focus.y+=.92*clamp((baseDistance-controls.getDistance())/(baseDistance-2),0,1)
      camera.position.setFromSphericalCoords(controls.getDistance(),controls.getPolarAngle(),0).add(focus)
    }else camera.position.copy(pivot.position)
    camera.lookAt(focus)
  }
  function draw(now){
    const dt=Math.min(.1,(now-previous)*.001)
    time+=dt
    previous=now
    if(mode==='cinema')cinema()
    else orbit()
    camera.updateProjectionMatrix()
    soldier.update(time)
    if(!stageModel)enemy.update(time)
    ambient(time)
    const flicker=.84+.16*Math.sin(12.4*time)+.09*Math.cos(20*time)
    candleLight.intensity=flicker*.76
    candleGlow.opacity=flicker
    enemyLight.intensity=9.7+1.16*Math.sin(time*2.09)
    const {x,z}=camera.position
    nave.right.visible=x<3.44
    nave.left.visible=x>-3.44
    renderer.info.reset()
    renderer.clear()
    if(stageModel){
      const moved=lastPosition.distanceToSquared(camera.position)>.0001||lastTarget.distanceToSquared(focus)>.0001
      lastPosition.copy(camera.position)
      lastTarget.copy(focus)
      background.draw(field,camera,time,moved)
      dust(time)
      renderer.render(model,camera)
    }else renderer.render(field,camera)
    if(!ready){
      ready=true
      loader.classList.add('loaded')
      refreshed=performance.now()
    }
    frames++
    if(now-refreshed>=1100){
      const fps=frames*1000/(now-refreshed)
      if(!$('stats').hidden){
        const info=renderer.info.render
        $('stats').textContent=Math.round(fps)+' FPS   '+Math.round(1000/fps)+' ms\n'+canvas.width+' × '+canvas.height+'\n'+info.calls+' calls   '+Math.round(info.triangles/1000)+'k tris'
      }
      if(touch&&frames>7){
        const next=clamp(scale+(fps<27?-.09:fps>46?.04:0),.66,1)
        if(next!==scale){scale=next;resolution()}
      }
      frames=0;refreshed=now
    }
  }
  renderer.setAnimationLoop(draw)
}

launch().catch(error=>{
  console.error(error)
  loader.querySelector('p').textContent='無法初始化 3D 場景。請確認使用支援 WebGL 2 的瀏覽器，並開啟硬體加速。'
})
