import * as T from '../vendor/three.module.min.js'
import { M, box, cyl, group, mesh, ring, rod, tube } from './kit.js'
import { corrosion, festoon, impact, ogive, plate, point, profile, sconce, slit, stud, vigil } from './nave-parts.js'
import { censer, petition, reliquary, standard } from './nave-votive.js'

const { black, iron, steel, brass, rust, leather, warning, stone }=M
const pi=Math.PI
const deckSteel=steel.clone()
deckSteel.color.setHex(0x494d50)
deckSteel.roughness=.77
const glass=M.lamp.clone()
glass.emissive.setHex(0xb6511d)
glass.emissiveIntensity=.61

function seal(floor) {
  for(const [r,w,m] of [[.786,.067,black],[.768,.019,brass],[.647,.021,rust],[.597,.031,brass]]) {
    for(const a of [0,pi]) {
      mesh(floor,new T.RingGeometry(r-w,r,22,1,a-1.426,2.852),m,0,0,r>.778?.009:.011)
    }
  }
  for(let i=0;i<20;i++) {
    const ray=group(floor)
    ray.rotation.z=i*pi/10
    box(ray,i%5===0?brass:iron,.024,.087,.009,0,.697,.012)
  }
  profile(floor,brass,[[0,.805],[.071,.443],[.056,-.121],[.147,-.035],[0,-.86],
    [-.147,-.035],[-.056,-.121],[-.071,.443]],.008,0,0,.014)
  for(const s of [-1,1]) for(const j of [0,1]) {
    const a=.454-.081*j
    profile(floor,brass,[[s*.077,0],[s*.077,.064],[s*a,.064],[s*(a-.078),0]],.01,0,.161-j*.113,.014)
  }
}

// Plates meet at the 2.4 m pressure seals. Drainage channels and grilles
// cut across the room in lanes, perpendicular to adjacent service areas.
function pressureDeck(p,kind) {
  const face=group(p)
  face.rotation.x=-pi/2
  box(face,black,2.401,2.401,.281,0,0,-.223)
  plate(face,iron,2.354,2.354,.095,0,0,-.073,.126)
  const grate=kind==='grate'
  const wide=kind==='seal'
  const w=wide?2.18:1.813
  plate(face,black,w+.087,2.209,.071,0,0,-.054,.166)
  if(grate) {
    for(let i=-7;i<=7;i++)
      box(face,i%4===0?steel:deckSteel,1.711,.073,.032,0,i*.131,-.018)
    for(let j=-2;j<=2;j++) box(face,iron,.04,2.042,.046,j*.376,0,-.021)
    for(const s of [-1,1]) box(face,steel,.139,2.012,.054,s*.834,0,-.024)
  } else {
    plate(face,kind==='plate'?steel:deckSteel,w,2.115,.051,0,0,-.027,.136)
    if(wide) seal(face)
    else {
      for(const s of [-1,1]) {
        box(face,iron,1.573,.021,.011,0,.734*s,-.002)
        box(face,black,.039,.319,.014,.732*s,-.022,-.001)
        box(face,iron,.037,.148,.021,.732*s,-.019,-.003)
      }
      if(kind==='shrapnel') {
        corrosion(face,0,0,.006,w-.055,2.089)
        impact(face,-.287,.174,.011,.48,8176)
        impact(face,.017,-.085,.012,.219,5491)
      }
    }
  }
  for(const s of [-1,1]) {
    if(!wide) {
      box(face,black,.157,2.172,.013,s*1.059,0,-.025)
      box(face,steel,.056,2.118,.039,s*1.029,0,-.012)
      box(face,grate?rust:iron,.027,2.097,.039,s*1.123,0,-.011)
      for(const t of [-1,1]) box(face,iron,.213,.116,.041,s*1.056,t*.551,-.011)
    }
    for(const t of [-1,1]) {
      stud(face,black,(w*.5-.133)*s,t*.916,-.005,.064,.019)
      stud(face,steel,(w*.5-.133)*s,t*.916,.007,.037,.009)
    }
  }
}

function wreckage(p,d,type) {
  const rnd=d.random
  if(type==='steam') {
    const heel=group(p,0,0,-.85)
    heel.rotation.z=pi/2
    cyl(heel,iron,.117,.117,1.94,0,0,0,9)
    for(const j of [-1,1]) cyl(heel,rust,.151,.151,.193,0,.71*j,0,9)
    tube(p,leather,[[-.73,.019,-1.19],[-.465,.119,-.81],[-.036,.061,-.49],[.738,.051,-.607],[1.011,.018,-1.182]],.041,15,5)
    return
  }
  for(let i=0;i<(type==='brass'?12:8);i++) {
    const x=1.83*rnd()-.917, z=-.342-.744*rnd()
    const item=group(p,x,.022,z)
    item.rotation.y=rnd()*pi*2
    if(type==='brass') {
      cyl(item,brass,.019,.022,.112,0,.002,0,6).rotation.x=pi/2
      cyl(item,black,.015,.016,.009,0,.002,.056,5).rotation.x=pi/2
    } else if(type==='paper') {
      box(item,M.parchment,.134,.005,.199)
      for(let j=-2;j<=2;j++) box(item,leather,.091,.004,.006,0,.004,j*.023)
    } else {
      const r=.037+rnd()**2*.166
      const fragment=cyl(item,i%3?stone:rust,.59*r,r,.452*r,0,.052*r,0,4)
      fragment.rotation.z=rnd()*.312
      fragment.scale.x*=1.54
    }
  }
}

// The cutaway always leaves a mechanical sill to describe the hull.
function sill(p) {
  box(p,iron,2.397,.793,1.06,0,-.168,-.36)
  box(p,black,2.39,.271,.817,0,.164,-.364)
  box(p,steel,2.365,.101,.134,0,.258,.065)
  box(p,brass,2.359,.021,.028,0,.291,.126)
  for(const s of [-1,1]) {
    rod(p,s>0?rust:iron,[-1.2,.282,-.388+s*.129],[1.2,.282,-.388+s*.129],.116,8)
    box(p,iron,.139,.148,.783,.934*s,.346,-.289)
    cyl(p,steel,.048,.048,.033,.934*s,.432,-.126,6)
  }
}

function feedBank(p,d) {
  // The pressurised tunnel leaves its service trough exposed at the cutaway.
  box(p,black,2.392,.936,.541,0,.751,-.412)
  for(let j=0;j<3;j++) {
    const y=.529+j*.217
    rod(p,[rust,iron,steel][j],[-1.2,y,-.061],[1.2,y,-.061],.098,8)
    for(const x of [-.986,.737]) rod(p,j===1?brass:iron,[x-.053,y,-.061],[x+.053,y,-.061],.124,8)
  }
  plate(p,iron,2.392,.181,.833,0,1.153,-.329,.061)
  plate(p,steel,2.283,.064,.71,0,1.263,-.319,.031)
  for(const x of [-.836,.836]) {
    box(p,steel,.091,.868,.089,x,.772,.068)
    stud(p,brass,x,1.165,.113,.044)
  }
  box(p,iron,.763,.127,.277,0,1.299,-.249)
  box(p,warning,.496,.064,.113,0,1.369,-.224)
  for(const x of [-.173,.173]) box(p,black,.053,.068,.218,x,1.39,-.224)
  d.alerts.push(point(p,0,1.436,-.226))
  tube(p,black,[[-1.18,.482,.106],[-.843,.244,.168],[-.117,.067,.499],
    [.342,.068,.426],[.949,.226,.177],[1.182,.641,-.041]],.044,14,6)
}

function pressureStop(p) {
  const face=group(p,0,.012,1.044)
  face.rotation.x=-pi/2
  box(face,black,2.395,.277,.016,0,0,0)
  for(const s of [-1,1]) box(face,steel,2.395,.043,.021,0,s*.124,.006)
  for(let j=-5;j<=5;j++) {
    const x=j*.212
    profile(face,j%4?brass:rust,[[x-.113,-.087],[x-.012,-.087],[x+.107,.087],[x+.002,.087]],.008,0,0,.014)
  }
}

function arch(p) {
  box(p,iron,2.404,5.18,.579,0,2.515,-.819)
  box(p,black,1.849,4.121,.12,0,2.372,-.488)
  for(const s of [-1,1]) {
    const x=s*1.038
    box(p,steel,.336,4.933,.501,x,2.57,-.35)
    cyl(p,iron,.092,.092,3.813,x,2.514,-.061,8)
    cyl(p,brass,.032,.032,2.211,s*.883,1.659,-.081,6)
    box(p,iron,.352,.377,.638,x,.549,-.184)
    box(p,steel,.367,.076,.636,x,.766,-.165)
    box(p,steel,.379,.194,.706,x,2.698,-.155)
    box(p,brass,.377,.052,.706,x,2.579,-.14)
    box(p,iron,.395,.21,.701,x,4.631,-.144)
    stud(p,brass,x,2.695,.198,.051,.057)
  }
  ogive(p,steel,0,2.73,-.24,.817,1.321,.319,.534,7)
  ogive(p,iron,0,2.73,.014,.866,1.388,.201,.171,7)
  ogive(p,brass,0,2.73,.113,.916,1.449,.041,.051,7)
  box(p,iron,2.402,.476,.623,0,4.874,-.407)
  plate(p,steel,.29,.553,.298,0,4.313,.092,.128)
  stud(p,brass,0,4.319,.244,.078,.06)
  for(const j of [-1,1]) rod(p,j>0?rust:steel,[-1.202,4.875+j*.136,-.022],[1.202,4.875+j*.136,-.022],.112,9)
  // The tactical view cuts through the return ducts above the masonry.
  // A matching flange at both ends keeps neighbouring bays continuous.
  box(p,black,2.395,.122,.914,0,5.109,-.623)
  for (const s of [-1,1]) {
    const z=-.61+s*.168
    rod(p,s<0?iron:steel,[-1.2,5.169,z],[1.2,5.169,z],.119,8)
    box(p,iron,2.377,.109,.068,0,5.209,-.611+s*.424)
    box(p,iron,.219,.143,.898,s*.907,5.227,-.619)
    box(p,steel,.093,.043,.905,s*.907,5.292,-.619)
  }
  for(let j=-2;j<=2;j++) box(p,black,.069,.034,.816,.276*j,5.274,-.621)
}

function rose(p,d) {
  for (const j of [-1,0,1]) {
    const y=2.593-.206*Math.abs(j)
    slit(p,brass,.469*j,y,-.379,.434,y-.731,.092)
    slit(p,glass,.469*j,y,-.292,.349,y-.806,.102)
    box(p,iron,.036,y-.78,.084,.469*j,(y+.78)*.5,-.212)
  }
  for(const h of [1.139,1.775,2.27]) box(p,iron,1.566,.067,.067,0,h,-.196)
  for(const [r,m] of [[.533,iron],[.475,brass],[.166,iron]]) ring(p,m,r,.039,0,2.97,-.102,24)
  cyl(p,glass,.47,.47,.063,0,2.97,-.192,24).rotation.x=pi/2
  for(let i=0;i<8;i++) {
    const blade=group(p,0,2.97,-.126)
    blade.rotation.z=pi*i/4
    box(blade,iron,.033,.398,.047,0,.302,0)
  }
  d.lamps.push(point(p,0,2.977,-.081))
  box(p,stone,1.642,.338,.723,0,.531,-.156)
  box(p,brass,1.728,.046,.83,0,.708,-.147)
  censer(p,d,-.312,.734,-.063)
  vigil(p,d,.459,.734,-.057,4)
}

function induction(p,d) {
  const wheel=group(p,0,1.746,-.204)
  ring(wheel,iron,.754,.106,0,0,0,27)
  ring(wheel,brass,.687,.033,0,0,.087,27)
  for(let i=0;i<12;i++) {
    const rib=group(wheel)
    rib.rotation.z=i*pi/6
    profile(rib,steel,[[-.081,.176],[-.09,.587],[.151,.681],[.071,.213]],.048).rotation.y=.51
    stud(rib,steel,0,.784,.103,.041,.066)
    if(i%2===0) box(rib,iron,.046,.66,.065,0,.425,.101)
  }
  ring(wheel,steel,.332,.021,0,0,.126,24)
  cyl(wheel,iron,.183,.243,.21,0,0,.098,9).rotation.x=pi/2
  stud(wheel,rust,0,0,.221,.119,.079)
  for(const s of [-1,1]) {
    tube(p,rust,[[s*.767,.258,-.198],[s*.706,.674,-.115],[s*.63,.833,-.069],[s*.376,1.043,-.23]],.081,9,7)
    tube(p,black,[[s*.62,.251,-.055],[s*.46,.546,-.079],[s*.13,.713,-.163],[s*.251,1.019,-.248]],.044,10,6)
  }
  sconce(p,d,0,3.319,-.104,.88,true)
}

function niche(p,d,kind) {
  arch(p)
  if(kind==='saint') {
    const statue=group(p,0,.243,-.489)
    statue.scale.set(.955,.941,.73)
    reliquary(statue,d)
    vigil(p,d,.479,.301,.059,2)
  } else if(kind==='standard') {
    standard(p,d,0,3.644,-.16,1.039,3.119)
    box(p,steel,1.628,.297,.667,0,.505,-.224)
    box(p,brass,1.671,.035,.72,0,.662,-.202)
    vigil(p,d,.239,.681,-.006,4)
    vigil(p,d,-.532,.681,.051,2)
    petition(p,-.269,.568,.171,-.185)
  } else if(kind==='rose') rose(p,d)
  else if(kind==='wheel') induction(p,d)
  else {
    for(let j=-2;j<=2;j++) {
      const h=3.329-.344*Math.abs(j),x=.323*j
      cyl(p,j%2?steel:iron,.132,.132,h,x,.369+h/2,-.255,8)
      for(const y of [1,2.35]) cyl(p,j%2?iron:rust,.153,.153,.127,x,y-.094*j,-.254,8)
    }
    festoon(p,-.79,2.686,.837,2.903,-.018,1.41,.051)
    festoon(p,-.79,2.686,.837,3.11,-.091,1.01,.038)
    if(kind==='pipes') sconce(p,d,0,1.614,.149,1.04,true)
    else {
      for(let j=-1;j<=1;j++) {
        const panel=group(p,j*.488,0,-.012)
        panel.rotation.z=j*.021
        plate(panel,iron,.46,1.699,.209,0,1.239,0)
        plate(panel,steel,.383,1.546,.036,0,1.239,.102)
        for(let i=0;i<5;i++) box(panel,black,.261,.031,.016,0,1.834-i*.067,.124)
        box(panel,brass,.052,.204,.052,.073,1.158,.139)
      }
      petition(p,.097,1.489,.159,.293)
    }
  }
  if(kind!=='rose') sconce(p,d,.998,1.827,.182,1.019)
}

// Oriented toward the interior: +Z points into the current cell.
export function architecture(kind,p,d) {
  if(['plate','grate','steel','seal','shrapnel'].includes(kind)) pressureDeck(p,kind)
  else if(['brass','paper','rubble','steam'].includes(kind)) wreckage(p,d,kind)
  else if(kind==='sill') sill(p)
  else if(kind==='feed') feedBank(p,d)
  else if(kind==='threshold') pressureStop(p)
  else niche(p,d,kind)
}
