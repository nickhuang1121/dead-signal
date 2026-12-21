import * as T from '../vendor/three.module.min.js'
import { M, V, mesh, rng } from './kit.js'

// Broad soft boxes reflected in the metal. Only the nearby rig catches
// the warm floor card. Ambient light in the nave stays much colder.
export function studio() {
  const w=256, h=128, rgba=new Float32Array(w*h*4)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=(x+w*y)*4
    const a=Math.PI*(x/w*2-1),b=Math.PI*(y/h-.5)
    const u=Math.cos(b)*Math.cos(a),v=Math.sin(b),z=Math.cos(b)*Math.sin(a)
    const cool=Math.max(0,-.35*u+.57*v-.74*z)**24*6
       +(u>.72&&v<.71&&v>-.24&&z<.2?1.4:0)
    const warm=(v>.58&&z>0&&u<.05?2.4:0)+Math.max(0,.72*u+.32*v-.61*z)**42*7
      +Math.max(0,-.74*u-.17*v+.63*z)**32*1.2
    rgba[i]=.127+cool*.69+warm
    rgba[i+1]=.139+cool*.8+warm*.77
    rgba[i+2]=.15+cool+warm*.53
    rgba[i+3]=1
  }
  const tex=new T.DataTexture(rgba,w,h,T.RGBAFormat,T.FloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.needsUpdate=true
  return tex
}
export function point(parent,color,intensity,x,y,z,distance=5) {
  const light=new T.PointLight(color,intensity,distance,2)
  light.position.set(x,y,z)
  parent.add(light)
  return light
}
export function sun(parent,color,intensity,x,y,z) {
  const light=new T.DirectionalLight(color,intensity)
  light.position.set(x,y,z)
  parent.add(light)
  return light
}
function radial(stops){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  const brush=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [p,a] of stops)brush.addColorStop(p,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=brush;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}
const halo=radial([[0,1],[.05,.91],[.14,.48],[.32,.14],[.63,.038],[1,0]])
const velvet=radial([[0,1],[.23,.82],[.62,.29],[1,0]])
export function ground(parent,x,z,w,h,alpha=.95,y=.008) {
  const mat=new T.MeshBasicMaterial({map:velvet,color:0x020201,transparent:true,depthWrite:false,opacity:alpha})
  const plane=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z)
  plane.rotation.x=-Math.PI*.5
  plane.renderOrder=1
  return plane
}

// One draw per glow family, independent of the number of votives.
export function glow(parent,positions,color,size,opacity) {
  const g=new T.BufferGeometry().setFromPoints(positions)
  const mat=new T.PointsMaterial({
    map:halo,color,size,transparent:true,opacity,blending:T.AdditiveBlending,
    depthTest:true,depthWrite:false,toneMapped:false
  })
  const points=new T.Points(g,mat)
  points.renderOrder=3
  parent.add(points)
  return mat
}
export function particles(parent,count,width,depth,offset=0) {
  const rand=rng(count+40)
  const pos=Array.from({length:count},()=>new V(width*(rand()-.5),rand()*5,(rand()-.5)*depth+offset))
  const geo=new T.BufferGeometry().setFromPoints(pos)
  const mat=new T.PointsMaterial({color:0xffdda2,map:velvet,transparent:true,depthWrite:false,blending:T.AdditiveBlending,size:.018,opacity:.54})
  const cloud=new T.Points(geo,mat)
  parent.add(cloud)
  return t=>{
    const a=geo.attributes.position
    for(let i=0;i<a.count;i++){
      const v=pos[i]
      a.setXYZ(i,v.x+.113*Math.sin(.59*t+i*1.41),(v.y+t*(.024+i%7*.005))%5,v.z+.108*Math.cos(.37*t+i*1.43))
    }
    a.needsUpdate=true
  }
}
function vapor(parent,vents){
  const sheets=[]
  for(const v of vents) for(let i=0;i<7;i++){
    const mat=new T.SpriteMaterial({map:velvet,transparent:true,opacity:.1,color:0x9ca6ab,depthWrite:false})
    const puff=new T.Sprite(mat)
    parent.add(puff);sheets.push({puff,v,i})
  }
  return t=>{
    for(const {puff,v,i} of sheets){
      const f=(t*.27+i/7+v.x+5)%1
      const pressure=Math.sin(.64*t+v.x*2.6)*.5+.5
      const w=.2+f*.91
      puff.position.copy(v)
      puff.position.x+=Math.sin(3*f+i)*.36*f
      puff.position.z+=f*.51
      puff.position.y+=f*2.3
      puff.scale.set(w,w*1.47,1)
      puff.material.opacity=(1-f)**1.8*(.045+.113*pressure)
      puff.material.rotation=t*.19+i
    }
  }
}
export function cathedral(scene,nave) {
  scene.add(nave.root)
  scene.background=new T.Color(0x15181a)
  scene.fog=new T.Fog(0x21262a,6.5,22)
  scene.environmentIntensity=.22
  scene.add(new T.HemisphereLight(0xa2bcd4,0x513f32,.37))
  sun(scene,0xa7c4e2,1.41,-4,7,-2.5)
  const alert=point(scene,0xff2c09,7,0,2.84,-8.9,5)
  for(const s of [-1,1]){
    point(scene,0xff922f,13,s*2.42,2.03,-3.61,4.7)
    point(scene,0xff943d,9,s*3.28,2.11,.53,4.8)
  }
  const lamps=glow(nave.root,nave.lamps,0xffb25a,3.4,.83)
  const candles=glow(nave.root,nave.candles,0xffb354,1.05,.88)
  const reds=glow(nave.root,nave.alerts,0xff2807,2.45,.65)
  const steam=vapor(nave.root,nave.vents)
  const dust=particles(scene,430,8,10,-1.5)
  return t=>{
    const pulse=.5+.5*Math.sin(2.18*t)
    const flame=.84+.12*Math.cos(12.12*t)+.07*Math.sin(15.47*t)
    M.flame.emissiveIntensity=5*flame
    lamps.opacity=.72+flame*.11
    candles.opacity=flame
    reds.opacity=.38+.5*pulse
    alert.intensity=4+5*pulse
    nave.tick(t)
    steam(t);dust(t)
  }
}

// Soft focus for the distant ship, drawn at reduced resolution and cadence.
// No postprocessing passes touch the foreground miniature.
export function backdrop(renderer) {
  const target=new T.WebGLRenderTarget(256,144,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:true
  })
  const layer=new T.Scene()
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const shader=new T.ShaderMaterial({
    uniforms:{image:{value:target.texture},stepUV:{value:new T.Vector2()}},
    vertexShader:`varying vec2 vUV;
      void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D image;
      varying vec2 vUV; uniform vec2 stepUV;
      void main(){
        vec3 rgb=texture2D(image,vUV).rgb*2.0;
        for(int i=0;i<14;i++){
          float a=float(i)*2.399963;
          vec2 d=vec2(cos(a),sin(a))*sqrt(float(i)+1.)*stepUV;
          rgb+=texture2D(image,vUV+d).rgb;
        }
        gl_FragColor=vec4(rgb*.054,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthWrite:false,depthTest:false
  })
  mesh(layer,new T.PlaneGeometry(2,2),shader)
  let last=-10
  return {
    resize(w,h){
      target.setSize(Math.max(1,w>>1),Math.max(1,h>>1))
      shader.uniforms.stepUV.value.set(.0024*h/w,.0024)
      last=-10
    },
    draw(scene,camera,time,dirty){
      if(dirty||time-last>.085){
        last=time
        renderer.setRenderTarget(target)
        renderer.clear()
        renderer.render(scene,camera)
        renderer.setRenderTarget(null)
      }
      renderer.render(layer,cam)
      renderer.clearDepth()
    }
  }
}
