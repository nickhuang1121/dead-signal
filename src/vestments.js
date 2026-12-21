import * as T from '../vendor/three.module.min.js'
import { M, V, group, mesh, rng, tube } from './kit.js'

// Both vestments belong to the same order. The long processional cloak has
// a restrained, tarnished version of the stole's goldwork.
function brocade(cloak, alb=false) {
  const random = rng(cloak ? 741 : 176)
  const canvas = document.createElement('canvas')
  canvas.width = alb?256:512
  canvas.height = alb?512:1024
  const c = canvas.getContext('2d')
  if(alb)c.scale(.5,.5)
  const wine = alb ? '#bdb593' : cloak ? '#491e20' : '#682524'
  const shade = alb ? '#482722' : cloak ? '#2c1316' : '#3e1819'
  const silk = alb ? '#a97445' : cloak ? '#754736' : '#a57247'
  const gold = alb ? '#71302a' : cloak ? '#916b47' : '#d0a567'
  c.fillStyle = wine
  c.fillRect(0,0,512,1024)
  c.translate(256,0)
  function strip(col,x,y,w,h) {
    c.fillStyle = col
    c.fillRect(x-w/2,y,w,h)
  }
  function motif(col,...points) {
    c.fillStyle = col
    c.beginPath()
    for (const [x,y] of points) c.lineTo(x,y)
    c.fill()
  }
  function lozenge(x,y,w,h,col) {
    motif(col,[x-w,y],[x,y-h],[x+w,y],[x,y+h])
  }
  for (const sign of [-1,1]) {
    c.save()
    c.scale(sign,1)
    // Double twisted orphrey, with small arrowhead stitches.
    strip(shade,222,0,58,1024)
    strip(gold,239,0,5,1024)
    strip(silk,201,0,8,1024)
    strip(gold,190,0,3,1024)
    strip(silk,174,0,2,1024)
    for(let j=0;j<45;j++) {
      const y=j*24
      lozenge(221,y,13,12,j%4===0?gold:silk)
      lozenge(221,y,6,7,shade)
      strip(gold,195,y,6,3)
      if(j%3===0) motif(silk,[179,y-16],[161,y],[178,y+16],[170,y])
    }
    for(const y of [135,695]) {
      for(const [k,w,col] of [[0,5,silk],[10,12,gold],[28,3,silk]]) {
        motif(col,[0,y+54+k],[189,y+k],[189,y+k+w],[0,y+54+k+w])
      }
    }
    c.restore()
  }
  // Embroidered split halo and the order's downturned sword.
  c.save()
  c.translate(0,461)
  c.scale(1,cloak?0.64:0.76)
  for(const s of [-1,1]) {
    c.save()
    c.scale(s,1)
    for(const [r,w,col] of [[114,36,shade],[129,4,silk],[108,17,gold],[92,3,silk]]) {
      c.beginPath()
      c.strokeStyle=col
      c.lineWidth=w
      c.arc(0,0,r,-1.35,1.35)
      c.stroke()
    }
    for(let j=-5;j<=5;j++) {
      c.save()
      c.rotate(j*0.243)
      lozenge(143,0,j%2?13:7,4,silk)
      lozenge(107,0,3,3,shade)
      c.restore()
    }
    for(const h of [-43,-11]) {
      motif(gold,[23,h],[85+h*-.08,h],[73,h+15],[23,h+15])
    }
    for(let j=0;j<3;j++) {
      const y=97+j*27
      motif(silk,[46,y+59],[147,y+1],[123,y+24],[46,y+68])
    }
    c.restore()
  }
  motif(gold,[0,-218],[23,-147],[13,-126],[13,66],[37,48],[0,234],[-37,48],[-13,66],[-13,-126],[-23,-147])
  lozenge(0,-155,8,37,shade)
  strip(silk,0,-92,3,206)
  for(const h of [-268,273]) {
    lozenge(0,h,27,36,silk)
    lozenge(0,h,19,27,shade)
    lozenge(0,h,7,11,gold)
  }
  c.restore()
  // Threadbare yarn, rubbed metallic thread and a soot-blackened skirt.
  const dye=c.createLinearGradient(0,0,0,1024)
  dye.addColorStop(0,'#1a1212b5')
  dye.addColorStop(0.29,'#12090710')
  dye.addColorStop(0.69,'#1c120d05')
  dye.addColorStop(1,'#150d0bca')
  c.fillStyle=dye
  c.fillRect(-256,0,512,1024)
  for(let j=0;j<145;j++) {
    const x=random()*512-256,y=random()**0.72*1024
    for(let k=0;k<22;k++) {
      strip(k%3?'#2614122f':'#ab845020',x+(random()-.5)*58,y+(random()-.5)*66,random()*22,random()*36)
    }
  }
  for(let j=0;j<5100;j++) {
    strip(j%5?'#2913104f':'#ccb68430',random()*512-256,random()*1024,1+random()*6,random()**3*21+1)
  }
  for(let j=0;j<512;j+=2) {
    strip('#220e0e28',j-256,0,1,1024)
    strip('#c89f7521',0,j*2,512,1)
  }
  // Missing threads cut through both the lining and the face. The largest
  // tears run along the warp so the cloth still has gravity.
  c.globalCompositeOperation='destination-out'
  for(let x=-256;x<256;x+=2) {
    const notch=47*Math.exp(-Math.abs(x+117)*.06)+112*Math.exp(-Math.abs(x-64)*.105)
    strip('#000',x,1018-random()**3*43-notch,3,198)
  }
  for(let j=0;j<58;j++) {
    const x=random()*512-256,y=1024-random()**2.35*289
    motif('#000',[x,y],[x+random()*12,y-18],[x-6,y+random()*89])
  }
  motif('#000',[-256,598],[-212,637],[-234,629],[-228,651],[-256,635])
  motif('#000',[256,821],[233,871],[246,833],[224,853],[256,784])
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const cloth = M.red.clone()
  cloth.userData.worn=false
  cloth.color.setHex(0xffffff)
  cloth.side=T.DoubleSide
  cloth.map=map
  cloth.alphaTest=.49
  cloth.roughness=.94
  cloth.normalScale.setScalar(1.06)
  return cloth
}

// The hanging length changes only below the knees. Keeping the upper rows
// regular lets the embroidered sword follow the larger folds without kinks.
export function drape(root,cloak,alb=false) {
  const p=group(root,0,cloak?2.308:1.531,cloak?-.195:.237)
  p.userData.dynamic=true
  const cols=cloak?62:40, rows=cloak?31:24
  const rand=rng(cloak?328:24)
  const tears=Array.from({length:cols+1},()=>rand()**3)
  function point(i,t,offset=0) {
    const u=i/cols, a=2*u-1, edge=a*a
    const rip=tears[i]*t**11
    if(cloak) {
      const fold=u*26+t*(1.9+Math.sin(5*u))+.48*Math.sin(t*5+u*7)
      const billow=.058*Math.sin(fold)+.023*Math.sin(fold*2.18+.9)+.057*Math.cos(u*10.6+t*2)
      const sweep=t*t*(.265+.037*Math.sin(t*6))
      const x=a*(.365+.226*t)+sweep+.025*Math.sin(t*7+u*5)
      const y=-2.069*t+t**3*(.42*u**2+.092*Math.cos(u*14)+.103*edge)+.145*rip
      // The pack pins the cloth against the back until its bottom bracket.
      const tuck=.111*Math.exp(-(((t-.218)/.147)**2))*(1-.65*edge)
      const z=-.033-.384*t-.138*Math.sin(t*2.69)+edge*(.078+.059*t)+billow*(.45+t*.72)+tuck-offset
      return new V(x,y,z)
    }
    const pleat=u*18.1+.79*Math.sin(t*4.1+u*3.3)+1.1*t
    const fluting=.026*Math.sin(pleat)+.009*Math.cos(2.01*pleat-.64)+.023*Math.sin(7*u+.73*t)
    const x=a*(.117+t*.048)+.024*Math.sin(t*2.18)+.011*Math.sin(6*t)*edge
    const y=-.903*t+t**4*(.067*edge+.065*u-.023*Math.cos(9*u))+.078*rip
    const z=.011-.041*Math.exp(-23*t)+.114*(1-Math.exp(-6*t))+.05*Math.sin(3.65*t)-.079*a*t+fluting*(.28+.71*t)+offset
    return new V(x,y,z)
  }
  const pos=[],uv=[],indices=[]
  for(let j=0;j<=rows;j++) {
    for(let i=0;i<=cols;i++) {
      const t=j/rows
      pos.push(...point(i,t).toArray())
      uv.push(i/cols,1-t)
      const k=j*(cols+1)+i
      if(i&&j) indices.push(k-cols-2,k-1,k,k,k-cols-1,k-cols-2)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const cloth=mesh(p,geo,brocade(cloak,alb))
  cloth.userData.keep=true
  cloth.castShadow=cloth.receiveShadow=true
  // A rolled welt gives the silhouette physical thickness from side views.
  for(const i of [0,cols]) {
    const path=[]
    const count=Math.floor(rows*(i===0?.574:.75))
    for(let j=0;j<=count;j++)path.push(point(i,j/rows))
    tube(p,M.leather,path,cloak?.006:.0035,count,5)
  }
  return p
}

export function vestments(root) {
  return { cape:drape(root,true), tabard:drape(root,false) }
}
