import { M, V, ball, box, cyl, group, rod, tube } from './kit.js'
import { forge, cut, crest, stud } from './armour.js'
import { buildWeapon } from './weapon.js'
import { cuirass, pauldron, greatHelm, ivory, pewter, course, mail, rivets, flute } from './plate.js'
import { reliquary } from './furnace.js'
import { vestments } from './vestments.js'

const { black, iron, steel, brass, leather } = M
const plate=steel.clone()
plate.color.setHex(0x424644)
plate.roughness=.72
const half=Math.PI/2
const signs=[-1,1]

// Keep the axes through the ankle, patella, hip, elbow and wrist. Each
// sliding plate is measured along the bone underneath it.
function axis(parent,a,b,span=1){
  const g=group(parent,...a.toArray())
  const d=b.clone().sub(a)
  g.scale.y=d.length()/span
  g.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
  return g
}
function heel(p) {
  forge(p,black,[[.004,.128,.224,.06],[.021,.143,.233,.06],[.071,.141,.229,.06],[.094,.136,.214,.059]],.42,16)
  forge(p,leather,[[.061,.142,.226,.059],[.081,.145,.231,.059],[.138,.136,.223,.058],[.18,.121,.17,.026],[.236,.117,.118,-.019]],.58,16)
  // Pointed, overlapping sabatons.
  for(let j=0;j<5;j++){
    const v=group(p,0,.109+.027*j,.219-.054*j)
    v.rotation.x=.14+j*.091
    const w=.134-.003*j
    forge(v,j%2?plate:steel,[[-.031,w,.078,0,j?0:.048],[.002,w+.003,.087,0,j?0:.037],[.038,w-.014,.074],[.052,w-.036,.047]],.67,16)
    course(v,j?pewter:brass,[[-.006,w+.006,.088,0,j?0:.044],[.002,w+.007,.089,0,j?0:.04]])
    for(const s of signs)stud(v,.1*s,.008,.06,.008)
  }
  for(const h of [.161,.219])course(p,leather,[[h,.129,.141,-.022],[h+.026,.13,.149,-.02]])
}

// A single spun cop protects the elbow or patella. The wing shielding
// the inner joint has a folded point and is buckled through its returns.
function cop(p,s,bright=false) {
  ball(p,iron,.145,.141,.142)
  const wing=group(p,.123*s,0,-.021)
  wing.rotation.y=s*half
  const outline=[[-.12,.03],[-.108,.083],[-.063,.077],[-.023,.132],[.091,.074],[.121,-.016],[.084,-.067],[-.01,-.113],[-.063,-.066],[-.109,-.059]]
  cut(wing,steel,outline,.021,.006)
  cut(wing,plate,outline.map(([x,y])=>[x*.87,y*.86]),.028,.004)
  stud(wing,0,0,.036,.017,brass)
  const bend=a=>.051*Math.max(Math.cos(a),0)**8
  course(p,bright?ivory:steel,[[-.11,.122,.108,0,.022],[-.092,.138,.134,0,.036],[-.012,.151,.169,0,.052],[.041,.15,.161,0,.044],[.092,.138,.128,0,.023],[.112,.121,.117]],(a,j)=>bend(a)*(j*.4-1))
  for(const t of signs){
    course(p,brass,[[.099*t,.138,.129,0,.027],[.109*t,.132,.125,0,.021]].sort((a,b)=>a[0]-b[0]),a=>bend(a)*t)
    tube(p,pewter,[[.005*t,.136,.16],[.021*t,.071,.202],[.032*t,.001,.214],[.026*t,-.066,.206],[.005*t,-.14,.16]],.005,10,5)
    for(let i=0;i<3;i++)stud(p,t*(.094+.017*i),.033-.033*i,.135-.019*i,.008,brass)
  }
}

function leg(root,s){
  const forward=s<0
  const ankle=new V(forward?-.37:.34,.178,forward?.16:-.12)
  const knee=new V(forward?-.321:.284,forward?.789:.811,forward?.295:-.041)
  const hip=new V(.181*s,1.448,forward?.054:-.056)
  const boot=group(root,ankle.x,0,ankle.z)
  boot.rotation.y=forward?-.39:.238
  heel(boot)
  const shin=axis(root,ankle,knee,.62)
  shin.rotateY(forward?-.197:.135)
  forge(shin,leather,[[0,.108,.121],[.141,.097,.114],[.38,.14,.156],[.621,.11,.106]])
  const arch=a=>.052*Math.sin(a)**2-.055*Math.max(0,Math.cos(a))**6
  course(shin,steel,[[.046,.129,.143,0,.035],[.084,.115,.13,0,.034],[.176,.102,.122,0,.038],
    [.324,.137,.15,-.009,.047],[.416,.15,.166,-.014,.043],[.494,.14,.144,0,.038],[.521,.131,.142,0,.03]],(a,i)=>arch(a)*(1-i/5))
  course(shin,brass,[[.042,.129,.143,0,.035],[.051,.131,.146,0,.036],[.059,.129,.142,0,.035]],arch)
  flute(shin,pewter,[[0,.015,.18,.002,.002],[0,.103,.168,.013,.006],[0,.165,.158,.009,.009],[0,.31,.19,.011,.009],[0,.41,.195,.011,.008],[0,.514,.181,.002,.002]])
  for(const t of signs){
    for(let j=0;j<2;j++){
      const w=.044+.026*j
      tube(shin,j===0?plate:pewter,[[.01*t,.055,.169],[w*.71*t,.175,.145-.024*j],[w*1.31*t,.365,.148-.024*j],[w*1.61*t,.463,.132-.031*j],[w*1.44*t,.496,.124-.033*j]],.005,11,5)
    }
  }
  for(const [y,r] of [[.151,.111],[.393,.154]]){
    course(shin,leather,[[y,r,r+.014,-.017],[y+.03,r+.003,r+.015,-.019]])
    const clasp=group(shin,r*s,y+.016,-.026)
    clasp.rotation.y=half*s
    box(clasp,brass,.056,.046,.016,0,0,0,.005)
    box(clasp,leather,.035,.026,.009,0,0,.009,.003)
  }
  mail(shin,.566,.123,.124,4,18,1.54)
  const guard=group(root,...knee.toArray())
  guard.rotation.y=forward?-.143:.27
  cop(guard,s,forward)
  const femur=axis(root,knee,hip,.66)
  cyl(femur,black,.152,.119,.654,0,.326,0)
  mail(femur,.184,.124,.124,5,19)
  for(let j=0;j<3;j++){
    const y=.136+j*.05
    course(femur,plate,[[y,.144,.158,0,.02],[y+.022,.154,.163,0,.019],[y+.077,.144,.151,0,.017]],a=>-.029*Math.cos(a))
    course(femur,pewter,[[y,.15,.165,0,.02],[y+.009,.151,.166,0,.019]],a=>-.029*Math.cos(a))
  }
  course(femur,steel,[[.233,.15,.165,0,.025],[.269,.16,.171,0,.028],[.42,.171,.183,0,.024],[.539,.179,.184,0,.02],[.625,.153,.155]])
  for(const t of signs){
    tube(femur,pewter,[[t*.017,.239,.19],[t*.064,.32,.171],[t*.091,.451,.16],[t*.114,.573,.12]],.006,9,5)
  }
  for(const y of [.351,.528])course(femur,leather,[[y,.178,.18],[y+.029,.177,.186]])
  return { boot, shin, guard, femur, hip, knee }
}
function harness(root){
  forge(root,black,[[1.277,.206,.138],[1.399,.303,.224],[1.526,.309,.208],[1.727,.254,.186]],.76)
  course(root,leather,[[1.469,.328,.223],[1.489,.339,.237],[1.599,.313,.227],[1.61,.308,.221]])
  rivets(root,.331,.239,1.507,13)
  const buckle=group(root,0,1.553,.25)
  cut(buckle,brass,[[-.097,.041],[0,.072],[.097,.041],[.097,-.047],[0,-.08],[-.097,-.047]],.012)
  cut(buckle,plate,[[-.086,.032],[0,.062],[.086,.032],[.086,-.037],[0,-.067],[-.086,-.037]],.017)
  crest(buckle,0,0,.022,.044)
  for(const s of signs){
    const tasset=group(root,s*.264,1.413,.046)
    tasset.rotation.set(-.12,.641*s,.204*s)
    const sweep=a=>-.047*Math.max(0,Math.cos(a))**5+.01*Math.sin(a)
    for(let j=0;j<5;j++){
      const y=.039-.071*j, w=.146+.004*j,d=.177-j*.012
      course(tasset,j%2?plate:steel,[[y,w,d],[y+.067,w+.004,d+.013],[y+.099,w-.007,d+.008]],sweep)
      course(tasset,j===4?brass:pewter,[[y,w+.005,d+.004],[y+.009,w+.005,d+.009]],sweep)
      rivets(tasset,w+.002,d+.006,y+.029,5,sweep)
    }
    for(const x of [-.064,.064]){
      box(tasset,leather,.041,.122,.019,x,.077,.159,.006)
      stud(tasset,x,.047,.172,.009)
    }
  }
}

function gauntlet(gun,s,grip){
  const palm=group(gun,...grip.toArray())
  palm.rotation.z=s<0?-.225:.135
  ball(palm,black,.111,.106,.093)
  box(palm,leather,.106,.177,.131,s*.061,0,.017,.022)
  box(palm,plate,.088,.142,.104,s*.084,.007,.031,.019)
  for(let i=0;i<4;i++){
    const digit=group(palm,0,.059-i*.044,.064)
    digit.rotation.z=(i-2)*.047
    const len=(i===3?.86:1)
    box(digit,leather,.166*len,.041,.051,0,0,0,.011)
    for(let j=0;j<3;j++){
      const knuckle=group(digit,s*(.069-.057*j)*len,0,.014-Math.abs(j-1)*.013)
      knuckle.rotation.y=(1-j)*s*.37
      box(knuckle,j===1?iron:plate,.051*len,.041,.044,0,0,0,.008)
      if(!j)stud(knuckle,0,0,.023,.006)
    }
  }
  rod(palm,leather,[.047*s,.052,-.061],[-.054*s,.075,-.067],.035,10)
}
function arms(body) {
  const rig=group(body)
  rig.userData.dynamic=true
  const gun=group(rig,.084,1.796,.547)
  gun.rotation.set(-.052,-.21,-.398,'YXZ')
  gun.scale.setScalar(.89)
  buildWeapon(gun)
  for(const s of signs){
    const grip=new V(s<0?-.39:.35,-.177,0)
    const palm=grip.clone().multiplyScalar(.89).applyQuaternion(gun.quaternion).add(gun.position)
    const elbow=new V(s<0?-.568:.574,s<0?1.732:1.7,s<0?-.008:.184)
    const arm=axis(rig,elbow,new V(.451*s,2.296,.006),.59)
    cyl(arm,black,.142,.106,.578,0,.29,0,14)
    mail(arm,.231,.135,.139,8,19,1.45)
    course(arm,plate,[[.201,.148,.149],[.262,.152,.16],[.341,.139,.153],[.408,.135,.144]])
    course(arm,brass,[[.201,.15,.151],[.211,.149,.154]])
    rivets(arm,.154,.161,.251,8)
    const hinge=group(rig,...elbow.toArray())
    hinge.rotation.y=half*s
    hinge.scale.setScalar(.91)
    cop(hinge,s,false)
    const bracer=axis(rig,elbow,palm,.58)
    cyl(bracer,leather,.086,.117,.526,0,.274,0)
    course(bracer,steel,[[.073,.143,.14],[.132,.15,.158],[.219,.141,.139],[.343,.111,.109],[.402,.101,.098]])
    for(let i=0;i<9;i++){
      const flute=group(bracer)
      flute.rotation.y=i*Math.PI*2/9
      tube(flute,i%3?plate:pewter,[[0,.09,.142],[0,.149,.16],[0,.246,.137],[0,.351,.108],[0,.392,.099]],.006,8,5)
      stud(flute,0,.169,.158,.008)
    }
    for(let i=0;i<3;i++){
      const y=.342+.041*i
      course(bracer,i%2?iron:plate,[[y,.119,.123],[y+.021,.113,.111],[y+.063,.109,.103]])
      course(bracer,brass,[[y,.122,.126],[y+.009,.12,.122]])
    }
    gauntlet(gun,s,grip)
  }
  return rig
}

export function createSoldier(){
  const root=group(null)
  root.name='VII / Warden of the Severed Halo'
  for(const s of signs)leg(root,s)
  harness(root)
  const {cape,tabard}=vestments(root)
  const body=group(root)
  body.userData.dynamic=true
  cuirass(body)
  reliquary(body)
  for(const s of signs)pauldron(body,s)
  const head=greatHelm(body),weapon=arms(body)
  function update(t){
    const breath=Math.sin(t*1.54)+.19*Math.sin(t*3.08)
    body.position.y=.008*breath
    body.position.z=-.038
    body.rotation.set(.034+.003*breath,-.093+.012*Math.sin(.741*t),-.012,'YXZ')
    head.rotation.y=.29+.042*Math.sin(.65*t)
    head.rotation.x=.027-.008*breath
    weapon.position.y=-.004*breath
    weapon.rotation.z=.005*Math.sin(t*1.54-.7)
    tabard.rotation.x=.017*Math.sin(t*1.3)
    cape.rotation.y=.036*Math.sin(t*.72)
    cape.rotation.x=.012*Math.sin(t*1.14)
  }
  update(0)
  return {root,update}
}

// The tactical rig pivots the same plate castings about the hip and knee.
export { leg, harness, cop, gauntlet }

