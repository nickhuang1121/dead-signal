import * as T from '../vendor/three.module.min.js'
import { M, V, group, mesh, box, cyl, ring, rod, tube, ball } from './kit.js'
import { cut, crest, forge, stud } from './armour.js'
import { cuirass, pauldron, greatHelm, ivory, pewter, course } from './plate.js'
import { leg, harness, cop, gauntlet } from './soldier.js'
import { drape } from './vestments.js'
import { reliquary } from './furnace.js'
import { buildWeapon } from './weapon.js'
import { loft, barb, gait, cavity, remnant, claws, splitSkull } from './penitent.js'

const { steel, iron, brass, silver, leather, black, red, bone, rust } = M
const signs = [-1, 1]
const up = new V(0,1,0)
const tau = 2*Math.PI
const ochre = brass.clone()
ochre.color.setHex(0xbf8036)
const enamel = red.clone()
enamel.color.setHex(0x9d3528)
const acid = M.flesh.clone()
acid.color.setHex(0x88933a)
const scute = M.bone.clone()
scute.color.setHex(0x766950)
const marrowShell = M.bone.clone()
marrowShell.color.setHex(0x95866e)

// Tactical figures use the gallery castings. Bake once per joint, retaining
// the indices and using one colour attribute in place of many material draws.
// At board scale individual links, metal shavings and pinheads are subpixel.
function bake(source) {
  source.updateMatrixWorld(true)
  const parts=[],details=[]
  source.traverse(o=>{
    if (!o.isMesh) return
    const g=o.geometry, r=g.parameters?.radius
    if (o.material.map?.isCanvasTexture) {
      // The separate subpixel inscription on the gallery gun isn't uploaded.
      o.material.map.dispose()
      o.material.dispose()
      return
    }
    const fine=(g.type==='TorusGeometry' && r<.017) ||
      (g.type==='SphereGeometry' && o.matrixWorld.getMaxScaleOnAxis()*r<.011) ||
      (g.type==='TubeGeometry' && r<.0065)
    if (fine) details.push(o)
    else parts.push(o)
  })
  return {shell:pack(parts),detail:details.length?pack(details):null}
}

function pack(parts) {
  let count=0, indices=0
  for (const {geometry:g} of parts) {
    count+=g.attributes.position.count
    indices+=g.index?.count ?? g.attributes.position.count
  }
  const geometry=new T.BufferGeometry()
  const positions=new Float32Array(count*3), normals=new Int16Array(count*3)
  const uv=new Float32Array(count*2), colours=new Uint8ClampedArray(count*3)
  const finish=new Uint8Array(count*2)
  const triangles=count<65536?new Uint16Array(indices):new Uint32Array(indices)
  const p=new V(), n=new V(), m=new T.Matrix3()
  let offset=0,k=0
  for(const o of parts) {
    const g=o.geometry, matrix=o.matrixWorld
    const {position,normal}=g.attributes, c=o.material.color
    const metal=Math.round((o.material.metalness??0)*255)
    const rough=Math.round((o.material.roughness??1)*255)
    m.getNormalMatrix(matrix)
    for(let j=0;j<position.count;j++) {
      const i=offset+j
      p.fromBufferAttribute(position,j).applyMatrix4(matrix)
      n.fromBufferAttribute(normal,j).applyNormalMatrix(m)
      p.toArray(positions,3*i)
      const x=Math.abs(n.x), y=Math.abs(n.y), z=Math.abs(n.z)
      uv[2*i]=(x>z && x>y?p.z:p.x)*1.46
      uv[2*i+1]=(y>x && y>z?p.z:p.y)*1.46
      const light=255*(1.11+.23*n.y)
      colours[3*i]=c.r*light
      colours[3*i+1]=c.g*light
      colours[3*i+2]=c.b*light
      finish[2*i]=metal
      finish[2*i+1]=rough
      n.multiplyScalar(32767).toArray(normals,3*i)
    }
    const mirror=matrix.determinant()<0
    const size=g.index?.count ?? position.count
    const at=i=>offset+(g.index?g.index.getX(i):i)
    for(let i=0;i<size;i+=3) {
      triangles[k++]=at(i)
      triangles[k++]=at(i+(mirror?2:1))
      triangles[k++]=at(i+(mirror?1:2))
    }
    offset+=position.count
  }
  geometry.setIndex(new T.BufferAttribute(triangles,1))
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(colours.buffer),3,true))
  geometry.setAttribute('finish',new T.BufferAttribute(finish,2,true))
  return geometry
}

// Retain the originating leather, brass, enamel and bone coefficients.
// Their two normalized bytes modulate the same wear maps as in the gallery.
function painted(source) {
  const m=source.clone()
  m.color.setHex(0xffffff)
  m.metalness=m.roughness=1
  m.vertexColors=true
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vFinish=finish;')
    shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=vFinish.x;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor*=vFinish.y;')
  }
  return m
}

function stock() {
  const pieces=new Map()
  const armour=painted(steel), organic=painted(bone)
  const fabric=new Map()
  function cast(parent,id,builder,material=armour) {
    if (!pieces.has(id)) {
      const blank=group(null)
      builder(blank)
      pieces.set(id,bake(blank))
    }
    const {shell,detail}=pieces.get(id)
    const part=mesh(parent,shell,material)
    part.name=id
    part.castShadow=part.receiveShadow=true
    if(detail) {
      // Only the fine layer switches. The base, contact arcs and their
      // shadows stay continuous as the camera crosses the inspection range.
      const lod=new T.LOD()
      const detailMesh=new T.Mesh(detail,material)
      detailMesh.receiveShadow=true
      lod.addLevel(detailMesh,0)
      lod.addLevel(new T.Group(),11.5,.09)
      part.add(lod)
    }
    return part
  }
  function cloth(parent,cloak,alb=false) {
    const key=alb?'alb':cloak?'cape':'tabard'
    if (!fabric.has(key)) {
      const source=drape(group(null),cloak,alb)
      if (cloak&&!alb)source.children.find(o=>o.userData.keep).material.color.setRGB(1.51,1.18,1.09)
      fabric.set(key,source)
    }
    const cloth=fabric.get(key).clone()
    // The hem is embroidered in the fabric map. Omit the two separate
    // edge cords and retain the indexed sewn cloth as a single draw.
    for (const c of [...cloth.children]) if(!c.userData.keep) c.removeFromParent()
    parent.add(cloth)
    return cloth
  }
  function dispose() {
    for(const {shell,detail} of pieces.values()) {
      shell.dispose()
      detail?.dispose()
    }
    pieces.clear()
    armour.dispose()
    organic.dispose()
    for(const garment of fabric.values()) {
      garment.traverse(o=>{
        if(!o.isMesh) return
        o.geometry.dispose()
        if(o.userData.keep) {
          o.material.map.dispose()
          o.material.dispose()
        }
      })
    }
    fabric.clear()
  }
  return {cast,cloth,organic,dispose}
}

// A pivot and its inverse let the sculpt stay in the original model space.
function hinge(parent,x,y,z) {
  const pivot=group(parent,x,y,z)
  const content=group(pivot,-x,-y,-z)
  return {pivot,content}
}

// A few extremal vertices describe the contact arc of a sole or claw. Find
// those once, then project only the arc as the boot rolls through a stride.
const contacts=new WeakMap()
function support(geometry) {
  if(contacts.has(geometry))return contacts.get(geometry)
  const pos=geometry.attributes.position
  const indices=new Set()
  for(let j=-3;j<=13;j++) {
    const c=Math.cos(j*.16),s=Math.sin(j*.16)
    let index=0,lowest=Infinity
    for(let i=0;i<pos.count;i++) {
      const height=pos.getY(i)*c+pos.getZ(i)*s
      if(height<lowest){lowest=height;index=i}
    }
    indices.add(index)
  }
  const points=Array.from(indices,i=>new V().fromBufferAttribute(pos,i))
  contacts.set(geometry,points)
  return points
}
const relative=new T.Matrix4()
function clearance(root,foot) {
  relative.identity()
  for(let o=foot;o!==root;o=o.parent) {
    o.updateMatrix()
    relative.premultiply(o.matrix)
  }
  const m=relative.elements
  let y=Infinity
  for(const v of support(foot.geometry))y=Math.min(y,m[1]*v.x+m[5]*v.y+m[9]*v.z)
  return y+m[13]
}

function socket(parent,x,y,z) {
  const anchor=group(parent,x,y,z)
  anchor.name='Muzzle'
  return anchor
}

function span(parent,a,b) {
  const g=group(parent,...a.toArray())
  const d=b.clone().sub(a)
  g.scale.y=d.length()
  g.quaternion.setFromUnitVectors(up,d.normalize())
  return g
}

function sleeve(p,s,elbow,grip) {
  const e=new V(...elbow)
  const upper=span(p,e,new V(.45*s,2.278,.034))
  cyl(upper,iron,.141,.098,1,0,.5,0,12)
  for(const y of [.23,.35,.47]) {
    cyl(upper,steel,.147,.159,.136,0,y,0,12)
    cyl(upper,brass,.16,.16,.018,0,y-.051,0,12)
  }
  const guard=group(p,...elbow)
  guard.rotation.y=s*1.21
  guard.scale.setScalar(.93)
  cop(guard,s)
  const lower=span(p,e,grip)
  cyl(lower,leather,.086,.121,.98,0,.49,0,12)
  course(lower,steel,[[.102,.132,.13],[.168,.145,.158],[.262,.141,.139],
    [.563,.118,.115],[.71,.099,.108]],undefined,16)
  for(let i=0;i<8;i++){
    const seam=group(lower)
    seam.rotation.y=i*tau/8
    rod(seam,pewter,[0,.159,.149],[0,.672,.106],.01,5)
    stud(seam,0,.208,.151,.013)
  }
  for(let j=0;j<3;j++){
    const y=.672+j*.095,r=.122-.007*j
    cyl(lower,iron,r-.011,r,.122,0,y,0,12)
    cyl(lower,brass,r,r,.022,0,y-.055,0,12)
  }
}

// The barrel axis is +X in the sculpted gallery gun. All field weapons
// retain that datum so recoil and the projectile origin agree.
function cannon(p) {
  const breech=[[-.69,.077],[-.57,.146],[-.24,.146],[-.194,.21],[.172,.21],
    [.307,.143],[.307,-.104],[.191,-.181],[-.16,-.181],[-.258,-.118],[-.69,-.118]]
  cut(p,iron,breech,.331,.014).position.z=-.166
  for(const s of signs){
    const face=group(p)
    face.scale.z=s
    cut(face,steel,breech.map(([x,y])=>[x*.93,y*.81]),.022,.007).position.z=.175
    for(let i=-2;i<=2;i++)box(face,black,.031,.095,.019,-.355+i*.054,.036,.203)
    crest(face,.069,.024,.207,.092)
    for(const x of [-.39,.35])box(face,leather,.083,.265,.07,x,-.185,.016,.009)
  }
  const drum=group(p,-.05,-.233,.069)
  for(const [r,z,d,m] of [[.22,0,.494,iron],[.236,.193,.034,steel],[.202,.244,.041,steel],
    [.137,.263,.031,black],[.062,.283,.021,brass]]) {
    cyl(drum,m,r,r,d,0,0,z,16).rotation.x=Math.PI/2
  }
  for(let i=0;i<13;i++) {
    const a=i*tau/13
    box(drum,brass,.026,.062,.022,.165*Math.sin(a),.165*Math.cos(a),.272).rotation.z=-a
  }
  for(let j=0;j<5;j++) {
    const a=j*tau/5, y=.135*Math.cos(a),z=.135*Math.sin(a)
    rod(p,steel,[.28,y,z],[1.26,y,z],.064,10)
    rod(p,iron,[1.156,y,z],[1.293,y,z],.071,10)
    rod(p,black,[1.295,y,z],[1.299,y,z],.049,10)
  }
  for(const x of [.337,.458,.854,1.124]) {
    rod(p,iron,[x-.061,0,0],[x+.042,0,0],.211,14)
    rod(p,x===.854?brass:steel,[x+.013,0,0],[x+.034,0,0],.219,14)
  }
  for(let i=0;i<7;i++) {
    rod(p,brass,[-.568+i*.082,.211,.016],[-.568+i*.082,.196,.251],.032,8)
    rod(p,steel,[-.568+i*.082,.211,.016],[-.568+i*.082,.211,-.086],.031,8,.003)
  }
}

function sidearm(p,tools) {
  const profile=[[-.269,-.076],[-.279,.083],[-.207,.137],[.21,.137],
    [.296,.091],[.296,-.063],[.196,-.129],[-.113,-.129]]
  cut(p,iron,profile,.214,.013).position.z=-.107
  for(const s of signs) {
    const f=group(p)
    f.scale.z=s
    cut(f,tools?ochre:ivory,profile.map(([x,y])=>[x*.91,y*.76]),.012,.007).position.z=.117
    crest(f,-.049,.012,.137,.077,iron)
    for(let i=0;i<3;i++)box(f,black,.021,.107,.014,.088+i*.044,.003,.139)
  }
  rod(p,steel,[.196,0,0],[.601,0,0],.084,12)
  for(const x of [.304,.453,.529]) rod(p,tools?ochre:brass,[x,0,0],[x+.035,0,0],.113,10)
  rod(p,black,[.6,0,0],[.61,0,0],.059,12)
  rod(p,leather,[-.095,.012,0],[-.174,-.319,0],.057)
  if(tools) {
    tube(p,iron,[[-.197,.056,.097],[-.057,.204,.161],[.328,.151,.075],[.496,.079,.008]],.033,10,7)
    for(const x of [-.177,-.102,-.027,.048,.123]) cyl(p,brass,.024,.029,.223,x,.154,.023,8)
  }
}

function longGun(p,heavy) {
  const gun=group(p,-.345,heavy?1.845:1.992,.528)
  gun.rotation.y=heavy?-1.287:-1.223
  gun.scale.setScalar(.862)
  if(heavy) cannon(gun)
  else buildWeapon(gun)
  for(const s of signs) {
    const grip=new V(s<0?-.39:.35,-.177,0)
    gauntlet(gun,s,grip)
    gun.updateMatrix()
    sleeve(p,s,s<0?[-.581,1.776,-.055]:[.353,1.726,.459],grip.applyMatrix4(gun.matrix))
  }
}

function tower(p) {
  const shield=group(p,.394,1.422,.756)
  shield.rotation.y=.273
  const outline=[[-.517,.756],[-.288,.819],[0,.965],[.291,.82],[.517,.756],
    [.521,-.472],[.436,-.687],[0,-.987],[-.443,-.684],[-.523,-.473]]
  function lamina(mat,width,height,z,d) {
    const piece=cut(shield,mat,outline.map(([x,y])=>[x*width,y*height]),d,.009)
    const pos=piece.geometry.attributes.position
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i)
      pos.setZ(i,pos.getZ(i)+z-.41*x*x)
    }
    piece.geometry.computeVertexNormals()
  }
  lamina(iron,1,1,0,.079)
  lamina(brass,.959,.977,.084,.016)
  lamina(steel,.903,.946,.105,.022)
  lamina(iron,.853,.919,.131,.014)
  lamina(brass,.941,.966,-.017,.009)
  lamina(leather,.887,.933,-.036,.012)
  for(const s of signs) {
    rod(shield,steel,[s*.133,.064,-.13],[s*.133,.064,.035],.035)
    rod(shield,steel,[s*.297,-.574,-.091],[s*.297,.667,-.091],.027,6)
    rod(shield,brass,[s*.297,.661,-.091],[0,.786,-.041],.019,6)
    const leaf=group(shield)
    leaf.scale.x=s
    cut(leaf,ivory,[[.031,.719],[.338,.589],[.338,-.471],[.199,-.596],[.092,-.663],
      [.058,-.383],[.227,-.27],[.207,.24],[.027,.321]],.014,.003).position.z=.125
    for(let i=0;i<8;i++)stud(leaf,.476,.648-i*.171,.014,.021,brass)
    for(let j=0;j<3;j++) {
      const y=.547-.077*j
      rod(leaf,brass,[.037,y,.163],[.307,y-.101,.139],.011,6)
    }
    rod(leaf,steel,[.052,-.818,.161],[.402,-.586,.09],.019,6)
  }
  box(shield,leather,.293,.069,.061,0,.064,-.117,.012)
  ring(shield,steel,.274,.019,0,.013,.167,18)
  crest(shield,0,.038,.18,.246)
  rod(shield,brass,[0,-.229,.19],[0,-.853,.164],.039,5,.004)
  rod(shield,brass,[0,.239,.19],[0,.844,.162],.032,5,.004)
}

function sword(p) {
  const hilt=group(p,-.553,1.738,.56)
  hilt.rotation.set(.304,-.381,.271,'YXZ')
  cyl(hilt,leather,.044,.047,.5,0,-.019,0,10)
  cyl(hilt,brass,.08,.061,.081,0,-.242,0,8)
  for(const s of signs) {
    const fuller=group(hilt)
    fuller.scale.x=s
    cut(fuller,steel,[[0,.241],[.116,.318],[.084,.38],[.069,1.173],[.002,1.431]],.036,.005).position.z=-.018
    cut(fuller,silver,[[.116,.318],[.084,.38],[.069,1.173],[.002,1.431],
      [.046,1.159],[.055,.374]],.01,0).position.z=.022
    cut(fuller,brass,[[0,.257],[.116,.23],[.274,.257],[.343,.336],[.291,.157],
      [.073,.172],[0,.103]],.087,.006).position.z=-.044
    for(const x of [.119,.222])stud(fuller,x,.211,.052,.014,iron)
  }
  rod(hilt,iron,[0,.281,.031],[0,1.192,.031],.014,5,.003)
  crest(hilt,0,.209,.069,.089,pewter)
}

function crozier(p) {
  const staff=group(p,.603,1.739,.521)
  cyl(staff,iron,.039,.033,2.68,0,-.142,0,10)
  for(const y of [-1.411,-.312,.242,.839,1.029]) {
    cyl(staff,brass,.054,.056,.093,0,y,0,10)
    cyl(staff,ivory,.057,.058,.026,0,y-.031,0,10)
  }
  const cage=group(staff,0,1.178,0)
  ring(cage,brass,.204,.023,0,0,0,20)
  crest(cage,0,0,.032,.148,ivory)
  for(const s of signs) {
    tube(cage,brass,[[0,-.311,0],[s*.146,-.178,0],[s*.218,.059,0],
      [s*.169,.221,0],[0,.395,0]],.021,10,6)
    rod(cage,brass,[s*.163,-.127,0],[s*.287,.168,0],.034,6,.004)
    const ribbons=group(cage,s*.092,-.181,0)
    ribbons.rotation.z=s*.147
    cut(ribbons,s===1?enamel:ivory,[[-.046,0],[.045,0],[.048,-.427],[0,-.38],[-.036,-.458]],.012,0)
    for (let j=0;j<5;j++) box(ribbons,leather,.056,.009,.005,0,-.052-.042*j,.014)
  }
  rod(cage,brass,[0,.235,0],[0,.448,0],.041,6,.002)
}

function wrench(p) {
  const lever=group(p,.603,1.739,.521)
  lever.rotation.x=.861
  lever.rotation.z=-.398
  cyl(lever,steel,.046,.051,1.126,0,.054,0,10)
  for(const y of [-.369,.413]) cyl(lever,ochre,.073,.073,.132,0,y,0,10)
  for (const s of signs) {
    const jaw=group(lever)
    jaw.scale.x=s
    cut(jaw,steel,[[0,.528],[.114,.547],[.173,.699],[.123,.852],[.084,.713],
      [.039,.664],[0,.664]],.116,.01).position.z=-.058
  }
  cyl(lever,iron,.081,.081,.16,0,.592,0,8).rotation.x=Math.PI/2
  stud(lever,0,.592,.089,.053,ochre)
}

function oneHand(parent,role,s,cast) {
  const knight=role==='knight'
  const moving=knight?s<0:s>0
  const grip=s<0 ? (knight?new V(-.553,1.738,.56):new V(-.454,1.758,.578))
    : (knight?new V(.373,1.486,.648):new V(.603,1.739,.521))
  const elbow=[s*.594,s>0&&knight?1.667:1.789,.059]
  const wrist=moving?hinge(parent,...grip.toArray()):{content:parent}
  if(moving)cast(parent,'Sword arm '+s,p=>sleeve(p,s,elbow,grip))
  cast(wrist.content,role+' hand '+s,p=>{
    if(!moving)sleeve(p,s,elbow,grip)
    gauntlet(p,s,grip)
    if(s<0) {
      if(knight) sword(p)
      else {
        const pistol=group(p,-.406,1.909,.685)
        pistol.rotation.y=-1.296
        sidearm(pistol,role==='engineer')
      }
    } else if(knight) tower(p)
    else if(role==='priest') crozier(p)
    else wrench(p)
  })
  return wrist
}

function rigging(p,role) {
  if(role==='assault') {
    // The grenadier carries two rows of brass-capped powder cases.
    for(const s of signs) {
      const sling=group(p,s*.275,1.817,.217)
      sling.rotation.set(.021,s*.746,-s*.185)
      box(sling,leather,.191,.324,.085,0,0,0,.022)
      for(let j=-1;j<=1;j++) {
        const x=j*.055
        cyl(sling,brass,.022,.024,.149,x,.067,.059,8)
        cyl(sling,iron,.026,.025,.061,x,.029,.058,8)
        cyl(sling,steel,.003,.021,.061,x,.172,.058,8)
      }
    }
  } else if(role==='knight') {
    const knot=group(p,0,2.361,-.443)
    for(const s of signs) {
      const fly=group(knot)
      fly.scale.x=s
      cut(fly,enamel,[[0,-.139],[.173,-.046],[.376,.086],[.358,-.461],
        [.283,-.408],[.144,-.647],[.027,-.324]],.019,.005).position.z=-.218
      rod(fly,brass,[0,0,-.217],[.371,.084,-.217],.013,6)
    }
    crest(knot,0,-.036,-.267,.131)
  } else if(role==='heavy') {
    for(const s of signs) {
      const guard=group(p,s*.558,2.382,-.026)
      guard.rotation.z=-s*.212
      guard.rotation.y=.232*s
      const cap=[[-.179,-.125],[-.213,.047],[-.14,.135],[-.061,.177],[.054,.174],
        [.144,.138],[.212,.067],[.206,-.152],[.069,-.223]]
      cut(guard,iron,cap,.541,.018).position.z=-.266
      cut(guard,steel,cap.map(([x,y])=>[.92*x,.91*y]),.025,.007).position.z=.292
      cut(guard,steel,cap.map(([x,y])=>[.92*x,.91*y]),.025,.007).position.z=-.311
      for(const t of signs) {
        box(guard,brass,.032,.263,.014,t*.107,.005,.324)
        stud(guard,t*.146,.064,.325,.014,silver)
        const path=[[t*.116,-.069,-.329],[t*.113,.115,-.311],
          [t*.097,.174,-.241],[t*.061,.195,.013],[t*.097,.176,.229],[t*.113,.111,.31]]
        tube(guard,brass,path,.018,12,6)
        for(const z of [-.234,.209]) {
          cyl(guard,iron,.026,.027,.043,t*.084,.183,z,6)
          cyl(guard,pewter,.017,.017,.007,t*.084,.206,z,6)
        }
      }
      const pack=group(p,s*.317,1.962,-.432)
      box(pack,iron,.306,.657,.352,0,0,0,.028)
      for(let j=0;j<5;j++){
        const y=-.217+j*.114
        rod(pack,brass,[-.11,y,-.184],[.119,y,-.184],.042,8)
        rod(pack,black,[-.029,y,-.184],[.029,y,-.184],.046,8)
      }
    }
    // Feed chute and individually stepped ammunition links.
    const path=new T.CatmullRomCurve3([[-.403,1.912,-.446],[-.819,1.491,-.245],
      [-.847,1.386,.147],[-.718,1.526,.372],[-.507,1.673,.481]].map(v=>new V(...v)))
    for(let j=0;j<19;j++) {
      const t=j/18, link=group(p,...path.getPoint(t).toArray())
      link.quaternion.setFromUnitVectors(new V(0,0,1),path.getTangent(t))
      cyl(link,brass,.037,.036,.159,0,0,0,8)
      cyl(link,iron,.04,.04,.072,0,.017,0,8)
      cyl(link,steel,.034,.002,.067,0,-.11,0,8)
    }
  } else if(role==='priest') {
    const halo=group(p,0,2.665,-.223)
    ring(halo,brass,.363,.029,0,0,0,32)
    ring(halo,ivory,.317,.011,0,0,0,24)
    for(let j=-7;j<=7;j++) {
      const spoke=group(halo)
      spoke.rotation.z=.238*j
      cyl(spoke,brass,.003,.029,j%2?.133:.204,0,.394,0,5)
      stud(spoke,0,.357,.021,.018,ivory)
    }
    for(const s of signs) {
      const cope=group(p,.149*s,2.287,.307)
      cope.rotation.z=.088*s
      cut(cope,ivory,[[-.068,.062],[.06,.052],[.097,-.763],[.029,-.884],[-.06,-.817]],.018,.003)
      box(cope,enamel,.032,.724,.014,.008,-.318,.028)
      crest(cope,0,-.677,.045,.064,brass)
      for(let i=0;i<4;i++)box(cope,brass,.139,.014,.014,.013,-.497-i*.025,.041)
    }
  } else {
    const boom=[[.266,1.946,-.445],[.825,2.496,-.502],[.876,2.88,.077],[.859,2.652,.423]]
    for(let i=1;i<boom.length;i++){
      const a=new V(...boom[i-1]),b=new V(...boom[i])
      const linkage=span(p,a,b)
      box(linkage,iron,.115,1,.116,0,.5,0,.012)
      for(const s of signs){
        rod(linkage,silver,[.079*s,.075,0],[.079*s,.947,0],.021)
        rod(linkage,ochre,[.079*s,.175,0],[.079*s,.63,0],.039)
      }
      const hub=group(p,...boom[i])
      cyl(hub,iron,.119,.119,.218,0,0,0,12).rotation.z=Math.PI/2
      cyl(hub,ochre,.094,.094,.245,0,0,0,12).rotation.z=Math.PI/2
      cyl(hub,steel,.052,.052,.266,0,0,0,6).rotation.z=Math.PI/2
    }
    tube(p,iron,[[.316,2.104,-.486],[.937,2.381,-.505],[.974,2.768,-.101],
      [.857,2.91,.201],[.85,2.658,.415]],.027,14,6)
    for(const s of signs) {
      const jaw=group(p,...boom[3])
      jaw.scale.x=s
      cut(jaw,ochre,[[0,.06],[.091,.06],[.178,-.074],[.168,-.224],
        [.054,-.317],[.103,-.154],[.054,-.046],[0,-.04]],.095,.008).position.z=-.045
      stud(jaw,.119,-.09,.051,.031)
    }
    const bottle=group(p,-.421,2.16,-.417)
    forge(bottle,ochre,[[-.369,.086,.086],[-.342,.135,.135],[.284,.135,.135],
      [.34,.084,.084],[.347,.057,.057]],1,14)
    for(const y of [-.26,.207,.361])cyl(bottle,iron,y>.3?.066:.145,y>.3?.067:.145,.061,0,y,0,12)
  }
}

function helmet(p,role) {
  if(role==='knight'||role==='assault') {
    const crown=group(p,0,.174,-.036)
    forge(crown,iron,[[-.054,.048,.164],[-.012,.058,.169],[.018,.047,.163],
      [.056,.031,.141,-.022],[.071,.015,.08,-.036]],.77,12)
    for(const s of signs){
      tube(crown,brass,[[s*.04,-.023,.144],[s*.05,.023,.059],[s*.05,.03,-.061],
        [s*.039,-.018,-.162]],.011,8,5)
    }
    if(role==='knight') {
      // Tufts sweep back from the crest box, bending under their own weight.
      for(let j=0;j<11;j++){
        const u=j/10, h=.198+.067*Math.sin(u*Math.PI)
        const x=.014*Math.cos(4.51*j)
        loft(crown,j%3?enamel:red,[[0,.031,.116-.234*u],[x,.142,.141-.361*u],
          [x*.66,h,.113-.439*u],[x*.49,h-.013-.303*u**3,.028-.439*u]],
          [.021,.042,.057,.046,.024,.001],.673,7,9)
      }
    } else tube(crown,pewter,[[0,.04,.133],[0,.077,.038],[0,.074,-.104],
      [0,.023,-.163]],.013,8,6)
  } else if(role==='priest') {
    course(p,ivory,[[.046,.174,.194,-.012],[.153,.158,.183,-.023],[.202,.122,.138,-.039],
      [.229,.063,.105,-.076],[.232,.009,.013,-.087]],a=>-.071*Math.min(0,Math.cos(a))**2,18)
    course(p,brass,[[.041,.179,.192,-.011],[.066,.176,.195,-.011]],undefined,18)
  } else {
    const lip=role==='heavy'?iron:ochre
    course(p,lip,[[.036,.184,.221,-.017],[.077,.176,.199,-.014],[.132,.149,.174,-.017]],undefined,18)
    for(let i=-2;i<=2;i++)stud(p,i*.045,.064,.189-i*i*.006,.013,brass)
  }
}

// Build the articulated joints from the same reliefs as the gallery. The
// hands remain on their grips when both arms recoil together.
function soldier(role,assets) {
  const {cast,cloth}=assets
  const knight=role==='knight', heavy=role==='heavy', priest=role==='priest'
  const twoHands=heavy||role==='assault'
  const root=group(null), frame=group(root)
  const legs=signs.map(s=>{
    const forward=s<0
    const hip=hinge(frame,.181*s,1.448,forward?.054:-.056)
    const knee=hinge(hip.content,forward?-.321:.284,forward?.789:.811,forward?.295:-.041)
    let parts
    cast(hip.content,'Thigh '+s,p=>{
      parts=leg(group(null),s)
      p.add(parts.femur)
    })
    const boot=cast(knee.content,'Calf '+s,p=>p.add(parts.boot,parts.shin,parts.guard))
    return [hip.pivot,knee.pivot,boot]
  })
  cast(frame,'Tassets',harness)
  const torso=hinge(frame,0,1.467,0)
  const body=torso.content
  cast(body,'Cuirass',p=>{
    cuirass(p)
    reliquary(p)
    for(const s of signs) pauldron(p,s)
  })
  cast(body,role+' equipment',p=>rigging(p,role))
  const head=hinge(body,0,2.651,.059)
  cast(head.content,'Votive helm',greatHelm)
  cast(head.pivot,role+' helm',p=>helmet(p,role))
  const cape=cloth(body,true,priest), tabard=cloth(frame,false)
  const hem=heavy||role==='engineer'?.581:1
  const right=hinge(body,twoHands?0:-.45,2.287,.031)
  const left=twoHands?null:hinge(body,.45,2.287,.031)
  let muzzle,focus,wrist
  if(twoHands){
    cast(right.content,role+' gun',p=>longGun(p,heavy))
    const angle=heavy?-1.287:-1.223, barrel=(heavy?1.299:1.123)*.862
    muzzle=socket(right.content,-.345+barrel*Math.cos(angle),heavy?1.845:1.992,.528-barrel*Math.sin(angle))
  } else {
    const main=oneHand(right.content,role,-1,cast)
    const offhand=oneHand(left.content,role,1,cast)
    wrist=knight?main.pivot:offhand.pivot
    muzzle=knight?socket(main.content,-1.061,3.053,.801):socket(main.content,-.241,1.909,1.273)
    if(priest)focus=socket(offhand.content,.603,2.917,.521)
  }

  function update(t,{shoot=0,melee=0,hit=0,walk=0,down=0,guard=0}={}) {
    const pace=t*(heavy?6.3:7.6), stride=Math.sin(pace)*walk
    const breath=Math.sin(t*1.49)+.13*Math.sin(t*2.98+.36)
    const drop=down*down*(3-2*down)
    const sink=.746*drop
    frame.position.set(.067*stride-.056*drop,-sink+.016*walk*Math.cos(pace*2),
      .153*drop+.266*melee-.098*hit)
    for(let i=0;i<2;i++){
      const [hip,knee,boot]=legs[i], s=signs[i]
      const lift=Math.max(0,s*Math.cos(pace))*walk
      // Solve the knee bend at the current pelvis height. The soles stay
      // planted while the soldier sits back onto the furnace or rises again.
      const h=i?.637:.659, z=i?.015:.241
      const fold=Math.acos((h-sink)/Math.hypot(h,z))-Math.atan2(z,h)
      hip.rotation.x=-s*.239*stride-.211*lift-fold
      hip.rotation.z=s*.038*walk
      knee.rotation.x=.346*lift+fold
      hip.position.y=1.448
      if(walk>0)hip.position.y+=.004+.099*lift-clearance(root,boot)
    }
    torso.pivot.position.y=1.467+.01*breath-.04*melee
    torso.pivot.rotation.set(.028+.007*breath-.055*shoot+.194*melee-.153*hit-1.412*drop,
      .061*stride+.126*melee+.087*hit-.089*drop,-.039*stride+.142*hit-.046*drop,'YXZ')
    head.pivot.rotation.set(.029-.013*breath-.116*hit+.18*drop,
      .098*Math.sin(.81*t)-.065*stride-.163*drop,.087*hit+.116*drop)
    cape.rotation.set(.018*Math.sin(t*.78)+.118*walk-.068*drop,.016*Math.cos(t*.91),-.054*stride)
    cape.scale.y=hem*(1-.141*Math.sin(Math.PI*drop))
    cape.scale.z=1-.74*drop
    tabard.rotation.x=-.051-.019*breath-.309*walk-1.422*drop
    right.pivot.position.z=.031-.117*shoot+.087*melee
    right.pivot.rotation.set(.008*breath-.096*shoot+.083*walk-.326*melee+
      (knight?.19:.86)*drop,-.043*stride+(knight?.159:.276)*melee+.106*hit,
      -.033*stride+.067*hit-(knight?.12:0)*melee+.163*drop,'YXZ')
    if(left) {
      // The shoulder starts the lunge. The blade or staff turns about the
      // hand only after the fist has cleared the shield and breastplate.
      wrist.rotation.set((knight?1.247:priest?.839:.632)*melee*melee,
        (knight?.376:-.276)*melee,(knight?-.155:.092)*melee,'YXZ')
      left.pivot.position.z=.031+.118*guard
      left.pivot.rotation.set(.044*stride+(knight?-.113:-.257)*melee-.088*guard+.25*drop,
        knight?-.188*guard+.215*melee:.057*stride-.216*melee,.093*hit-.083*drop)
    }
  }
  update(0)
  return {root,update,muzzle,focus}
}

function carapace(p) {
  // The hollow cage is still visible through the gaps between the ossified
  // ribs. The added weight hangs low on the leading shoulder.
  for(const s of signs) {
    const flank=group(p)
    flank.scale.x=s
    for(let i=0;i<5;i++) {
      const y=2.064-.126*i, x=.422-i*.026, z=.326-.032*i
      loft(flank,i%2?scute:bone,[[.003,y-.167,z],[x*.82,y-.105,z],
        [x,y,.081],[x*.851,y-.034,-.239],[.165,y-.119,-.424]],
        [.02,.076,.104,.077,.082,.007],1.092,9,14,.13)
    }
    for(let j=0;j<4;j++) {
      const x=.107+.119*j
      const y=2.227-.023*j*j+(s>0?.091:-.042)
      const z=s>0?-.073:.107
      loft(flank,j%2?scute:marrowShell,[[x-.052,y-.311,z+.527],
        [x+.079,y-.077,z+.342],[x+.054,y+.147,z+.107],[x+.127,y+.11,z-.245],
        [x+.141,y-.081,z-.441]],[.002,.091,.149,.106,.068,.001],.762,9,13,.177)
    }
    for(let j=0;j<4;j++) {
      const base=[.143+.121*j,2.306-.021*j*j+(s>0?.087:-.042),.157-.054*j]
      const end=[.174+.209*j,2.744-.079*j+.11*Math.sin(2*j+s),-.363-.049*j]
      barb(flank,base,end,.109,[.059,.076,.014],j%2?bone:scute)
    }
    tube(flank,rust,[[.024,2.312,-.129],[.421,2.381,-.071],
      [.558,2.231,.243],[.326,1.919,.391]],.023,12)
  }
}

function spikeArm(p,s) {
  const a=s===1?[.841,1.429,-.435]:[-1.073,1.506,.199]
  const b=s===1?[1.036,.928,.399]:[-1.231,1.109,.994]
  const c=s===1?[.839,.513,.971]:[-1.053,1.352,1.476]
  const pt=t=>a.map((x,i)=>x+(b[i]-x)*t)
  loft(p,scute,[a,b,c],[.087,.174,.145,.097,.06],1.19,10,14,.16)
  for(let j=0;j<4;j++) {
    const start=pt(.177+.241*j)
    const [x,y,z]=start
    barb(p,start,[x+.192*s,y+.397,z-.261],.119,[s*.023,.038,.039],bone)
    const span=[x+s*.041,y-.081,z+.173]
    rod(p,j===2?steel:iron,start,span,.182,8,.155)
  }
  barb(p,b,[c[0]-.157*s,c[1]+.063,c[2]+.433],.141,[s*.136,.047,.022],bone)
}

function gland(p) {
  for(const s of signs) {
    const cluster=group(p,s*.337,2.226,-.167)
    cluster.rotation.set(-.434,.13*s,.343*s)
    for(let i=0;i<3;i++) {
      const sac=group(cluster,(i-1)*.119,.137*Math.sin(i*2.141),-.104*i)
      const r=.173-.028*i
      loft(sac,acid,[[.012,-.351,.063],[.016,-.029,.036],[0,.119,0],
        [.046,.328,-.084]],[.046,r*.83,r,r*.917,r*.613,.011],1.25,12,14,.137)
      for(let j=0;j<4;j++) {
        const rib=group(sac)
        rib.rotation.y=j*tau/4
        tube(rib,scute,[[.012,-.359,0],[.067,-.151,r*.93],[.029,.11,r],
          [0,.168,r*.689]],.018,8,5)
        tube(rib,M.green,[[.02,.001,r],[.044,.072,r*1.12],[.039,.194,r*1.007],
          [.051,.31,-.057]],.011,8,5)
      }
    }
    tube(p,M.green,[[s*.389,2.289,-.097],[s*.356,2.217,.361],
      [s*.196,2.136,.655],[.053+s*.089,1.907,.831]],.057,12)
    tube(p,acid,[[s*.389,2.397,-.091],[s*.356,2.249,.371],
      [s*.185,2.173,.635],[.054+s*.083,1.948,.848]],.024,12)
  }
}

function spout(p) {
  loft(p,M.green,[[0,-.051,.163],[0,-.144,.324],[0,-.122,.49]],
    [.069,.086,.061,.094],.989,10,10)
  ring(p,scute,.066,.02,0,-.122,.493,10)
  ball(p,acid,.05,.05,.022,0,-.122,.49,8)
  for(const s of signs) {
    barb(p,[.102*s,-.231,.217],[.067*s,-.164,.583],.047,[s*.037,-.021,.024],bone)
    tube(p,acid,[[.018*s,-.169,.492],[.039*s,-.233,.463],[.033*s,-.356,.454]],.009,8,5)
  }
}

function heretic(role,assets) {
  const {cast,organic}=assets
  const breaker=role==='breaker', spitter=role==='spitter'
  const root=group(null),frame=group(root)
  // Bring the leading claw slightly back in its socket at rest. The same
  // arm opens to its full reach when the attack passes through the target.
  const waist=hinge(frame,0,1.079,-.219)
  const chest=waist.content
  cast(chest,'Hollow ribs',p=>{cavity(p);remnant(p)},organic)
  if(breaker)cast(chest,'Scapular carapace',carapace,organic)
  if(spitter)cast(chest,'Caustic reservoirs',gland,organic)
  const head=hinge(chest,.063,1.984,.718)
  cast(head.content,'Jaw',splitSkull,organic)
  if(spitter)cast(head.pivot,'Acid duct',spout,organic)
  const muzzle=socket(head.pivot,0,-.12,spitter?.535:.367)
  const legs=[],arms=[]
  const limbs=signs.map((s,i)=>{
    const hip=hinge(frame,s*.169,1.047,-.196)
    const shoulder=hinge(chest,s*.413,s===1?2.061:1.929,s===1?.022:.338)
    const foot=cast(hip.content,'Hock '+s,p=>{
      if(!legs.length) gait(group(null),legs)
      p.add(legs[i].g)
    },organic)
    cast(shoulder.content,'Claws '+s,p=>{
      if(!arms.length) claws(group(null),arms)
      p.add(arms[i].g)
    },organic)
    if(breaker)cast(shoulder.content,'Breaker spines '+s,p=>spikeArm(p,s),organic)
    return [hip.pivot,shoulder.pivot,foot]
  })
  function update(t,{shoot=0,melee=0,hit=0,walk=0,down=0}={}) {
    const phase=t*(breaker?6.31:8.114), stride=Math.sin(phase)*walk
    const breath=Math.sin(1.684*t)+.17*Math.sin(3.368*t-.39)
    const drop=down*down*(3-2*down)
    frame.position.set(.06*stride,-.557*drop+.029*walk*Math.sin(2*phase),
      .306*melee-.119*hit+.314*drop)
    waist.pivot.position.y=1.079+.014*breath
    waist.pivot.rotation.set(-.022*breath-.121*shoot+.176*melee-.18*hit-1.441*drop,
      .043*Math.sin(.736*t)+.075*stride+.267*melee,.174*hit+.223*drop,'YXZ')
    head.pivot.rotation.set(-.167+.046*Math.cos(1.684*t)-.244*shoot+.186*melee+1.042*drop,
      .087+.176*Math.sin(.744*t)-.25*hit,-.156+.091*Math.sin(.512*t)+.439*drop)
    for(let i=0;i<2;i++) {
      const [hip,arm,foot]=limbs[i], s=signs[i]
      const lift=Math.max(0,s*Math.cos(phase))*walk
      hip.rotation.x=-s*.192*stride-(i?2.023:.811)*drop
      hip.position.y=1.047
      if(walk>0||drop>0) hip.position.y+=.002+.117*lift-clearance(root,foot)
      if(i===0) {
        arm.rotation.set(.361+.062*breath+.151*stride-.61*melee-.213*hit+.633*drop,
          .137+.534*melee+.784*drop,.081*shoot-.164*melee,'YXZ')
      } else {
        arm.rotation.set(-.118-.038*breath+.093*stride-.025*walk-.454*melee+.613*drop,
          -.067*stride-.154*melee-.442*drop,.284*melee+.103*hit)
      }
    }
  }
  update(0)
  return {root,update,muzzle}
}

export function createActors() {
  const assets=stock()
  function make(role) {
    const enemy=['hunter','breaker','spitter'].includes(role)
    const actor=enemy?heretic(role,assets):soldier(role,assets)
    actor.root.name=role
    return actor
  }
  return {make,dispose:assets.dispose}
}
