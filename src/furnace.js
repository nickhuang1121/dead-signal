import { M, group, V, cyl, rod, ring, tube, box } from './kit.js'
import { cut, forge, chain, conduit } from './armour.js'

const { black, iron, steel, silver, brass, leather } = M
const sides = [-1, 1]
const tau = Math.PI * 2

// Turned ironwork. The profiles describe both the rolled lip and the
// shallow lip shadow, so the fittings keep their silhouette in side view.
function turn(p, material, rings, n = 16) {
  return forge(p, material, rings.map(([y, r]) => [y, r, r]), 1, n)
}

function die(p, mat, outline, z, depth = .005) {
  const stamp = cut(p, mat, outline, depth, 0)
  stamp.position.z = z
}

function arch(p, m, w, h, z) {
  die(p, m, [[-w, 0], [-w, h - w*1.65], [-w*.88, h-w*.99],
    [-w*.57, h-w*.51], [0, h], [w*.57, h-w*.51],
    [w*.88, h-w*.99], [w, h-w*1.65], [w, 0]], z)
}

function radial(p, a, r) {
  const g = group(p, r*Math.sin(a), 0, r*Math.cos(a))
  g.rotation.y = a
  return g
}

function rivet(p, y, z, r = .009, mat = steel) {
  cyl(p, mat, r, r*1.16, .009, 0, y, z, 6).rotation.x = Math.PI/2
}

function shrine(p) {
  // A hooded pilgrim in repoussé beneath the centre lancet.
  const niche = group(p, 0, -.187, .195)
  arch(niche, iron, .115, .445, -.034)
  arch(niche, brass, .102, .43, -.028)
  arch(niche, steel, .094, .421, -.021)
  arch(niche, black, .083, .406, -.014)
  ring(niche, brass, .058, .006, 0, .297, .001, 18)
  die(niche, brass, [[0,.343],[-.035,.295],[-.041,.257],[-.027,.193],
    [-.047,.053],[0,.027],[.047,.053],[.027,.193],[.041,.257],[.035,.295]], .005)
  die(niche, iron, [[0,.318],[-.021,.285],[0,.248],[.021,.285]], .011)
  for (const s of sides) {
    const rib = group(niche, s*.098, 0, 0)
    cyl(rib, steel, .011, .013, .282, 0, .14, 0, 6)
    for (const y of [.025,.254]) cyl(rib, brass, .018, .018, .029, 0, y, 0, 8)
    die(niche, steel, [[s*.023,.249],[s*.066,.223],[s*.073,.123],[s*.049,.067],
      [s*.021,.087],[s*.011,.176]], .011)
    rod(niche, brass, [s*.061,.216,.018], [0,.165,.029], .013, 6, .009)
    rod(niche, brass, [s*.031,.159,.018], [s*.048,.052,.018], .004, 5)
  }
  die(niche, silver, [[0,.249],[-.013,.21],[-.008,.195],[0,.046],
    [.008,.195],[.013,.21]], .031)
  box(niche, silver, .061,.008,.006, 0,.17,.036)
  box(niche, brass, .252, .016, .073, 0, .004, -.012)
}

function chimney(p, s) {
  const stack = group(p, s*.274, 0, -.054)
  turn(stack, iron, [[-.314,.044],[-.274,.078],[-.21,.087],
    [.29,.084],[.371,.069],[.407,.058],[.457,.056]], 14)
  // Stays for the furnace's side reservoirs and the belted sleeve below.
  for (const y of [-.207,.202,.348]) {
    cyl(stack, y < 0 ? leather : steel, .096,.096,.046,0,y,0,12)
    cyl(stack, brass,.097,.097,.008,0,y+.019,0,12)
    rod(stack, iron, [0,y,0], [-s*.153,y,.062],.037,8)
  }
  for (let k=-2;k<=2;k++) {
    const flue = radial(stack, k*.644, .086)
    arch(group(flue,0,-.146,0),k===0?brass:steel,.024,.298,-.005)
    arch(group(flue,0,-.131,0),black,.016,.267,.001)
    for (const y of [-.211,.199]) rivet(flue,y,.012,.008)
  }
  // Recessed louvers, a flared rain cap, and a short hammered finial.
  const cap = group(stack, 0, .394, 0)
  cap.scale.y = s > 0 ? 1 : .716
  turn(cap, steel, [[-.019,.064],[.007,.091],[.019,.092],[.024,.071],
    [.154,.068],[.161,.087],[.173,.087],[.187,.069],[.213,.05],[.228,.028]], 12)
  for (let i=0;i<10;i++) {
    const vent = radial(cap, i*tau/10, .067)
    arch(group(vent,0,.031,0),brass,.018,.114,-.002)
    arch(group(vent,0,.04,0),black,.013,.096,.004)
  }
  for (const y of [.008,.166]) cyl(cap,brass,.093,.093,.009,0,y,0,12)
  turn(cap, iron, [[.219,.031],[.237,.021],[.253,.035],[.265,.033],[.341,.001]], 8)
  cyl(cap, brass,.027,.028,.012,0,.24,0,8)
  // Both corrugated returns terminate behind the fixed neck cowl, leaving
  // the mask clear to rotate above the sockets.
  rod(stack,steel,[0,.37,0],[0,.367,-.098],.039,10)
  rod(stack,brass,[0,.367,-.086],[0,.367,-.105],.042,10)
  conduit(p,[new V(s*.274,.367,-.151),new V(s*.265,.379,-.193),
    new V(s*.209,.365,-.231),new V(s*.166,.33,-.229)],.029)
  rod(p,steel,[s*.174,.336,-.229],[s*.105,.287,-.242],.037,10)
  rod(p,brass,[s*.153,.323,-.233],[s*.139,.311,-.236],.042,10)
  tube(stack,black,[[0,-.264,0],[s*.068,-.354,.022],[s*.079,-.427,-.102],
    [s*.032,-.47,-.216],[-.025*s,-.386,-.33]],.031,13,8)
  for (let i=0;i<3;i++) cyl(stack, i===1?black:brass,.049,.049,.016,0,-.319+i*.018,0,10)
  tube(stack, brass, [[s*.059,.287,.003],[s*.112,.242,.048],[s*.11,-.144,.07],
    [s*.073,-.181,.075],[-s*.098,-.191,.139]],.013,13,6)
  for (const y of [-.095,.126]) rod(stack,iron,[0,y,0],[s*.113,y,.064],.022,6)
}

function thurible(p) {
  for (const s of sides) {
    const bracket = group(p,s*.145,-.187,.154)
    rivet(bracket,0,.019,.02,brass)
    chain(p,[new V(.145*s,-.187,.185),new V(.113*s,-.289,.234),
      new V(.033*s,-.36,.245)],10,.012)
  }
  const bowl = group(p, 0, -.434, .244)
  turn(bowl, brass, [[-.11,.008],[-.078,.022],[-.069,.04],
    [-.046,.061],[-.019,.074],[-.009,.074],[.004,.066],[.038,.056],
    [.064,.032],[.077,.024]], 12)
  for (let i=0;i<9;i++) {
    const slit = radial(bowl,i*tau/9,.064)
    die(slit,iron,[[-.012,-.005],[0,.042],[.012,-.005]],-.003)
  }
  cyl(bowl,iron,.078,.079,.014,0,-.017,0,12)
  ring(bowl,brass,.028,.006,0,.077,0,10)
}

function yoke(p,s) {
  // A strip of doubled hide bends over the gorget and meets the front
  // buckle. The two independent edge beads trace the raised welt.
  const strap = group(p,s*.247+.043)
  strap.rotation.y = -Math.PI/2
  const edge = [[-.06,.175],[-.078,.267],[-.142,.301],[-.27,.315],
    [-.383,.316],[-.446,.302],[-.487,.253]]
  const inside = [[-.066,.142],[-.111,.245],[-.149,.268],[-.278,.281],
    [-.386,.284],[-.435,.27],[-.466,.244]]
  cut(strap,leather,edge.concat(inside.reverse()),.086,.004)
  for(const z of [.008,.078])
    tube(strap,black,edge.map(([x,y])=>[x,y+.001,z]),.004,12,5)
  box(strap,steel,.039,.043,.1,-.204,.291,.043,.004).rotation.z=-.11
  for(const z of [.018,.068]) cyl(strap,brass,.007,.008,.011,-.204,.314,z,6)
}

export function reliquary(body) {
  const pack = group(body,0,2.125,-.3)
  pack.name = 'The pilgrim’s furnace'
  pack.rotation.y = Math.PI
  const barrel = group(pack,0,0,.139)
  turn(barrel, iron, [[-.391,.057],[-.38,.097],[-.35,.15],[-.307,.18],
    [-.272,.19],[.258,.19],[.298,.181],[.342,.156],[.375,.108],
    [.39,.067],[.414,.058]],24)
  for (const y of [-.259,.271]) {
    cyl(barrel,leather,.199,.199,.078,0,y,0,20)
    for (const edge of [-.033,.033]) cyl(barrel,steel,.202,.202,.01,0,y+edge,0,20)
    for (let i=-4;i<=4;i++) rivet(radial(barrel,i*.314,.2),y,0,.01,brass)
  }
  cyl(barrel,brass,.084,.079,.016,0,.391,0,14)
  cyl(barrel,steel,.053,.061,.026,0,.414,0,8)
  const valve = group(barrel,0,.45,0)
  cyl(valve,iron,.016,.021,.054,0,-.012,0,8)
  cyl(valve,brass,.022,.023,.013,0,.009,0,6)
  ring(valve,steel,.082,.009,0,0,0,18).rotation.x = Math.PI/2
  for(let k=0;k<3;k++){
    const a=k*tau/3
    rod(valve,steel,[0,0,0],[.082*Math.sin(a),0,.082*Math.cos(a)],.007,6)
  }
  for (const s of sides) {
    chimney(pack,s)
    yoke(pack,s)
    for (const a of [.852,1.12,1.386]) {
      const rib = radial(barrel,a*s,.184)
      box(rib,steel,.022,.446,.019,0,.007,0)
      for (const y of [-.171,.18]) rivet(rib,y,.012,.007,brass)
    }
    tube(pack,steel, [[s*.253,.316,-.038],[s*.189,.412,.014],
      [s*.11,.344,.221],[s*.025,.292,.251]],.023,11,7)
    rod(pack,iron,[s*.247,-.196,0],[s*.189,-.265,-.169],.056,8)
  }
  shrine(barrel)
  thurible(barrel)
  return pack
}
