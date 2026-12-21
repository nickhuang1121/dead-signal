import { M, box, cyl, group, ring, rod, tube } from './kit.js'
import { ogive, plate, point, profile, slit, stud, vigil } from './nave-parts.js'
import { petition } from './nave-votive.js'

const { iron, steel, black, silver, brass, green, red, rust, bone, leather, warning, lamp }=M
const pi=Math.PI
const enamel=red.clone()
enamel.color.setHex(0x95372a)
const enabled=lamp.clone()
enabled.emissive.setHex(0xb5cd79)
enabled.emissiveIntensity=1.4

function casework(p,paint) {
  plate(p,paint,1.504,.826,.967,0,.452,0,.086)
  plate(p,black,1.633,.126,1.113,0,.822,0,.048)
  plate(p,iron,1.636,.151,1.103,0,.103,0,.049)
  plate(p,paint,1.648,.118,1.132,0,.938,0,.041)
  for(const s of [-1,1]) {
    box(p,iron,.152,.886,1.058,.641*s,.451,0)
    box(p,steel,.141,.051,1.141,.64*s,.993,0)
    box(p,leather,.104,.976,1.154,.393*s,.538,0)
    box(p,iron,.113,.065,.493,.792*s,.46,0)
    box(p,steel,.072,.063,.409,.824*s,.458,0)
    for(const f of [-1,1]) {
      const face=group(p,0,0,.569*f)
      face.rotation.y=f<0?pi:0
      box(face,brass,.15,.211,.082,.397*s,.745,0)
      box(face,black,.084,.099,.037,.397*s,.76,.048)
      stud(face,steel,.397*s,.69,.055,.027,.021)
      stud(face,steel,.642*s,.447,-.036,.057,.032)
    }
  }
  plate(p,steel,.411,.142,.056,0,.537,.49,.022)
  for(let i=0;i<4;i++) box(p,black,.278,.016,.006,0,.492+i*.032,.521)
}

function coffer(p,d,supply,spent) {
  const base=group(p)
  base.rotation.y=supply?-.257:.068
  casework(base,supply?green:steel)
  if(!supply) {
    // Ribbed, reinforced armour across the long edge of the firing position.
    for(const s of [-1,1]) {
      const rail=group(base,0,0,s*.597)
      rail.rotation.y=s<0?pi:0
      plate(rail,iron,1.802,.739,.131,0,.414,0,.146)
      plate(rail,green,1.716,.64,.083,0,.416,.078,.102)
      box(rail,iron,1.611,.051,.018,0,.523,.119)
      for(let j=-1;j<=1;j++) {
        plate(rail,steel,.112,.618,.066,.624*j,.394,.122,.031)
        for(const h of [.173,.653]) stud(rail,iron,.624*j,h,.161,.036)
      }
    }
    box(base,green,.627,.046,.811,0,.995,0)
    for(let j=-2;j<=2;j++) box(base,iron,.442,.024,.055,0,1.023,.118*j)
  } else {
    box(base,bone,.483,.026,.944,0,1,0)
    for(const s of [-1,1]) box(base,iron,.043,.012,.977,s*.194,1.015,0)
    if(!spent) {
      const bandolier=group(base,0,1.037,0)
      bandolier.rotation.y=-.134
      box(bandolier,iron,.749,.059,.446)
      for(let j=-2;j<=2;j++) {
        const x=j*.133
        cyl(bandolier,brass,.051,.056,.276,x,.151,0,8)
        cyl(bandolier,red,.049,.056,.036,x,.278,0,8)
        cyl(bandolier,steel,.008,.049,.121,x,.356,0,8)
      }
      box(bandolier,leather,.709,.081,.147,0,.134,0)
      petition(base,-.128,.854,.623,.197)
      vigil(base,d,.594,1.023,.269,2)
    }
  }
}

function bulkhead(p,d,kind) {
  const open=kind==='open'
  const locked=kind==='locked'
  for (const s of [-1,1]) {
    const pier=group(p,1.113*s,0,0)
    const h=open?1.517:2.763
    plate(pier,iron,.288,h,.722,0,h/2,0)
    box(pier,steel,.231,.167,.772,0,h*.79,0)
    box(pier,brass,.277,.094,.797,0,.22,0)
    box(pier,iron,.278,.181,.86,0,.105,0)
    box(pier,steel,.287,.127,.822,0,h,0)
    box(pier,open?enabled:warning,.207,.031,.379,0,h+.069,0)
    for(const f of [-1,1]) {
      cyl(pier,steel,.042,.042,h*.581,0,h*.48,.361*f,6)
      stud(pier,brass,0,h*.805,.388*f,.067,.046)
    }
  }
  if(open) return
  plate(p,black,2.228,2.891,.304,0,1.426,0,.291)
  plate(p,iron,2.421,.392,.689,0,2.828,0,.127)
  for(const f of [-1,1]) {
    const skin=group(p)
    skin.rotation.y=f===1?0:pi
    for(const s of [-1,1]) {
      const leaf=group(skin,.493*s,0,.177)
      plate(leaf,steel,.953,2.594,.194,0,1.308,0,.131)
      plate(leaf,iron,.766,2.479,.093,0,1.299,.114,.129)
      for(const x of [-.293,.293]) box(leaf,steel,.066,2.136,.057,x,1.27,.173)
      box(leaf,locked?red:rust,.188,2.283,.041,0,1.301,.16)
      for(const h of [.444,2.13]) {
        plate(leaf,steel,.544,.193,.167,.187*s,h,.241,.049)
        stud(leaf,iron,.176*s,h,.341,.064,.034)
      }
      if(locked) {
        const bar=group(skin,0,1.322,.367)
        bar.rotation.z=.624*s
        box(bar,enamel,2.386,.151,.072)
        box(bar,black,2.228,.032,.021,0,0,.056)
      }
    }
    cyl(skin,iron,.351,.392,.133,0,1.302,.399,12).rotation.x=pi/2
    ring(skin,brass,.279,.043,0,1.302,.479,16)
    stud(skin,steel,0,1.302,.481,.123,.083)
    plate(skin,black,.911,.186,.077,0,2.817,.336,.061)
    box(skin,locked?warning:lamp,.624,.064,.054,0,2.817,.392)
    d[locked?'alerts':'lamps'].push(point(skin,0,2.817,.444))
  }
}

function grate(p,d,closed) {
  const top=group(p)
  top.rotation.x=-pi/2
  plate(top,black,1.959,1.959,.046,0,0,.004,.394)
  for (const s of [-1,1]) {
    for(const f of [-1,1]) {
      const rail=group(top)
      rail.rotation.z=(s+1)*pi/2+(f+1)*pi/4
      box(rail,steel,1.229,.123,.06,0,.909,.033)
      for(const t of [-1,1]) stud(rail,iron,.473*t,.91,.068,.043)
      box(rail,closed?brass:warning,.462,.042,.028,0,.915,.069)
    }
  }
  if(closed) {
    plate(top,steel,1.72,1.72,.065,0,0,.054,.338)
    for(const s of [-1,1]) box(top,iron,1.971,.094,.088,0,0,.077).rotation.z=s*pi/4
    stud(top,brass,0,0,.144,.248,.043)
  } else {
    for(let j=-5;j<=5;j++) box(top,steel,1.61-.337*Math.max(0,Math.abs(j)-4),.066,.054,0,.143*j,.059)
    for (const s of [-1,1]) box(top,iron,.063,1.708,.047,s*.289,0,.075)
    d.alerts.push(point(p,0,.112,0))
  }
}

function tank(p,d) {
  cyl(p,enamel,.54,.54,1.423,0,.761,0,18)
  cyl(p,iron,.486,.553,.169,0,1.473,0,18)
  for(const h of [.1,.411,1.133,1.393])
    cyl(p,iron,.578,.578,.091,0,h,0,18)
  for(const h of [.512,1.03]) cyl(p,brass,.549,.549,.062,0,h,0,18)
  for(let j=0;j<4;j++) {
    const badge=group(p)
    badge.rotation.y=j*pi/2
    plate(badge,black,.331,.331,.041,0,.764,.538,.023).rotation.z=pi/4
    profile(badge,bone,[[-.064,-.126],[-.112,-.026],[-.063,.026],[-.049,-.026],[.027,.126],
      [.046,.024],[.094,.058],[.106,-.058],[.032,-.126]],.014,0,.764,.563)
  }
  cyl(p,steel,.43,.43,.061,0,1.562,0,16)
  cyl(p,brass,.079,.079,.104,.217,1.641,-.035,8)
  ring(p,iron,.147,.026,.217,1.697,-.035,12).rotation.x=pi/2
  tube(p,black,[[-.224,1.605,.132],[-.277,1.742,.209],[-.388,1.63,.314],[-.446,1.327,.376]],.052,10,6)
  cyl(p,warning,.057,.057,.046,-.202,1.604,-.149,10)
  d.alerts.push(point(p,-.202,1.673,-.149))
}

function consoleDesk(p,d,power,on) {
  plate(p,iron,1.363,.277,1.025,0,.164,0)
  plate(p,steel,1.123,1.741,.709,0,.979,-.037)
  plate(p,black,.961,1.471,.157,0,.991,.315)
  for(const s of [-1,1]) {
    box(p,brass,.068,1.451,.086,.514*s,1.055,.328)
    tube(p,black,[[s*.612,1.277,-.031],[s*.775,.958,.077],[s*.863,.484,.246],
      [s*.614,.121,.478],[s*.278,.158,.112]],.063,12,6)
    cyl(p,iron,.132,.132,1.188,.565*s,.916,-.277,8)
    slit(p,brass,.363*s,1.772,-.178,.229,.234,.561)
  }
  if(power) {
    slit(p,iron,0,1.893,-.061,.579,.334,.56)
    for(let i=-2;i<=2;i++) {
      const x=i*.139
      cyl(p,on?enabled:rust,.044,.044,.406,x,1.45,.439,8)
      for(const h of [1.28,1.62]) cyl(p,brass,.061,.061,.078,x,h,.441,8)
    }
    for(const s of [-1,1]) {
      rod(p,steel,[.279*s,.794,.389],[.279*s,on?1.177:.524,.748],.047)
      stud(p,brass,.279*s,.794,.434,.123,.12)
    }
    rod(p,enamel,[-.36,on?1.177:.524,.748],[.36,on?1.177:.524,.748],.085)
    tube(p,rust,[[-.43,1.767,-.076],[-.352,2.166,-.061],[0,2.342,-.046],[.37,2.072,-.061],[.43,1.767,-.075]],.071,13,7)
  } else {
    slit(p,iron,0,1.784,-.119,.998,.353,.505)
    ogive(p,brass,0,1.724,.239,.387,.526,.093,.15)
    ring(p,brass,.196,.033,0,1.936,.201,16)
    plate(p,brass,.969,.713,.091,0,1.372,.448)
    plate(p,black,.824,.616,.065,0,1.366,.48)
    for(let i=0;i<(on?7:2);i++) box(p,on?enabled:lamp,.291+((i*37)%5)*.073,.026,.025,-.014,1.58-i*.064,.524)
    const keys=group(p,0,.861,.597)
    keys.rotation.x=.39
    plate(keys,iron,1.16,.421,.126,0,0,0,.051)
    for(let j=-4;j<=4;j++) for(let k=-1;k<=1;k++)
      stud(keys,j===4?brass:bone,j*.104,k*.108,.074,.038,.048)
    petition(p,-.218,.704,.531,-.314)
    vigil(p,d,.466,.302,.381,2)
  }
  box(p,on?enabled:lamp,.294,.069,.141,0,1.789,.344)
  d.lamps.push(point(p,0,1.784,.504))
}

function turret(p,on) {
  for(let j=0;j<3;j++) {
    const strut=group(p)
    strut.rotation.y=j*2*pi/3
    rod(strut,steel,[0,.871,.136],[0,.147,.713],.111,7)
    rod(strut,silver,[.109,.701,.154],[.109,.117,.728],.033,7)
    plate(strut,iron,.319,.163,.309,0,.114,.695)
    stud(strut,brass,0,.115,.85,.043)
  }
  cyl(p,iron,.214,.387,.991,0,.554,0,10)
  for(let j=0;j<4;j++) cyl(p,j===2?brass:steel,.31,.31,.067,0,.697+j*.103,0,10)
  const weapon=group(p,0,1.298,0)
  weapon.rotation.x=on?.042:-.374
  plate(weapon,iron,1.062,.579,.917,0,0,0,.116)
  plate(weapon,green,.981,.277,.758,0,.192,0)
  box(weapon,black,.43,.153,.68,0,.306,0)
  box(weapon,on?lamp:red,.207,.061,.081,0,.309,-.336)
  for(const s of [-1,1]) {
    box(weapon,steel,.251,.4,.531,.521*s,-.022,0)
    for(let i=-2;i<=2;i++) box(weapon,black,.141,.032,.036,s*.526,.071*i,.273)
    const bore=group(weapon,s*.281,0,0)
    for(const [z,r,h,m] of [[-.647,.136,.561,steel],[-.938,.073,.374,iron],[-.847,.148,.119,brass],
      [-1.109,.127,.32,steel],[-1.275,.098,.017,black]]) cyl(bore,m,r,r,h,0,0,z,10).rotation.x=pi/2
  }
}

function cache(p,d,spent) {
  const trunk=group(p,.111,0,.079)
  trunk.rotation.y=-.411
  trunk.scale.set(.763,.722,.823)
  casework(trunk,leather)
  for(let i=0;i<6;i++) {
    const paper=box(p,M.parchment,.191,.016,.271,d.random()*1.81-.931,.026,.616+d.random()*.336)
    paper.rotation.y=d.random()*pi
  }
  const receiver=group(p,-.151,.743,.067)
  plate(receiver,iron,.681,.316,.433,0,.112,0,.049)
  cyl(receiver,steel,.013,.026,.668,-.263,.589,-.082,7)
  for(let j=-2;j<=2;j++)box(receiver,black,.343,.022,.022,-.083,.12+.043*j,.222)
  stud(receiver,spent?black:lamp,.209,.116,.239,.071,.049)
  petition(trunk,0,.939,.66,.104)
  if(!spent) d.lamps.push(point(receiver,.211,.113,.28))
}

function extraction(p,d,ready) {
  const color=ready?lamp:brass
  for(const [r,m,y] of [[1.104,steel,.016],[.987,iron,.022],[.879,black,.027],[.803,steel,.033]])
    cyl(p,m,r,r,.012,0,y-.006,0,12)
  ring(p,color,.927,.026,0,.055,0,36).rotation.x=pi/2
  for(let i=0;i<4;i++){
    const stop=group(p)
    stop.rotation.y=(.25+.5*i)*pi
    plate(stop,iron,.615,.358,.377,0,.179,1.091)
    box(stop,steel,.347,.081,.381,0,.269,1.091)
    box(stop,color,.424,.062,.111,0,.376,1.091)
    if(ready) d.lamps.push(point(stop,0,.449,1.091))
  }
}

export function apparatus(p,d,kind) {
  switch(kind) {
    case 'cover': coffer(p,d,false,false); break
    case 'supply': case 'depleted': coffer(p,d,true,kind==='depleted'); break
    case 'barrel': tank(p,d); break
    case 'vent': case 'sealed': grate(p,d,kind==='sealed'); break
    case 'locked': case 'door': case 'open': bulkhead(p,d,kind); break
    case 'power': case 'live': consoleDesk(p,d,true,kind==='live'); break
    case 'terminal': case 'display': consoleDesk(p,d,false,kind==='display'); break
    case 'turret': case 'armed': turret(p,kind==='armed'); break
    case 'cache': case 'searched': cache(p,d,kind==='searched'); break
    case 'exit': case 'ready': extraction(p,d,kind==='ready'); break
  }
}
