import * as T from '../vendor/three.module.min.js'
import { M, V, group, mesh, rod, tube, ball, rng } from './kit.js'
import { cut, forge, stud, chain, seal } from './armour.js'

export const mailSteel=M.steel.clone()
mailSteel.color.setHex(0x716f65)
mailSteel.roughness=.63
const ringMesh=new T.TorusGeometry(.013,.0031,4,8)
const {iron,steel,silver,brass,black,leather}=M
export const pewter=steel.clone()
pewter.color.setHex(0x88877e)
pewter.roughness=.6
export const ivory=steel.clone()
ivory.color.setHex(0xaca48c)
ivory.metalness=.48
ivory.roughness=.73
const soot=new T.MeshBasicMaterial({color:0x050403})
const tau=2*Math.PI
const signs=[-1,1]

// Rows of alternately inclined wire. One shared link geometry is instanced
// by batch() in each articulated assembly.
export function mail(p,y,r,d,rows,count,sweep=1.46,z=0){
  for(let j=0;j<rows;j++)for(let k=0;k<count;k++){
    const a=((k+.5*(j%2))/(count-1)-.5)*2*sweep
    const x=(r+j*.004)*Math.sin(a),t=z+(d+j*.004)*Math.cos(a)
    const link=mesh(p,ringMesh,mailSteel,x,y-j*.014-.008*Math.cos(a*2),t)
    link.rotation.set(.44*(j%2?1:-1),a,.21,'YXZ')
  }
}

// Each course is a sequence of hammered cross-sections. The relief and
// the rolled lip use the same contour as the steel beneath them.
export function course(p,mat,rows,warp=()=>0,n=32){
  const points=[],index=[]
  for(let k=0;k<rows.length;k++){
    const [y,w,d,offset=0,ridge=0]=rows[k]
    for(let j=0;j<n;j++){
      const a=tau*j/n, s=Math.sin(a),c=Math.cos(a)
      const swell=1+.005*Math.cos(a*7+17*y)+.004*Math.sin(a*12-4*y)
      const height=y+warp(a,k)
      points.push(s*w*swell,height,offset+d*c*swell+ridge*Math.max(0,c)**10)
      const u=k*n+j,v=k*n+(j+1)%n
      if(k)index.push(u-n,v-n,u,u,v-n,v)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return mesh(p,g,mat)
}
export function rivets(p,w,d,y,count=11,warp=()=>0,r=.009,z=0) {
  for(let i=0;i<count;i++){
    const a=(i/(count-1)-.5)*2.94
    const v=stud(p,w*Math.sin(a),y+warp(a),z+d*Math.cos(a),r,i%3?brass:pewter)
    v.rotation.y=a
  }
}
// Beaten strap work along a raised central ridge. The two sides catch
// independent highlights, tapering into the breast or lames at each end.
export function flute(p,m,sections){
  const pos=[],ix=[]
  for(const [x,y,z,w,h=0] of sections){
    const i=pos.length/3
    pos.push(x-w,y,z,x,y,z+h,x+w,y,z)
    if(i)ix.push(i-3,i-2,i,i-2,i+1,i,i-2,i-1,i+1,i-1,i+2,i+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(ix)
  const faceted=geo.toNonIndexed()
  faceted.computeVertexNormals()
  mesh(p,faceted,m)
}

// A one-piece riveted bevor pierced before bending, with open breathing
// holes. The black eyes are an actual gap between the mask and the brow.
export function greatHelm(body){
  const h=group(body,0,2.651,.059)
  h.name='The Votive Helm'
  h.userData.dynamic=true
  forge(h,iron,[[-.173,.102,.104,-.027],[-.143,.136,.126,-.027],[-.038,.146,.138,-.031],[.098,.147,.143,-.024],[.129,.126,.116,-.019]],.81)
  forge(h,plateFinish(),[[.02,.16,.181,-.018,.019],[.039,.164,.18,-.018,.022],[.128,.143,.156,-.019,.014],
    [.155,.13,.137,-.02,.013],[.17,.114,.122,-.022],[.18,.083,.093,-.021],[.187,.012,.016,-.024]],.9,24)
  // Crown band, overlapping skull plates and a low central comb.
  course(h,brass,[[.136,.143,.157,-.019,.014],[.14,.144,.158,-.019,.014],[.15,.139,.15,-.019,.013],[.153,.134,.146,-.019,.013]])
  course(h,pewter,[[.018,.164,.189,-.017,.024],[.022,.169,.19,-.017,.027],[.032,.165,.186,-.017,.026]])
  tube(h,steel,[[0,.043,.188],[0,.135,.153],[0,.176,.091],[0,.193,-.02],[0,.17,-.142],[0,.069,-.183]],.011,18,6)
  for(const s of signs){
    for(let j=1;j<=5;j++){
      const a=s*j*.25
      stud(h,.145*Math.sin(a),.143,.158*Math.cos(a)-.017+.012*Math.max(0,Math.cos(a))**9,.0074,steel)
    }
    tube(h,brass,[[.12*s,-.135,-.087],[s*.153,-.009,-.024],[s*.158,.037,-.017],[s*.135,.146,-.016]],.005,10,5)
    tube(h,pewter,[[.136*s,.038,.091],[.124*s,.069,.08],[.116*s,.127,.062]],.0045,8,5)
    for(let j=0;j<4;j++)stud(h,.15*s,-.093+.048*j,-.014,.009,brass)
  }
  const shade=group(h,0,.008,0)
  forge(shade,soot,[[-.084,.142,.154,.003,.02],[.045,.154,.169,.003,.02]],.88,26)
  const shield=new T.Shape()
  shield.moveTo(-.15,.002)
  shield.lineTo(-.144,-.103)
  shield.lineTo(-.109,-.14)
  shield.lineTo(0,-.18)
  shield.lineTo(.109,-.14)
  shield.lineTo(.144,-.103)
  shield.lineTo(.15,.002)
  shield.lineTo(.093,.002)
  shield.lineTo(0,-.004)
  shield.lineTo(-.093,.002)
  shield.closePath()
  for(const s of signs){
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      if(i+j>7 || (j===0 && i<2) || (j===5 && i>1) || (i>3&&j<2))continue
      const hole=new T.Path()
      const x=s*(.034+.016*i+.007*(j%2)),y=-.048-j*.016
      hole.absarc(x,y,.0052,0,tau,true)
      shield.holes.push(hole)
    }
    // Raised seam surrounding the pierced field.
    const slit=new T.Path()
    const c=.112*s
    slit.moveTo(c,-.042);slit.lineTo(c+.01,-.051);slit.lineTo(c,-.06);slit.lineTo(c-.01,-.051)
    slit.closePath()
    shield.holes.push(slit)
  }
  const face=new T.ExtrudeGeometry(shield,{depth:.009,bevelSegments:1,curveSegments:3,bevelSize:.00085,bevelThickness:.001})
  const depth=(x,y)=>.211-Math.abs(x)*.401-.048*(x/.15)**4+y*.21
  const pos=face.attributes.position
  for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+depth(pos.getX(i),pos.getY(i)))
  face.computeVertexNormals()
  mesh(h,face,pewter)
  for(const s of signs){
    const rail=(x,y,z=.011)=>new V(s*x,y,depth(x,y)+z)
    tube(h,brass,[rail(.008,-.015),rail(.078,-.01),rail(.126,-.008),rail(.148,-.005)],.008,10,6)
    tube(h,steel,[rail(0,-.176),rail(.081,-.146),rail(.116,-.129),rail(.143,-.103),rail(.148,-.006)],.006,13,5)
    for(let j=0;j<4;j++){
      const v=rail(.036+j*.028,-.013,.017)
      stud(h,v.x,v.y,v.z,.006,steel)
    }
    const temple=group(h,.149*s,-.045,.021)
    temple.rotation.y=s*1.48
    const flange=cut(temple,steel,[[-.074,.076],[.084,.071],[.088,-.051],[.023,-.099],[-.065,-.076]],.009,.002)
    flange.position.z=-.009
    for(let i=-1;i<=1;i++)stud(temple,.044*i,.043,.006,.009,brass)
    stud(temple,0,-.021,.004,.017,iron)
    stud(temple,0,-.021,.011,.011,brass)
  }
  flute(h,brass,[[0,-.184,.178,.005,.003],[0,-.154,.19,.019,.006],[0,-.138,.193,.013,.007],
    [0,-.026,.217,.014,.009],[0,-.009,.224,.025,.008],[0,.019,.206,.017,.006],
    [0,.03,.203,.027,.007],[0,.044,.191,.015,.006],[0,.091,.178,.012,.004],[0,.12,.168,.021,.005],[0,.157,.146,.002,.002]])
  for(const [y,z] of [[-.14,.202],[-.056,.22],[.003,.222],[.091,.181]])stud(h,0,y,z,.0065,iron)
  return h
}
function plateFinish(){
  const cast=steel.clone()
  cast.color.setHex(0x6c6c64)
  cast.roughness=.64
  return cast
}

// A bent shoulder defence and three sliding lames. Each station runs
// from the breast fastening across the front to the outer elbow line.
// The rear leaf extends farther over the scapula. Positions are in body
// space so the two sets of lames can follow the different arm inclinations.
export function pauldron(body,s) {
  const lead=s<0
  const mount=group(body)
  mount.name=lead?'Pauldron / stock side':'Pauldron / forward arm'
  mount.scale.x=s
  const leaf=lead?ivory:steel
  const rise=lead?.021:0
  const reach=lead?0:.035
  const row=(points,offset=0)=>points.map(([x,y,z])=>new V(x,y+rise,z+offset))
  const fold=[
    row([[.217,2.404,.073],[.283,2.474,.059],[.344,2.506,.044],[.471,2.478,.033],
      [.584,2.442,.028],[.651,2.413,.012],[.69,2.396,0]]),
    row([[.241,2.4,.132],[.304,2.453,.159],[.358,2.469,.177],[.482,2.439,.206],
      [.6,2.401,.172],[.667,2.383,.102],[.704,2.369,0]]),
    row([[.264,2.37,.173],[.32,2.404,.212],[.38,2.416,.235],[.487,2.39,.264],
      [.619,2.356,.218],[.7,2.329,.117],[.726,2.308,0]],reach*.21),
    row([[.287,2.288,.19],[.345,2.278,.226],[.389,2.259,.25],[.49,2.216,.283],
      [.642,2.232,.222],[.714,2.224,.135],[.754,2.179,0]],reach*.4)
  ]
  // The two hinges stop short of the armpit. The forward sleeve rotates
  // out over the supporting arm, while the stock side stays swept back.
  const lames=[
    row([[.329,2.228,.174],[.37,2.206,.202],[.414,2.178,.228],[.493,2.139,.246],
      [.633,2.155,.204],[.708,2.13,.123],[.747,2.088,0]],reach*1.21),
    row([[.35,2.178,.149],[.391,2.14,.177],[.432,2.108,.2],[.51,2.059,.219],
      [.632,2.076,.186],[.701,2.047,.106],[.736,2.003,0]],reach*2.13),
    row([[.38,2.126,.124],[.411,2.092,.157],[.447,2.051,.181],[.521,1.993,.196],
      [.629,2.006,.169],[.692,1.972,.099],[.725,1.934,0]],reach*2.86)
  ]
  const reverse=(line,i)=>line.map((p,j)=>{
    if(j===6)return p.clone()
    const z0=i<0?0:reach*(i+1)
    return new V(p.x-(j<3?.025:0),p.y-.013*(6-j)/6,2*z0-p.z-.012)
  })
  // Rolled hems, shadowed returns and grooves are made of the same
  // continuous strip as the bent plate. All have real thickness in profile.
  function strip(parent,mat,a,b,back=false) {
    const pos=[]
    for(let i=1;i<a.length;i++){
      const quad=[a[i-1],b[i-1],a[i],a[i],b[i-1],b[i]]
      if(back)quad.reverse()
      for(const v of quad)pos.push(v.x,v.y,v.z)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.computeVertexNormals()
    return mesh(parent,geo,mat)
  }
  const between=(a,b,t)=>a.map((p,j)=>p.clone().lerp(b[j],t))
  function press(line,amount,back=false){
    return line.map((p,j)=>{
      const v=line[Math.min(j+1,6)].clone().sub(line[Math.max(0,j-1)])
      const n=new V(-v.z,0,v.x).normalize()
      if(back)n.negate()
      if(j===6)n.set(1,0,0)
      return p.clone().addScaledVector(n,amount)
    })
  }
  function bind(p,a,b,back,mat,width,principal=false) {
    const line=between(a,b,1-width)
    const bevel=press(between(line,b,.27),.005,back)
    const edge=press(between(line,b,.83),.006,back)
    const lip=press(b,-.002,back)
    const inside=press(b,principal?-.027:-.019,back)
    const lining=press(a,principal?-.027:-.019,back)
    strip(p,iron,between(a,b,1-width*1.31),line,back)
    strip(p,mat,line,bevel,back)
    strip(p,mat,bevel,edge,back)
    strip(p,pewter,edge,lip,back)
    strip(p,iron,lip,inside,back)
    strip(p,iron,inside,lining,back)
    strip(p,iron,lining,a,back)
    strip(p,iron,[a[0],lining[0]],[lip[0],inside[0]],!back)
  }
  function at(line,t){
    const i=Math.min(5,Math.floor(t))
    return line[i].clone().lerp(line[i+1],t-i)
  }
  function point(a,b,u,v) {
    const i=Math.min(5,Math.floor(u)),du=u-i
    // Use the exact two planes of each folded quad so the metal chase
    // follows the surface across its diagonal as well as at the creases.
    if(du+v<=1)return a[i].clone().multiplyScalar(1-du-v)
      .addScaledVector(b[i],v).addScaledVector(a[i+1],du)
    return b[i+1].clone().multiplyScalar(du+v-1)
      .addScaledVector(b[i],1-du).addScaledVector(a[i+1],1-v)
  }
  function pin(p,pos,r,metal){
    const rivet=stud(p,pos.x,pos.y,pos.z,r,metal)
    rivet.scale.z=r*.96
  }
  // Chased lancet and split lance. Both edges of the relief are sampled
  // on the actual fold rather than a flat sign attached to the shoulder.
  function relief(p,top,bottom) {
    const centre=3.46
    const high=lead?steel:brass
    function mark(u,v,lift){
      const pt=point(top,bottom,centre+u,v)
      pt.x+=lift*.34
      pt.z+=lift
      return pt
    }
    for(const side of signs){
      const arch=[[.002,.022],[.135,.096],[.207,.166],[.242,.252],
        [.218,.403],[.146,.498],[.035,.608]]
      const pts=arch.map(([x,y])=>mark(side*x,y,.001))
      tube(p,iron,pts,.0054,17,5)
      tube(p,high,arch.map(([x,y])=>mark(side*x,y,.004)),.0034,17,5)
      for(const v of [.222,.284]){
        const arm=[mark(.027*side,v,.004),mark(.118*side,v-.008,.004),mark(.298*side,v-.061,.004)]
        tube(p,high,arm,.0041,6,5)
      }
    }
    const relief=[[.103,.004],[.173,.057],[.208,.033],[.379,.031],[.573,.002]]
    const left=relief.map(([v,w])=>mark(-w,v,.001))
    const mid=relief.map(([v])=>mark(0,v,.008))
    const right=relief.map(([v,w])=>mark(w,v,.001))
    strip(p,high,left,mid,true)
    strip(p,lead?iron:pewter,mid,right,true)
  }
  function slider(p,upper,hem,t,back){
    const normal=new V(t>4?.79:-.35,.14,back?-.92:.92).normalize()
    const face=point(upper,hem,t,.643)
    const foot=point(upper,hem,t,.434)
    rod(p,black,foot,face,.008,7)
    rod(p,iron,face.clone().addScaledVector(normal,-.013),face.clone().addScaledVector(normal,.008),.016,10)
    rod(p,pewter,face.clone().addScaledVector(normal,.008),face.clone().addScaledVector(normal,.01),.014,10)
    pin(p,face.clone().addScaledVector(normal,.011),.0094,brass)
  }
  function gothicRib(p,sections,u0,u1,back) {
    const ridge=[],left=[],right=[]
    for(let j=0;j<sections.length;j++){
      const f=j/(sections.length-1),u=u0+(u1-u0)*f
      const w=.012+.083*Math.sin(Math.PI*f)
      const row=sections[j]
      left.push(at(row,u-w))
      right.push(at(row,u+w))
      const d=at(row,u)
      d.y+=.003+Math.sin(Math.PI*f)*.003
      d.z+=(back?-1:1)*(.002+.008*f)
      ridge.push(d)
    }
    strip(p,lead?pewter:steel,left,ridge,!back)
    strip(p,lead?steel:iron,ridge,right,!back)
  }
  const main=group(mount)
  main.name='Crested shoulder defence'
  for(const back of [false,true]) {
    const [a,b,c,d]=back?fold.map((r,i)=>i===0?r:reverse(r,-1)):fold
    strip(main,leaf,a,b,back)
    strip(main,leaf,b,c,back)
    const lip=between(c,d,.785)
    strip(main,leaf,c,lip,back)
    bind(main,c,d,back,brass,.166,true)
    // Raised flutes run all the way across the shoulder crease.
    for(const [u,v] of [[1.72,1.21],[2.21,2.04],[2.94,3],[3.63,4.02],[4.09,4.82]]){
      gothicRib(main,[a,b,c,lip],u,v,back)
    }
    if(!back)relief(main,c,lip)
    for(const t of [.68,1.49,2.46,3.47,4.49,5.42])
      pin(main,point(c,d,t,.707),.0095,lead?iron:brass)
    let parentEdge=d
    for(let k=0;k<3;k++){
      const lame=group(mount)
      lame.name=(back?'Rear':'Front')+' sliding lame '+(k+1)
      const hem=back?reverse(lames[k],k):lames[k]
      const upper=press(parentEdge,-.035,back)
      for(const v of upper)v.y+=.045
      const breakLine=between(upper,hem,.508)
      strip(lame,k===1?iron:steel,upper,breakLine,back)
      strip(lame,k===1?iron:steel,breakLine,between(upper,hem,.819),back)
      bind(lame,upper,hem,back,k===2?brass:pewter,.144)
      slider(lame,upper,hem,1.6,back)
      slider(lame,upper,hem,4.65,back)
      pin(lame,point(upper,hem,3.08,.66),.0095,brass)
      parentEdge=hem
    }
  }
  // Folded sword breaker in the inner margin of the shoulder defence.
  const guard=group(main,.289,2.398+rise,0)
  guard.rotation.set(-.113,-1.24,.06,'YXZ')
  const h=lead?.176:.119
  const blade=[[-.184,-.051],[-.163,.053],[-.061,h*.82],[.024,h],[.086,h*.66],[.186,-.022],[.117,-.055],[-.066,-.036]]
  cut(guard,steel,blade,.018,.004)
  tube(guard,brass,blade.slice(0,6).map(([x,y])=>[x,y,.017]),.006,14,5)
  for(const x of [-.097,-.018,.068])stud(guard,x,.049,.021,.008,brass)
  if(lead)seal(main,.606,2.245+rise,.241,.179,.275)
}

export function cuirass(p) {
  forge(p,black,[[1.5,.272,.194],[1.758,.26,.194],[2.061,.325,.209],[2.265,.384,.218],[2.34,.261,.172]],.88,22)
  const edge=a=>-.084*Math.max(0,Math.cos(a))**8
  // Three fauld lames below a wasp waist. Small overlapping curves shield
  // the articulation beneath the projecting breastplate.
  for(let j=0;j<4;j++){
    const w=.279+.014*j,d=.22+.012*j,y=1.596+.095*j
    course(p,j%2===0?steel:iron,[[y,w+.006,d,0,.023],[y+.017,w+.009,d+.007,0,.028],[y+.112,w+.016,d+.013,0,.03]],edge)
    course(p,pewter,[[y,w+.01,d+.002,0,.026],[y+.01,w+.01,d+.008,0,.029]],edge)
    rivets(p,w+.01,d+.009,y+.037,9,edge,.009)
  }
  const cavity=[[1.869,.307,.244,0,.057],[1.955,.337,.26,0,.066],[2.098,.382,.282,0,.073],
    [2.175,.386,.287,0,.059],[2.266,.357,.252,0,.044],[2.351,.294,.198,0,.03],[2.395,.185,.16]]
  course(p,steel,cavity,(a,j)=>edge(a)*Math.max(0,1-j/2),44)
  const plackart=(a,j)=>edge(a)*(1-j*.78)
  course(p,iron,[[1.889,.329,.261,0,.058],[1.949,.35,.272,0,.065],[2.013,.366,.282,0,.066]],plackart)
  course(p,brass,[[2.005,.368,.285,0,.067],[2.016,.369,.285,0,.066]],a=>-.59*edge(a))
  // A lance running from the collar to the plackart joins two halves of
  // the divided aureole. No flat insignia plane or electronics.
  flute(p,brass,[[0,1.863,.326,.002,.002],[0,1.96,.344,.014,.009],[0,2.054,.358,.019,.018],
    [0,2.157,.352,.016,.017],[0,2.224,.332,.022,.015],[0,2.259,.312,.039,.014],[0,2.283,.287,.023,.01],[0,2.368,.225,.002,.003]])
  for(const s of signs){
    for(let j=0;j<3;j++){
      const u=j*.023
      const rib=[[s*(.016+u),1.847+.05*j,.312-.005*j],[s*(.109+u),1.943+.05*j,.276+.006*j],
        [s*(.227+u),2.027+.048*j,.231-.015*j],[s*(.315+u*.43),2.143+.035*j,.164-.018*j],
        [s*(.341-u),2.245,.084+.039*j]]
      tube(p,j===0?pewter:iron,rib,.011-j*.0016,17,6)
    }
    const circle=[]
    for(let j=0;j<20;j++){
      const a=.287+j*.135
      const x=.111*Math.sin(a),y=2.163+.12*Math.cos(a)
      const z=.355-.048*(x/.111)**2-.061*Math.max(0,Math.cos(a))**1.55
      circle.push(new V(s*x,y,z))
    }
    tube(p,brass,circle,.009,20,6)
    for(const j of [0,1]){
      const y=2.176+.037*j
      const line=[[s*.029,y,.35-.011*j],[s*.095,y,.318-.015*j],
        [s*.169,y+.008,.278-.018*j],[s*(.258-j*.038),y+.046,.203+.003*j]]
      tube(p,pewter,line,.009,13,5)
      tube(p,brass,line.map(([x,y,z])=>[x,y+.011,z]),.004,12,4)
    }
    const strap=group(p,.243*s,2.296,.185)
    strap.rotation.set(-.455,.567*s,.093*s)
    boxStrap(strap)
    stud(strap,0,-.079,.028,.015,brass)
    chain(p,[new V(.241*s,2.232,.248),new V(.211*s,2.114,.294),new V(.128*s,2.046,.323),new V(.012*s,2.017,.371)],14,.014)
  }
  seal(p,.257,2.258,.265,.167,.265)
  // Coif, aventail and raised gorget.
  forge(p,iron,[[2.322,.25,.204,.029],[2.421,.194,.162,.042],[2.508,.14,.127,.048]],.88,20)
  mail(p,2.493,.153,.141,8,23,1.63,.052)
  const brim=a=>-.037*Math.cos(a)**3
  course(p,steel,[[2.313,.274,.198,.016,.048],[2.349,.287,.208,.017,.051],[2.399,.256,.195,.023,.037],[2.421,.235,.182,.023,.031]],brim)
  course(p,brass,[[2.393,.265,.202,.024,.037],[2.401,.262,.201,.023,.037],[2.41,.251,.194,.024,.033]],brim)
  rivets(p,.28,.212,2.374,11,brim,.009,.024)
}
function boxStrap(p){
  const strap=cut(p,leather,[[-.047,.164],[.047,.164],[.049,-.09],[0,-.148],[-.047,-.096]],.025,.004)
  strap.position.z=-.008
  tube(p,brass,[[-.043,.015,.025],[-.047,.046,.025],[0,.049,.025],[.047,.046,.025],[.043,-.018,.025],[0,-.023,.025],[-.045,-.017,.025],[-.043,.015,.025]],.007,16,5)
  rod(p,steel,[0,-.014,.027],[0,.035,.031],.005,5)
  for(const s of signs)for(let j=0;j<9;j++)stud(p,s*.037,-.097+j*.023,.018,.0024,pewter)
}

