import * as T from '../vendor/three.module.min.js'

// Short procedural cues, with no downloads. The audio graph starts on a gesture.
export function soundscape(){
  let ctx,master,noise,muted=false
  function unlock(){
    if(muted||!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=.43
      master.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*1.3,ctx.sampleRate)
      const d=noise.getChannelData(0)
      for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  function tone(freq,end,lifetime,volume,delay=0,wind=false){
    const t=ctx.currentTime+delay,env=ctx.createGain()
    const src=wind?ctx.createBufferSource():ctx.createOscillator()
    let wave=src
    if(wind){
      src.buffer=noise
      wave=ctx.createBiquadFilter()
      wave.type='lowpass'
      src.connect(wave)
    }
    wave.frequency.setValueAtTime(freq,t)
    wave.frequency.exponentialRampToValueAtTime(end,t+lifetime)
    env.gain.setValueAtTime(.0001,t)
    env.gain.exponentialRampToValueAtTime(volume,t+.008)
    env.gain.exponentialRampToValueAtTime(.0001,t+lifetime)
    wave.connect(env).connect(master)
    src.start(t)
    src.stop(t+lifetime+.02)
  }
  function play(type){
    if(muted||!ctx)return
    if(type==='shoot'||type==='explosion'){
      const boom=type==='explosion'
      tone(boom?109:154,24,boom?1.1:.55,1)
      tone(4800,110,.32,.95,0,true)
      tone(850,68,boom?1.2:.7,.86,.052,true)
      tone(2000,570,.19,.26,.17,true)
     }else if(type==='armor'){
      tone(6700,900,.17,.83,.06,true)
      for(let n=0;n<5;n++)tone(1850+n*412,740+n*172,.21,.094,.075+n*.037)
    }else if(type==='turn'||type==='won'||type==='lost'){
      [146.83,220,type==='lost'?155.56:293.66].forEach((f,i)=>tone(f,f*.99,1,.28,i*.14))
    }else if(type==='move'){
      tone(110,46,.16,.23)
      tone(1800,240,.14,.23,0,true)
    }else if(type==='tap'){
      tone(700,440,.067,.1)
    }else{
      tone(1850,385,.36,.66,.01,true)
      tone(313,72,.26,.38)
      tone(1170,980,.3,.065,.018)
    }
  }
  return {unlock,play,mute(value){muted=value;if(master)master.gain.value=value?0:.43}}
}

// One transient mesh for the sparks and tracer fragments of a volley.
export function createImpact(scene){
  const flash=new T.PointLight(0xffac4e,0,5)
  const capacity=240,particles=[]
  const geo=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array(capacity*6),3)
  const colors=new T.BufferAttribute(new Float32Array(capacity*6),3)
  geo.setAttribute('position',positions)
  geo.setAttribute('color',colors)
  geo.setDrawRange(0,0)
  const sparks=new T.LineSegments(geo,new T.LineBasicMaterial({
    vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
  }))
  sparks.frustumCulled=false
  scene.add(flash,sparks)
  let lightPeak=0,lightAge=1
  function burst(at,count,color,speed){
    for(let i=0;i<count;i++){
      const vel=new T.Vector3().randomDirection().multiplyScalar((.2+Math.random())*speed)
      vel.y+=speed*.3
      particles.push({at:at.clone(),v:vel,color:new T.Color(color),age:0,ttl:.12+Math.random()*.43})
    }
  }
  function impact(type,a,b,hit,acid,broken){
    const big=type==='explosion'
    const hue=acid?0xc7ea63:big?0xff8527:0xffce72
    if(type==='shoot'){
      for(let i=-2;i<=2;i++)particles.push({at:a.clone(),v:b.clone().sub(a),color:new T.Color(hue),age:0,ttl:.128,ray:true,offset:i*.013})
      burst(a,10,hue,3)
    }
    if(hit||big)burst(b,big?115:broken?48:24,broken?0xffffff:hue,big?9:4)
    if(hit&&!big)burst(b,12,acid?0xa3af57:0xbe2516,2.1)
    flash.position.copy(big||type==='melee'?b:a)
    flash.color.set(hue)
    lightPeak=big?128:type==='shoot'?28:6
    lightAge=0
    if(particles.length>capacity)particles.splice(0,particles.length-capacity)
  }
  function update(dt){
    lightAge+=dt
    flash.intensity=lightPeak*Math.exp(-lightAge*(lightPeak>100?9:22))
    let n=0
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i]
      if(p.age>p.ttl){particles.splice(i,1);continue}
      const k=1-p.age/p.ttl
      const {x,y,z}=p.at,v=p.v,c=p.color
      const size=p.ray?1:.036*k
      positions.setXYZ(n,x,y+(p.offset||0),z)
      positions.setXYZ(n+1,x+v.x*size,y+v.y*size+(p.offset||0),z+v.z*size)
      colors.setXYZ(n,c.r*k,c.g*k,c.b*k)
      colors.setXYZ(n+1,c.r*k,c.g*k,c.b*k)
      n+=2
      p.age+=dt
      if(!p.ray){
        p.at.addScaledVector(v,dt)
        v.y-=10*dt
        if(p.at.y<0)p.age=p.ttl+1
      }
    }
    geo.setDrawRange(0,n)
    positions.needsUpdate=colors.needsUpdate=true
  }
  return {impact,update}
}
