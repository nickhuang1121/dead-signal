import * as THREE from '../vendor/three.module.min.js'
import { M, group, mesh, box, cyl, rod, tube, ring, V } from './kit.js'

// The Empty Procession. Once inside the shrine carrier, the parasite grew a
// second, inverted spine. The old chassis now hangs from its thoracic arch.
function finish(base, color, metalness, roughness, relief) {
  const mat = base.clone()
  mat.color.setHex(color)
  mat.metalness = metalness
  mat.roughness = roughness
  mat.normalScale.setScalar(relief)
  return mat
}
const cortex = finish(M.bone, 0x9e987e, .07, .78, .92)
const marrow = finish(M.flesh, 0x6a5646, .12, .93, 1.33)
const fibre = finish(M.flesh, 0x68302c, .02, .53, .93)
const vein = finish(M.flesh, 0x3a1717, .03, .33, .69)
const scale = finish(M.green, 0x353c36, .58, .83, .81)
const { iron, black, steel, brass, rust } = M
const tau = Math.PI * 2
const add = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z]
const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v))

function loft(parent, mat, spine, radii, flatten = 1, sides = 9, steps = 10, fluting = 0.07) {
  const path = new THREE.CatmullRomCurve3(spine.map(p => new V(...p)));
  const positions = [], uvs = [], faces = [];
  const axis = Math.abs(path.getTangent(0).x) < 0.86 ? new V(1, 0, 0) : new V(0, 0, 1);
  const stride = sides + 1;
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const center = path.getPoint(t), tangent = path.getTangent(t);
    // Parallel transport keeps narrow bone plates aligned around tight curves.
    axis.addScaledVector(tangent, -axis.dot(tangent)).normalize();
    const across = tangent.clone().cross(axis);
    const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f));
    const radius = Math.max(.0002, THREE.MathUtils.lerp(radii[i], radii[i + 1], f - i));
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * tau;
      const r = radius * (1 + fluting * (Math.sin(a * 3 + t * 2) + Math.sin(a * 5 - t * 5) * .5));
      const p = center.clone().addScaledVector(axis, r * Math.cos(a))
        .addScaledVector(across, flatten * r * Math.sin(a));
      positions.push(p.x, p.y, p.z);
      uvs.push(k / sides, t);
      if (j && k) {
        const b = stride * j + k;
        faces.push(b - stride - 1, b - stride, b, b, b - 1, b - stride - 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let j = 0; j <= steps; j++) {
    const a = j * stride, b = a + sides;
    const v = new V().fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return mesh(parent, geo, mat);
}

function cable(g, mat, path, r, steps=10) {
  tube(g, mat, path, r, steps, 6)
}

function bone(g, a, b, r, bias, material = cortex) {
  const bend = add(mix(a,b,.46), ...bias)
  loft(g, material, [a,bend,b], [r*1.12,r*.86,r*.71,r*.69,r*.85,r*1.13], .81, 9, 10, .12)
}

function barb(g, a, b, r, bend, mat=cortex) {
  loft(g, mat, [a, add(mix(a,b,.53), ...bend), b], [r, r*.71, r*.37, .0005], .68, 7, 7, .135)
}

function brace(g, a, b, r) {
  const P = t => mix(a,b,t)
  rod(g, steel, a,b,r*.57)
  rod(g, iron,a,P(.62),r)
  rod(g, rust,P(.06),P(.15),r*1.15)
  rod(g, brass,P(.51),P(.64),r*1.08)
  rod(g, rust,P(.91),b,r)
}

// Broken distal growth plates do not close completely around the marrow.
function splint(g, a, b, side, count=4) {
  for (let j=0; j<count; j++) {
    const u=j/count
    const p=add(mix(a,b,u),side*.023,0,0)
    const q=add(mix(a,b,u+.3),side*.042,.02,-.015)
    loft(g, j%3===0 ? marrow : cortex, [p, add(mix(p,q,.5),side*.024,.025,0),q],
      [.018,.064,.044,.001],.39,7,7)
    barb(g, mix(p,q,.61),add(q,side*(.04+u*.06),.063,-.114),.034,[.013*side,.009,.004], marrow)
  }
}

function gait(parent, legs) {
  const sacrum=[-.026,1.075,-.227]
  for(const s of [-1,1]) {
    const hip=[s*.169,1.047,-.196]
    const g=legs ? group(parent) : parent
    if (legs) legs.push({g,hip})
    const knee=s===-1?[-.53,.846,.397]:[.41,.774,.008]
    const heel=s===-1?[-.56,.393,-.074]:[.623,.442,-.777]
    const ankle=s===-1?[-.39,.115,.233]:[.49,.108,-.503]
    const iliac=add(hip,s*.095,.231,-.077)
    loft(g,marrow,[sacrum,hip,iliac,add(iliac,s*.05,.08,-.144)],
      [.102,.122,.088,.055,.011],.64,10,13,.182)
    barb(g,add(hip,0,-.035,.034),add(iliac,s*.027,.039,.071),.079,[.029*s,.03,.039])
    cable(g,vein,[add(sacrum,0,.17,0),hip,add(hip,.024*s,-.077,.192),knee],.042)
    bone(g, hip, knee,.081,[s*.031,.028,-.017],marrow)
    bone(g,add(hip,0,.039,.019),add(knee,0,.021,.034),.045,[s*.003,.041,.064])
    bone(g,knee,heel,.061,[s*.064,.025,-.046],marrow)
    bone(g,add(knee,-.06*s,0,.007),add(heel,.012,0,0),.036,[-s*.046,-.069,0])
    for(let i=-1;i<=1;i++) {
      const junction=add(knee,.068*s,.035*i,-.013)
      cable(g,i===1?fibre:vein,[add(hip,.086*s,.036*i,0),add(mix(hip,knee,.5),s*.107,.04*i,0),junction,
        add(mix(knee,heel,.61),s*.08,.052*i,0),heel],i===0?.019:.012)
    }
    loft(g,cortex,[add(knee,-.032*s,.1,-.053),add(knee,.014,.01,.03),add(knee,.034*s,-.12,.057)],
      [.001,.06,.088,.067,.001],.58,10,11,.12)
    barb(g,heel,add(heel,s*.061,.103,-.2),.044,[s*.024,.015,0],marrow)
    brace(g,add(heel,.065*s,-.011,.026),add(ankle,s*.041,.02,-.01),.032)
    bone(g,heel,ankle,.053,[0,-.046,0])
    cable(g,fibre,[add(heel,-.034*s,0,0),add(mix(heel,ankle,.53),-.048*s,.016,.02),ankle],.022)
    if(s===1) {
      brace(g,add(hip,.118,.034,.037),add(knee,.087,.02,.051),.032)
      rod(g,scale,add(knee,-.037,0,0),add(knee,.091,0,0),.081,9)
      rod(g,rust,add(knee,.093,0,0),add(knee,.113,0,0),.054,8)
      rod(g,steel,add(knee,.115,0,0),add(knee,.126,0,0),.032,6)
      cable(g,iron,[hip,[.372,.803,-.454],[.583,.619,-.519],heel],.021)
    } else splint(g,knee,heel,s,3)
    for(let j=-1;j<=1;j++) {
      const base=add(ankle,.046*j,-.018,0)
      const toe=add(ankle,.112*j+s*.033,-.069,.199-Math.abs(j)*.054)
      bone(g,base,toe,.034,[0,.034,.018],marrow)
      cable(g,fibre,[add(ankle,.022*j,.042,-.026),add(mix(base,toe,.5),0,.052,.009),toe],.009,7)
      barb(g,toe,[toe[0]+.059*j,.002,toe[2]+.174],.037,[0,.021,.037])
    }
    barb(g,ankle,add(ankle,s*.04,-.103,-.107),.033,[.04*s,-.02,0],marrow)
  }
}

function cavity(g) {
  const spine=[[-.019,1.038,-.188],[-.072,1.353,-.323],[-.128,1.713,-.379],
    [-.071,2.069,-.265],[-.059,2.207,-.023],[-.036,2.17,.276],[.04,2.063,.568],[.06,1.945,.818]]
  const path=new THREE.CatmullRomCurve3(spine.map(p=>new V(...p)))
  cable(g,vein,spine,.083,24)
  // Vertebral wedges follow the collapsed curvature of the spine.
  for(let i=0;i<22;i++) {
    const t=i/22
    const v=group(g,...path.getPointAt(t).toArray())
    v.quaternion.setFromUnitVectors(new V(0,1,0),path.getTangentAt(t))
    const r=.095+.027*Math.sin(t*5)
    cyl(v,i%5===0?rust:marrow,r*.82,r,.072,0,0,0,7)
    for(const s of [-1,1]) {
      barb(v,[s*.021,-.011,-.052],[s*r*1.32,.067,-.121],.037,[0,.011,-.03],i%4?cortex:scale)
    }
    const length=.139+.085*Math.sin(t*3.8)+.052*Math.cos(i*1.8)
    barb(v,[0,0,-.082],[.014,.095,-length],.042,[.005,.006,-.019],marrow)
  }
  for(const s of [-1,1]) {
    cable(g,iron,spine.map(([x,y,z],i)=>[x+s*(.056+i*.008),y+.058,z]),.026,18)
    const clavicle=[s*.413,s===1?2.061:1.929,s===1?.022:.338]
    const collar=[.027,1.893,.465]
    bone(g,clavicle,collar,.061,[s*.063,-.018,.085])
    bone(g,clavicle,[-.07,2.104,-.13],.067,[s*.003,.065,-.069],marrow)
    // The cavity remains hollow, with widely separated ribs and a torn sternum.
    for(let j=0;j<7;j++) {
      const u=j/6, width=.331+.102*Math.sin(u*3.8)-.061*u
      const z=.425-.411*u*u, y=2.042-.622*u
      const x=-.065-.051*Math.sin(u*Math.PI)
      const start=[x,y,-.291-.071*Math.sin(u*Math.PI)]
      const outer=[x+s*width,y+s*.091-.052*u,z*.134-.023-u*.108-s*.113]
      const broken=(j===3&&s===1)||(j===5&&s===-1)||j===6
      const tip=[.093+s*(broken?.146:.018),y-.209+u*.12,z-.048-s*.051]
      const r=.044-u*.016
      loft(g,cortex,[start,[x+s*width*.682,y+s*.074,-.264-.114*u-s*.071],
        outer,[.044+s*width*.724,y-.059+s*.043,z-.032-s*.106],tip,
        add(tip,broken?.026*s:-s*.053,broken?-.073:-.036,broken?.052:-.043)],
        [.029,r,r*.87,r*1.12,r*.86,r*.68,.002],.71,8,17,.13)
      if(j<5) {
        const socket=add(outer,-s*.028,-.041,.02)
        cable(g,j%2?fibre:marrow,[socket,add(socket,.014*s,-.083,-.042),add(socket,0,-.131,-.032)],.014,6)
      }
    }
    brace(g,[.184*s,1.123,-.211],[-.103+s*.184,1.812,-.244],.036)
    for(let j=0;j<4;j++) {
      const p=[-.06+s*(.063+.029*j),1.118,-.084]
      cable(g,j===2?vein:fibre,[p,[s*(.087+.019*j),1.309,-.062+.031*j],
        [.008+s*(.117+.048*j),1.519,.088+.039*j],[s*(.043+.031*j),1.887,.31]],j===0?.023:.01)
    }
  }
  loft(g,marrow,[[.024,1.919,.429],[.084,1.77,.412],[.108,1.556,.29],[.06,1.329,.036]],
    [.044,.067,.038,.019,.004],.52,8,14)
  // A smaller, dislocated spine hangs loose from the ruptured chest.
  const chain=[[.037,1.732,.376],[.074,1.507,.436],[.124,1.206,.257],[.058,.859,.199]]
  cable(g,vein,chain,.026)
  const loose=new THREE.CatmullRomCurve3(chain.map(p=>new V(...p)))
  for(let i=0;i<11;i++) {
    const t=i/11,p=loose.getPoint(t).toArray()
    const r=.046-.027*t
    cyl(g,marrow,r,r*.78,.033,...p,7)
    barb(g,p,add(p,.043*Math.sin(i),-.063,.048),r*.64,[0,.014,.009])
  }
}

function harness(g) {
  // Half of a bent military load frame with its actuator lodged in the scapula.
  const frame=group(g,.089,1.851,-.374)
  frame.rotation.set(.216,.127,-.301)
  for(const x of [-.176,.134]) {
    box(frame,iron,.061,.794,.079,x,0,0,.009)
    box(frame,rust,.038,.638,.016,x,0,-.046,.003)
    for(let i=-2;i<=2;i++) rod(frame,steel,[x,i*.121,-.041],[x,i*.121,-.067],.018,6)
  }
  for(const y of [-.274,.206]) box(frame,scale,.427,.079,.115,0,y,.037,.019)
  const tank=group(frame,.165,.137,-.106)
  tank.rotation.z=-.246
  cyl(tank,scale,.108,.079,.578,0,0,0,11)
  cyl(tank,iron,.052,.122,.107,0,.311,0,11)
  for(const y of [-.232,.124,.268]) {
    cyl(tank,rust,.119,.119,.034,0,y,0,11)
    cyl(tank,brass,.121,.121,.01,0,y+.016,0,11)
  }
  for(let j=0;j<6;j++) {
    const a=j*tau/6
    box(tank,iron,.024,.302,.027,.09*Math.sin(a),-.038,.09*Math.cos(a)).rotation.y=a
  }
  cable(frame,iron,[[.29,.479,-.098],[.331,.54,-.159],[.274,.277,-.279],[.153,-.318,-.311],[-.207,-.178,.029]],.034,16)
  cable(frame,vein,[[.294,.452,-.126],[.413,.477,-.179],[.404,-.052,-.115],[.298,-.405,-.106],[.039,-.543,.098]],.021,16)
  // Remains of the votive spike still threaded through the tank straps.
  const relic=group(frame,-.153,.316,-.092)
  relic.rotation.x=-.471
  rod(relic,brass,[0,-.271,0],[0,.388,0],.015,7)
  rod(relic,rust,[0,.372,0],[0,.486,0],.036,6,.001)
  ring(relic,brass,.083,.009,0,.212,0,17)
  box(relic,rust,.209,.022,.023,0,.185,0)
  brace(g,[.231,1.547,-.337],[.471,2.03,.018],.041)
  for(let i=0;i<5;i++) {
    const x=.041*i
    const p=[-.102+x,2.097+x,-.239+x*1.51]
    barb(g,p,add(p,-.103+x,.24+.041*(i%3),-.33-.22*x),.055,[.024,.047,-.016],i%2?marrow:cortex)
  }
}

function arms(parent, limbs) {
  let reaching
  for(const s of [-1,1]) {
    const near=s===1
    const scapula=near?[.413,2.061,.022]:[-.413,1.929,.338]
    const g=limbs ? group(parent) : parent
    if (limbs) limbs.push({g,scapula})
    const elbow=near?[.841,1.429,-.435]:[-1.073,1.506,.199]
    const hook=near?[1.036,.928,.399]:[-1.231,1.109,.994]
    const wrist=near?[.839,.513,.971]:[-1.053,1.352,1.476]
    bone(g,scapula,elbow,.063,[s*.047,.012,-.036],marrow)
    bone(g,add(scapula,.035*s,.031,.017),add(elbow,.064*s,0,.032),.04,[s*.075,.006,.014])
    const attachment=add(scapula,s*.009,.018,-.017)
    loft(g,marrow,[add(attachment,-s*.206,.077,-.231),attachment,mix(scapula,elbow,.419)],
      [.003,.071,.094,.04,.004],.54,10,12,.17)
    // Ripped, needle-like attachment plates skate over a narrow humerus.
    for(let j=0;j<4;j++) {
      const from=add(mix(scapula,elbow,j*.116),0,.013,.056)
      const height=.224-j*.033
      loft(g,j===2?marrow:cortex,[from,add(from,s*.057,.054,-.073),
        add(from,s*.084,height,-.319+j*.028)],
        [.012,.068-j*.005,.034,.015,.001],.57,8,10,.09)
    }
    for(let i=-1;i<=1;i++) {
      const p=add(scapula,.03*i,.023,.043*i)
      const q=add(elbow,.058*i,.024*i,.047)
      cable(g,i?fibre:vein,[p,add(mix(p,q,.437),-s*.064,-.024,.019),q],i?.011:.021)
    }
    bone(g,elbow,hook,.053,[-.042*s,-.037,-.014])
    bone(g,add(elbow,.053*s,.021,0),add(hook,.044*s,.028,0),.043,[.028*s,.049,0],marrow)
    bone(g,hook,wrist,.046,[-.041*s,.018,.022],marrow)
    bone(g,add(hook,.054*s,.046,.032),wrist,.029,[s*.083,.012,.015])
    splint(g,elbow,hook,s,near?5:3)
    barb(g,add(elbow,-.012*s,-.086,.098),add(elbow,s*.112,.111,-.332),.056,[s*.022,.032,.018])
    barb(g,hook,add(hook,.12*s,-.122,-.151),.04,[s*.017,-.05,-.008],marrow)
    for(let i=-1;i<=1;i++) {
      const p=add(elbow,0,.062*i,0)
      const q=add(hook,.069*s*i,0,.016*i)
      cable(g,i===1?fibre:vein,[p,add(mix(p,q,.446),-.013*s,-.064,.021),q,
        add(mix(q,wrist,.58),s*.037*i,-.023,.015),wrist],i===0?.021:.012)
    }
    if(near) {
      brace(g,add(elbow,.064,-.019,.017),add(hook,.052,.015,.035),.026)
      cable(g,iron,[add(scapula,.018,-.031,0),[.765,1.461,-.209],[.779,.882,-.19],hook],.021,12)
      cable(g,rust,[add(elbow,.042,.087,0),[.902,1.192,-.231],[.914,1.006,.081],hook],.017)
    } else {
      brace(g,add(scapula,-.037,-.049,0),add(elbow,.053,-.039,.042),.027)
      cable(g,iron,[scapula,[-.634,1.457,.239],[-.87,1.312,.193],elbow],.019)
    }
    const hand=group(g,...wrist)
    if(!near) {
      reaching=hand
      hand.userData.dynamic=true
    }
    for(let i=0;i<4;i++) {
      const d=i-1.5
      const a=[.024*d,.013*d,0]
      const b=[.078*d, .024*d+.027*Math.cos(i),.267-.032*Math.abs(d)]
      const c=[.122*d,.028*d+.064,.413-.024*Math.abs(d)]
      const e=[.154*d+.037,.028*d-.057,.588-.035*Math.abs(d)]
      const tip=[.121*d+.093,-.332+.054*d,.601-.042*Math.abs(d)]
      if(near) {
        b[1]=-.139-.026*i
        c[1]=-.238-.023*i
        e[1]=-.344-.019*i
        tip[1]=-.469+.019*i
        tip[2]=.467-.053*Math.abs(d)
      }
      bone(hand,a,b,.034,[.003,.02,0],marrow)
      bone(hand,b,c,.024,[0,.009,.007])
      cable(hand,fibre,[add(a,0,.028,0),add(b,0,.038,.004),add(c,0,.029,0)],.01,7)
      loft(hand,cortex,[c,add(mix(c,e,.624),.011,.021,.012),e,add(mix(e,tip,.714),.01,0,.03),tip],
        [.025,.036,.032,.017,.012,.001],.923,8,11,.111)
      barb(hand,e,tip,.022,[.009,0,.041],marrow)
    }
    if(!near) {
      bone(hand,[.031,-.012,0],[.143,-.161,.106],.038,[.027,-.023,-.005],marrow)
      barb(hand,[.143,-.161,.106],[.232,-.167,.354],.039,[.044,-.038,.017])
    }
  }
  return reaching
}

function splitSkull(g) {
  const hinge=[.063,1.984,.718]
  for(const s of [-1,1]) {
    cable(g,vein,[[s*.211,2.094,.133],[s*.178,2.012,.449],[s*.124+.031,1.834,.587],
      [.091+s*.096,1.881,.789]],.023)
    cable(g,iron,[[.105+s*.119,2.103,.206],[s*.203,1.836,.351],[s*.106+.083,1.762,.604],
      [.062+s*.113,1.94,.731]],.014)
  }
  const head=group(g,...hinge)
  head.userData.dynamic=true
  // Only the cleft remains of the old face. Two long bony leaves meet
  // around a dark tissue seam. The inner surfaces bristle with keratin hooks.
  loft(head,vein,[[0,.066,-.117],[0,.035,.097],[0,-.094,.198],[0,-.302,.311]],
    [.038,.121,.137,.092,.049,.012],1.031,14,16,.163)
  for(const s of [-1,1]) {
    const length=s===1?.478:.397
    const path=[[s*.052,.089,-.166],[s*.101,.101,.024],[s*.119,.014,.207],
      [s*.106,-.136,.309],[s*.071,-.288,.394],[s*.028,-length,.431]]
    loft(head,cortex,path,[.008,.064,.099,.094,.072,.053,.032,.001],1.347,16,22,.111)
    // Longitudinal cracks follow the grain of the skull, with shell-like
    // laminae receding into the neck instead of a crest or brow line.
    for(let j=0;j<4;j++) {
      const q=path.map(([x,y,z],i)=>{
        const k=Math.sin(Math.PI*i/(path.length-1))
        return [x+s*k*(.044+.017*j),y+k*(.118-.023*j),z+k*(.022*j-.019)]
      })
      loft(head,j===1?marrow:cortex,q,[.002,.021,.029,.016,.002],.94,6,14,.146)
    }
    const lip=[[s*.012,.151,-.065],[s*.016,.161,.143],[s*.043,.018,.292],
      [s*.057,-.149,.378],[s*.041,-.331,.413],[s*.032,-length,.425]]
    loft(head,marrow,lip,[.009,.017,.027,.021,.011,.003],1,8,15)
    const line=new THREE.CatmullRomCurve3(lip.map(p=>new V(...p)))
    for(let j=0;j<12;j++) {
      const u=.292+j*.051+(s>0?.023:0)
      const p=line.getPoint(u).toArray()
      const h=.043+.036*Math.cos(5.41*j)**2
      barb(head,p,add(p,-s*h,-.039,.017),.012+.004*(j%2),[-s*.011,-.003,.034],j%4?cortex:marrow)
    }
    for(let j=0;j<3;j++) {
      const base=[s*.094,-.071-.034*j,.073+j*.054]
      const point=[s*(.081+.029*j),-.439+.051*j,.279+j*.041]
      loft(head,j===0?marrow:cortex,[base,add(base,s*.063,-.123,.07),point],
        [.025,.042,.024,.012,.001],.58,8,10,.162)
    }
    cable(head,fibre,[[s*.099,.024,-.084],[s*.16,-.069,.019],[s*.143,-.225,.177],[s*.079,-.309,.284]],.013)
    cable(head,vein,[[s*.069,-.073,.044],[s*.082,-.318,.197],[s*.04,-.418,.264]],.008)
  }
  return head
}

export function createPenitent() {
  const root=group(null)
  root.name='The Empty Procession'
  gait(root)
  const waist=group(root,0,1.079,-.219)
  waist.userData.dynamic=true
  const thorax=group(waist,0,-1.079,.219)
  cavity(thorax)
  harness(thorax)
  const reaching=arms(thorax)
  const head=splitSkull(thorax)
  function update(t) {
    const breath=Math.sin(1.32*t)+.196*Math.sin(2.64*t-.91)
    waist.rotation.x=-.017*breath
    waist.rotation.y=.019*Math.cos(.73*t)
    waist.position.y=1.079+.01*breath
    head.rotation.set(-.161+.041*Math.cos(1.32*t+.65),
      .305+.089*Math.sin(.71*t),-.242+.064*Math.sin(.51*t))
    reaching.rotation.x=.133+.073*Math.sin(1.32*t-.741)
    reaching.rotation.y=.141+.044*Math.sin(.781*t)
  }
  update(0)
  return {root,update}
}

export { loft, barb, gait, cavity, harness as remnant, arms as claws, splitSkull }
