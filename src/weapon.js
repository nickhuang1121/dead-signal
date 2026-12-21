import * as T from '../vendor/three.module.min.js'
import { M, V, ball, box, cyl, group, mesh, rng, rod, tube } from './kit.js'
import { crest, cut } from './armour.js'

const rightAngle = Math.PI / 2
const { black, iron, steel, leather } = M
const sides = [-1, 1]

// Weapon finishes are private to this casting. The exposed corners have
// worn through to steel, while the unmachined flats are rough and porous.
function finish(base, colour, metalness, roughness, depth) {
  const m = base.clone()
  m.color.setHex(colour)
  m.metalness = metalness
  m.roughness = roughness
  m.normalScale.setScalar(depth)
  return m
}
const cast = finish(steel, 0x434440, .68, .77, 1.09)
const char = finish(iron, 0x212222, .46, .87, .82)
const mill = finish(steel, 0x747572, .82, .54, .72)
const oxide = finish(M.rust, 0x593b2c, .51, .92, 1.18)
const scar = finish(steel, 0x998f7c, .76, .67, .84)
const scorched = finish(iron, 0x30302c, .54, .86, 1.06)
const bore = new T.MeshBasicMaterial({color:0x070606})

function slab(p, material, path, z, thickness, bevel=.006) {
  const part = cut(p,material,path,thickness,bevel)
  part.position.z = z
  return part
}

function rivet(p,x,y,z,r=.018,metal=steel) {
  cyl(p,black,r*1.24,r*1.24,.006,x,y,z,12).rotation.x=rightAngle
  cyl(p,metal,r*.91,r,.012,x,y,z+.007,8).rotation.x=rightAngle
  ball(p,metal,r*.9,r*.9,r*.41,x,y,z+.012,8)
}

// Broken, overlapping beads of cold weld. The bead height and pitch drift
// along each repair, leaving pockets of old oxide between individual passes.
function weld(p,points,size,seed) {
  const random=rng(seed)
  const path=new T.CatmullRomCurve3(points.map(q=>new V(...q)))
  tube(p,oxide,points,size*1.23,14,5)
  const step=size/path.getLength()
  for(let t=0;t<1;t+=step*(.7+random()*.64)){
    const v=path.getPointAt(t), tangent=path.getTangentAt(t)
    const h=size*(.83+.48*random())
    const bead=ball(p,random()<.2?iron:steel,h*.77,h*1.23,h*.65,v.x,v.y+(random()-.5)*size,v.z+size*.88,6)
    bead.rotation.z=Math.atan2(tangent.y,tangent.x)+.27+random()*.35
  }
}

// A few deep blade cuts interrupt the much finer scratches in the PBR maps.
function gouges(p,x,y,z,w,h,seed) {
  const random=rng(seed),bright=[],dark=[]
  for(let i=0;i<44;i++){
    const X=x+(random()-.5)*w,Y=y+(random()-.5)*h
    const dx=(random()-.36)*.054,dy=.003+random()**4*.038,k=.0006+random()*.0017
    bright.push(X,Y,z,X+k,Y-k,z,X+dx,Y+dy,z)
    dark.push(X,Y,z,X+dx,Y+dy,z,X-k,Y+k,z)
  }
  for(const [v,m] of [[bright,scar],[dark,black]]){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geometry.computeVertexNormals()
    mesh(p,geometry,m)
  }
}

function counterweight(p) {
  const plate=[[-.801,.082],[-.745,.124],[-.627,.124],[-.563,.088],[-.396,.071],
    [-.414,-.059],[-.565,-.064],[-.654,-.125],[-.757,-.201],[-.801,-.202]]
  slab(p,iron,plate,-.079,.158,.013)
  slab(p,char,[[-.817,.081],[-.783,.1],[-.776,-.201],[-.811,-.21]],-.097,.194,.009)
  // Leather buffer largely buried under the replacement cheek plates.
  slab(p,leather,[[-.786,.073],[-.766,.102],[-.745,-.189],[-.777,-.204]],-.098,.196,.004)
  for(const s of sides){
    const f=group(p)
    f.scale.z=s
    slab(f,cast,[[-.768,.072],[-.729,.104],[-.556,.069],[-.451,.052],[-.464,-.031],
      [-.6,-.053],[-.736,-.16],[-.76,-.16]],.085,.017,.005)
    slab(f,iron,[[-.732,.038],[-.645,.05],[-.567,.028],[-.698,-.052],[-.733,-.062]],.107,.003,.002)
    for(const [x,y] of [[-.739,.069],[-.729,-.117],[-.515,.016]])rivet(f,x,y,.108,.012,mill)
    weld(f,[[-.685,-.102,.101],[-.637,-.065,.102],[-.596,-.038,.104]],.005,32)
    const splint=box(f,steel,.039,.161,.019,-.59,.016,.104,.004)
    splint.rotation.z=.15
    gouges(f,-.69,.004,.114,.061,.095,441)
  }
}

// The obliterated inscription sits in the iron. Its offset dark and bright
// impressions only differ by the depth of the cut.
function inscription(p) {
  const canvas=document.createElement('canvas')
  canvas.width=512; canvas.height=80
  const c=canvas.getContext('2d'), random=rng(404)
  c.font='bold 46px Georgia, serif'
  c.textAlign='center'
  c.fillStyle='#100f0d'
  c.fillText('IN CINERE · VIGILAMUS',256,56,492)
  c.fillStyle='#b2a48c'
  c.fillText('IN CINERE · VIGILAMUS',256,53,492)
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<2600;j++) c.fillRect(random()*512,random()*80,1+random()**4*6,1+random()**2*4)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshStandardMaterial({map,alphaTest:.38,metalness:.42,roughness:.89})
  mesh(p,new T.PlaneGeometry(.256,.04),material,-.019,-.241,.148)
}

function oath(p) {
  const g=group(p,.158,.074,.193)
  g.rotation.z=-.04
  g.rotation.x=-.079
  const tear=[[-.024,.008],[.028,0],[.02,-.117],[.012,-.112],[.006,-.132],
    [.003,-.147],[-.009,-.129],[-.019,-.143],[-.026,-.096]]
  slab(g,M.parchment,tear,0,.003,0)
  const rand=rng(543)
  for(let i=0;i<9;i++)box(g,leather,.018+.021*rand(),.0025,.002,0,-.039-i*.009,.004)
  ball(g,M.red,.035,.033,.011,0,0,.009,12)
  ball(g,M.red,.028,.028,.008,-.003,.003,.017,9)
  box(g,oxide,.004,.041,.002,0,0,.025)
  box(g,oxide,.029,.004,.002,0,.004,.025)
}

function breech(p) {
  // The casing is biased to the visible side. Its two lower scallops
  // leave the gauntlets clear and the inner face clears the breastplate.
  const shell=[[-.497,.044],[-.434,.141],[-.343,.166],[-.242,.166],[-.19,.199],
    [.145,.199],[.246,.155],[.289,.118],[.285,-.058],[.221,-.084],[.17,-.148],
    [-.191,-.148],[-.254,-.082],[-.426,-.063],[-.497,-.017]]
  slab(p,iron,shell,-.103,.236,.012)
  const throat=[[-.23,-.097],[-.195,-.178],[-.146,-.339],[-.109,-.365],[.134,-.357],[.184,-.317],[.208,-.103]]
  slab(p,cast,throat,-.094,.212,.012)
  slab(p,iron,[[-.162,-.316],[.186,-.302],[.176,-.36],[.143,-.38],[-.134,-.381]],-.108,.231,.008)
  box(p,steel,.27,.031,.263,-.013,.216,.012,.007)
  for(const s of sides){
    const f=group(p)
    f.scale.z=s
    f.position.z=s===1?0:.046
    // Main block, patch over the fracture and exposed locking dogs.
    slab(f,cast,[[-.433,.048],[-.386,.119],[-.251,.125],[-.189,.176],
      [.165,.176],[.243,.124],[.238,-.058],[.161,-.117],[-.202,-.117],
      [-.271,-.053],[-.409,-.045]],.134,.027,.009)
    slab(f,iron,[[-.187,.116],[-.148,.151],[.118,.151],[.136,.116],
      [.127,-.076],[.077,-.119],[-.093,-.119],[-.172,-.074]],.17,.015,.005)
    // Raised foundry mark grown into the stepped casting.
    crest(f,-.019,.022,.188,.094,mill)
    for(const t of sides) {
      const x=t*.115-.019
      slab(f,steel,[[x-.009,.122],[x+.009,.119],[x+.006,-.067],[x-.005,-.085]],.186,.006,.002)
    }
    slab(f,steel,[[-.427,.027],[-.394,.084],[-.322,.108],[-.262,.097],
      [-.234,.051],[-.267,-.029],[-.379,-.027]],.164,.012,.004)
    slab(f,iron,[[-.362,.07],[-.282,.069],[-.288,.018],[-.366,.014]],.181,.004,.002)
    for(const x of [-.34,-.322,-.305])box(f,cast,.007,.041,.004,x,.042,.187).rotation.z=-.24
    for(const [x,y,r] of [[-.392,.034,.017],[-.264,.063,.014],[-.208,.117,.015],[-.211,-.068,.017],
      [.198,.117,.019],[.191,-.053,.019]])rivet(f,x,y,.177,r,mill)
    weld(f,[[-.254,.103,.173],[-.233,.068,.175],[-.24,.023,.175],[-.259,-.017,.175]],.007,113)
    weld(f,[[-.201,-.113,.164],[-.119,-.112,.163],[.03,-.115,.164],[.144,-.114,.163]],.0068,267)
    slab(f,iron,[[-.183,-.139],[.18,-.139],[.155,-.287],[-.142,-.289]],.118,.018,.005)
    slab(f,steel,[[-.179,-.159],[.17,-.159],[.166,-.194],[-.164,-.195]],.139,.011,.004)
    for(const x of [-.141,.134])rivet(f,x,-.177,.155,.012)
    for(const x of [-.111,.1])rivet(f,x,-.337,.133,.012)
    gouges(f,-.008,.027,.192,.216,.181,736)
    gouges(f,.002,-.246,.144,.214,.069,332)
    if(s>0){
      inscription(f)
      oath(f)
    }
  }
  // Old cast hinge and battered lifting loop. No optics or rail.
  cyl(p,iron,.041,.041,.266,-.313,.165,.014,12).rotation.x=rightAngle
  for(const s of sides){
    const cap=group(p,0,0,.014)
    cap.scale.z=s
    rivet(cap,-.312,.165,.133,.022,mill)
  }
  const lug=[[-.183,.207],[-.168,.254],[-.121,.272],[-.065,.269],[-.046,.221]]
  for(let i=1;i<lug.length;i++){
    const a=lug[i-1],b=lug[i]
    rod(p,steel,[...a,0],[...b,0],.015,7)
    ball(p,steel,.015,.015,.015,...b,0,8)
  }
}

// Axial profiles run from the breech out towards +X. The recessed bore and
// heat shield are hollow even when seen looking straight into the mouth.
function sleeve(p,mat,profile,sides=12){
  const pts=[...profile,profile[0]].map(([x,r])=>new T.Vector2(r,x))
  const g=new T.LatheGeometry(pts,sides,Math.PI/sides).toNonIndexed()
  g.computeVertexNormals()
  mesh(p,g,mat).rotation.z=-rightAngle
}

function shroud(p) {
  // Stamped slots cut right through the jacket, above the forward fist.
  const outline=[[.211,-.066],[.226,.135],[.26,.17],[.605,.16],
    [.685,.098],[.684,-.079],[.602,-.129],[.503,-.119],[.461,-.069]]
  const panel=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  for(let i=0;i<3;i++){
    const h=new T.Path(),x=.318+.094*i
    h.moveTo(x,.105)
    h.lineTo(x+.044,.105)
    h.lineTo(x+.062,.004)
    h.lineTo(x+.053,-.014)
    h.lineTo(x+.02,-.014)
    h.lineTo(x+.005,.003)
    h.closePath()
    panel.holes.push(h)
  }
  const g=new T.ExtrudeGeometry(panel,{depth:.028,bevelThickness:.005,bevelSize:.005,bevelSegments:1})
  for(const s of sides){
    const f=group(p)
    f.scale.z=s
    // More relief behind the forward guard for the supporting forearm.
    f.position.z=s<0?.039:0
    mesh(f,g,cast,0,0,.111)
    slab(f,steel,[[.216,.124],[.217,-.062],[.259,-.065],[.268,.146]],.144,.024,.005)
    for(const y of [.095,-.027])rivet(f,.241,y,.174,.015,mill)
    slab(f,iron,[[.574,.148],[.617,.133],[.666,.089],[.652,-.068],[.601,-.086]],.143,.022,.005)
    rivet(f,.612,.079,.171,.017,mill)
    rivet(f,.622,-.047,.171,.015,mill)
    rod(f,iron,[.282,-.043,.144],[.535,-.047,.144],.009,6)
    weld(f,[[.581,.119,.148],[.584,.068,.148],[.596,-.037,.148],[.598,-.076,.144]],.007,722)
    gouges(f,.426,.133,.145,.24,.016,770)
    gouges(f,.436,-.039,.145,.257,.015,44)
  }
  // The hot inner iron shows through the three apertures.
  cyl(p,char,.102,.116,.593,.48,.018,.008,16).rotation.z=rightAngle
  slab(p,iron,[[.216,.118],[.592,.112],[.661,.075],[.61,.149],[.26,.179]],-.082,.205,.006)
  box(p,steel,.287,.019,.174,.423,.169,.015,.004).rotation.z=-.039
  slab(p,black,[[.238,-.03],[.642,-.032],[.614,-.128],[.53,-.127],[.468,-.075],[.247,-.075]],-.079,.192,.006)
}

function cannon(p){
  shroud(p)
  // Heavy octagonal shoe, short black throat, soot-stained bell.
  sleeve(p,iron,[[.599,.108],[.603,.154],[.626,.178],[.699,.178],[.726,.155],[.726,.105]],8)
  sleeve(p,mill,[[.657,.159],[.664,.181],[.681,.181],[.686,.159]],8)
  sleeve(p,cast,[[.679,.106],[.687,.136],[.776,.148],[.897,.14],[.955,.123],[.955,.11]],16)
  sleeve(p,black,[[.74,.122],[.747,.15],[.77,.15],[.77,.121]],16)
  sleeve(p,iron,[[.81,.118],[.834,.156],[.882,.181],[1.083,.19],[1.114,.164],[1.114,.12]],10)
  sleeve(p,cast,[[.851,.153],[.864,.189],[.88,.2],[.955,.2],[.964,.193],[.97,.166]],10)
  sleeve(p,char,[[.963,.16],[.968,.193],[1.055,.198],[1.061,.184],[1.061,.162]],10)
  sleeve(p,scorched,[[1.043,.176],[1.051,.198],[1.097,.201],[1.119,.179],[1.119,.144],[1.098,.136]],10)
  sleeve(p,steel,[[1.049,.192],[1.051,.199],[1.062,.201],[1.065,.193]],10)
  sleeve(p,char,[[1.086,.112],[1.11,.148],[1.123,.142],[1.123,.113],[1.11,.104],[1.094,.105]],32)
  sleeve(p,black,[[.716,.107],[1.11,.106],[1.12,.112],[1.12,.103],[1.088,.1],[.716,.096]],32)
  cyl(p,bore,.098,.098,.002,.733,0,0,32).rotation.z=rightAngle
  const random=rng(7913)
  for(let j=0;j<10;j++){
    const face=group(p)
    face.rotation.x=Math.PI*j*.2
    if(j%2===0){
      box(face,iron,.139,.068,.021,.982,0,.186,.005)
      rivet(face,.935,0,.2,.015,mill)
    }else{
      rivet(face,.91,0,.191,.016,steel)
    }
    // Scraped, hammered lip and oxide in the heat-dark recesses.
    // Scattered patches of bare metal at the leading edge. Most of the
    // rim remains sooted over rather than forming a polished ring.
    for(let i=0;i<6;i++){
      const x=1.093-.027*random(),y=.088*(random()-.5)
      const size=.001+random()**3*.004
      const chip=ball(face,i%3?char:mill,size*1.8,size,.0014,x,y,.1892+(x-1.05)*.06,6)
      chip.rotation.z=random()*1.5
    }
    rod(face,black,[.761,0,.097],[1.09,-.01,.099],.003,5)
  }
  for(const s of sides){
    const f=group(p)
    f.scale.z=s
    rod(f,iron,[.681,-.086,.096],[.895,-.078,.112],.034,8)
    rod(f,steel,[.738,-.084,.102],[.778,-.082,.105],.037,8)
  }
}

function carry(p) {
  for (const [x,y] of [[-.675,-.098],[.516,-.106]]) {
    mesh(p,new T.TorusGeometry(.031,.008,5,12),steel,x,y,-.067);
    box(p,M.leather,.045,.061,.022,x,y-.049,-.067,.005);
    rivet(p,x,y-.047,-.052,.009,steel);
  }
  const path=new T.CatmullRomCurve3([
    [-.675,-.151,-.067],[-.589,-.31,-.091],[-.276,-.414,-.076],[.071,-.446,-.041],
    [.365,-.352,-.075],[.516,-.155,-.067]].map(v=>new V(...v)));
  const frames=path.computeFrenetFrames(32,false);
  const points=[],idx=[];
  for (let i=0;i<=32;i++){
    const point=path.getPointAt(i/32);
    const axis=new V(0,0,1).applyAxisAngle(frames.tangents[i],.48+.36*Math.sin(.28*i));
    const edge=new V().crossVectors(axis,frames.tangents[i]);
    for (const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]]) {
      const v=point.clone().addScaledVector(axis,a*.029).addScaledVector(edge,b*.005);
      points.push(v.x,v.y,v.z);
    }
    if(i) for(let j=0;j<4;j++) {
      const k=(i-1)*4+j,l=(i-1)*4+(j+1)%4;
      idx.push(k,k+4,l,l,k+4,l+4);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  mesh(p,g,M.leather);
}

function grips(p) {
  for (const x of [-.39, .35]) {
    const grip = group(p, x, -.16, 0);
    grip.rotation.z = x < 0 ? -.237 : .137;
    box(grip, M.iron, .088, .204, .091, 0, -.035, 0, .011);
    for (let j = 0; j < 5; j++)
      box(grip, M.leather, .092, .022, .093, 0, .024 - j * .03, 0, .009);
    box(grip, M.steel, .098, .031, .111, 0, -.128, 0, .007);
  }
  tube(p, M.iron, [[-.386, -.227, 0], [-.31, -.221, 0], [-.254, -.207, 0], [-.24, -.105, 0]], .011, 12);
  tube(p, M.steel, [[-.306, -.127, 0], [-.321, -.159, 0], [-.304, -.187, 0]], .009, 8);
}
export function buildWeapon(parent) {
  counterweight(parent)
  breech(parent)
  cannon(parent)
  carry(parent)
  grips(parent);
}
