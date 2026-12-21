import * as T from '../vendor/three.module.min.js';
import { M, mesh, box, rod, group, ball, tube, cyl } from './kit.js';
import { plate, profile, slit, stud, vigil } from './nave-parts.js';
// Painted textile. The broken ring and inverted lance repeat on the reliquary.
function makeBrocade(rand) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 1152;
  const c = canvas.getContext('2d');
  const red = '#582622', dark = '#2e1b18', gold = '#806134', bone = '#ac9a7b';
  c.fillStyle = red;
  c.fillRect(0, 0, 384, 1152);
  function poly(m, ...pts) {
    c.beginPath();
    for (const [x, y] of pts)
      c.lineTo(x, y);
    c.fillStyle = m;
    c.fill();
  }
  function bar(m, x, y, w, h) {
    c.fillStyle = m;
    c.fillRect(x - w / 2, y - h / 2, w, h);
  }
  function arc(x, y, r, m, width) {
    c.beginPath();
    c.strokeStyle = m;
    c.lineWidth = width;
    c.arc(x, y, r, -1.42, 1.42);
    c.stroke();
  }
  c.translate(192, 0);
  bar(dark, 0, 502, 106, 1024);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    bar(dark, 164, 576, 42, 1152);
    bar(gold, 180, 576, 4, 1152);
    bar(gold, 151, 576, 9, 1152);
    bar(gold, 136, 576, 2.5, 1152);
    bar(gold, 55, 470, 2.5, 940);
    for (let i = 0; i < 47; i++) {
      const y = i * 24;
      poly(gold, [161, y], [174, y + 12], [161, y + 24], [168, y + 12]);
    }
    for (let i = 0; i < 8; i++) {
      const y = i * 33 + 55;
      poly(gold, [70, y], [123, y - 19], [123, y - 13], [70, y + 3]);
      poly(gold, [70, y + 9], [123, y - 8], [123, y - 6], [70, y + 11]);
    }
    arc(0, 565, 131, dark, 26);
    arc(0, 565, 126, gold, 4);
    arc(0, 565, 106, bone, 16);
    arc(0, 565, 88, gold, 4);
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.255;
      bar(gold, 118 * Math.cos(a), 565 + 118 * Math.sin(a), 5, 5);
    }
    for (let i = 0; i < 2; i++) {
      const y = 518 + i * 34;
      poly(bone, [19, y], [85 - i * 14, y], [71 - i * 14, y + 17], [19, y + 17]);
    }
    for (let i = 0; i < 3; i++) {
      const y = 805 + i * 31;
      poly(gold, [34, y], [123, y - 74], [123, y - 66], [34, y + 6]);
    }
    c.restore();
  }
  bar(gold, 0, 58, 292, 7);
  bar(gold, 0, 69, 292, 3);
  for (const y of [125, 200, 275, 370, 900]) {
    const w = y === 370 ? 31 : 16;
    poly(gold, [0, y - 2 * w], [w, y], [0, y + 2 * w], [-w, y]);
    poly(dark, [0, y - w], [w / 2, y], [0, y + w], [-w / 2, y]);
  }
  poly(bone, [0, 426], [14, 483], [14, 613], [36, 594], [0, 772], [-36, 594], [-14, 613], [-14, 483]);
  bar(gold, 0, 792, 5, 47);
  poly(dark, [-150, 865], [0, 960], [150, 865], [150, 944], [0, 1039], [-150, 944]);
  poly(gold, [-150, 865], [0, 960], [150, 865], [150, 880], [0, 975], [-150, 880]);
  poly(gold, [-150, 917], [0, 1012], [150, 917], [150, 920], [0, 1015], [-150, 920]);
  // Bleached threads, corrosion spots and frayed tail.
  for (let j = 0; j < 384; j++)
    bar(`rgba(12,3,2,${rand() * 0.22})`, j - 192, 576, 1, 1152);
  for (let j = 0; j < 12800; j++) {
    const u = rand() * 384 - 192, v = rand() * 1152;
    bar(rand() > 0.21 ? '#1d0d0a30' : '#d2a8732c', u, v, rand() * 5, rand() * 9);
  }
  for (let i = 0; i < 510; i++) {
    const u=(rand()-0.5)*384;
    bar('#1a0b09' + (rand() < 0.3 ? '67' : '23'),u,998+rand()*170,rand()*26,rand()*349);
  }
  c.globalCompositeOperation = 'destination-out';
  poly('#000',[-194,428],[-127,513],[-157,498],[-143,536],[-194,474]);
  poly('#000',[193,835],[97,814],[141,812],[193,788]);
  for (let i = -192; i < 192; i += 2) {
    const side = Math.abs(i);
    const y = 1140 - side * 0.64 - rand() ** 4 * 52 - 112 * Math.exp(-Math.abs(side - 70) / 12);
    c.fillStyle = '#000';
    c.fillRect(i, y, 3, 1152 - y);
  }
  for (let j = 0; j < 56; j++) {
    const u = (rand() < 0.5 ? -1 : 1) * (195 - rand() ** 3 * 170), v = 676 + rand() * 397;
    poly('#000', [u, v], [u + rand() * 15, v - 9], [u - 9, v + rand() * 65]);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.94, alphaTest: 0.57 });
}
let brocade;
export function standard(p, d, x, y, z, w, h) {
  if (!brocade) brocade = makeBrocade(d.random);
  rod(p, M.brass, [x - w * 0.63, y, z], [x + w * 0.63, y, z], 0.033);
  for (const s of [-1, 1]) {
    rod(p, M.brass, [x + w * s * 0.62, y, z], [x + w * s * 0.76, y, z], 0.077, 6, 0.001);
    box(p, M.iron, 0.062, 0.16, 0.52, x + w * 0.552 * s, y, z - 0.21);
  }
  for (let i = 0; i <= 6; i++) {
    const u = x + w * (i - 3) / 6.4;
    box(p, M.leather, 0.069, 0.143, 0.092, u, y - 0.029, z);
    stud(p, M.brass, u, y - 0.046, z + 0.055, 0.021);
  }
  const geo = new T.PlaneGeometry(w, h, 36, 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const phase = d.random() * 9;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i), phi = u * 24 + v * 1.5 + phase;
    const fold = Math.sin(phi) * 0.048 + Math.sin(phi * 2.44) * 0.015 + Math.sin(phi * 0.5 + 1.35) * 0.058;
    const dent=Math.exp(-(((v-0.68)*7)**2 + ((u-0.16)*3)**2));
    const pull=x<0?0.172:0.06;
    pos.setXYZ(i, pos.getX(i) + v*v*0.129*Math.sin(phase+v*6)+pull*dent,
      pos.getY(i) - 0.052*Math.sin(u*Math.PI)+pull*dent+v*v*0.143*(u-0.5),
      Math.min(1,v*10)*fold+0.165*v*v+Math.sin(v*8+phase)*0.052*v+pull*dent);
  }
  geo.computeVertexNormals();
  mesh(p, geo, brocade, x, y - h / 2, z);
}
export function petition(p,x,y,z,tilt) {
  const seal=group(p,x,y,z);
  for(const s of [-1,1]) {
    const strip=group(seal,0.031*s,0,0.014*s);
    strip.rotation.z=tilt+s*0.087;
    const h=s===1?0.317:0.448;
    profile(strip,M.parchment,[[-0.057,0],[0.057,0],[0.057,-h+0.04],[0.013,-h],[0.006,-h+0.046],[-0.051,-h+0.016]],0.007);
    for(let j=0;j<8;j++) box(strip,M.leather,0.054+j%3*0.009,0.007,0.004,0,-0.117-j*0.018,0.005);
  }
  cyl(seal,M.red,0.096,0.087,0.048,0,0,0.026,10).rotation.x=Math.PI/2;
  stud(seal,M.rust,0,0,0.053,0.069,0.015);
  box(seal,M.brass,0.013,0.106,0.009,0,0,0.066);
  box(seal,M.brass,0.079,0.013,0.009,0,0.016,0.066);
}

export function censer(p,d,x,y,z) {
  const bowl=group(p,x,y,z);
  const {black,brass,iron}=M;
  cyl(bowl,brass,0.071,0.177,0.119,0,0.061,0,12);
  cyl(bowl,black,0.241,0.072,0.143,0,0.189,0,12);
  cyl(bowl,brass,0.263,0.251,0.034,0,0.251,0,12);
  cyl(bowl,iron,0.236,0.236,0.036,0,0.282,0,12);
  for(let j=0;j<10;j++) {
    const rib=group(bowl);
    rib.rotation.y=j*Math.PI/5;
    rod(rib,brass,[0,0.092,0.079],[0,0.248,0.257],0.019,5);
    cyl(rib,brass,0.001,0.031,j%2?0.117:0.207,0,j%2?0.312:0.356,0.239,4);
  }
  vigil(bowl,d,0,0.298,0,3);
}
// Sepulchre of the first listener. Long socketed mask, bowed hood, sleeves,
// bronze wire nimbus, fluted stone folds and paired oxygen umbilicals.
export function reliquary(p, d) {
  const { black, stone, iron, steel, brass, silver, bone } = M;
  plate(p, iron, 1.36, 0.93, 0.76, 0, 0.39, 0.31, 0.135);
  for (const s of [-1, 1]) {
    plate(p, stone, 0.26, 1.33, 0.47, s * 0.56, 0.64, 0.45, 0.12);
    box(p, brass, 0.34, 0.05, 0.55, s * 0.56, 1.07, 0.45);
    box(p, iron, 0.32, 0.12, 0.54, s * 0.56, 1.01, 0.45);
    vigil(p, d, 0.56 * s, 1.096, 0.5, 3);
  }
  for (let i = -2; i <= 2; i++) {
    slit(p, brass, i * 0.17, 0.52, 0.702, 0.135, 0.39, 0.035);
    slit(p, black, i * 0.17, 0.51, 0.728, 0.086, 0.36, 0.035);
  }
  plate(p, brass, 1.21, 0.075, 1.01, 0, 0.803, 0.41);
  plate(p, stone, 1.37, 0.135, 1.09, 0, 0.918, 0.41);
  const body = group(p, 0, 0.96, 0.426);
  body.scale.setScalar(1.14);
  const vestment = new T.CylinderGeometry(0.275, 0.443, 1.245, 42, 16);
  const pos = vestment.attributes.position;
  const uv = vestment.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const theta = uv.getX(i) * Math.PI * 2, t = uv.getY(i);
    const a = theta * 14 + Math.sin(theta * 4 + t * 2) * 1.18;
    const r = 1 + Math.sin(a) * 0.118 + Math.sin(3 * theta + 2 * t) * 0.1;
    pos.setXYZ(i, pos.getX(i) * r, pos.getY(i) + 0.038 * Math.sin(theta * 3 + 2 * t), pos.getZ(i) * r * 0.85);
  }
  vestment.computeVertexNormals();
  mesh(body, vestment, stone, 0, 0.62);
  ball(body, stone, 0.378, 0.536, 0.26, 0, 1.28, -0.015);
  for (const s of [-1, 1]) {
    ball(body, stone, 0.2, 0.38, 0.197, s * 0.31, 1.337, 0).rotation.z = s * 0.28;
    rod(body, stone, [s * 0.332, 1.16, 0.068], [s * 0.087, 1.304, 0.377], 0.204, 9, 0.105);
    ball(body, stone, 0.063, 0.156, 0.092, s * 0.053, 1.39, 0.403).rotation.z = s * 0.15;
    tube(body, brass, [[s * 0.17, 1.59, 0.268], [s * 0.215, 1.377, 0.238], [s * 0.147, 0.88, 0.243], [s * 0.196, 0.013, 0.349]], 0.022);
    tube(body, black, [[s * 0.111, 1.705, 0.41], [s * 0.259, 1.514, 0.393], [s * 0.339, 1.631, 0.269], [s * 0.397, 1.524, 0.144]], 0.035);
    for (let j = 0; j < 3; j++) {
      tube(body, stone, [[0, 1.42, 0.205], [s * 0.175, 1.176 - j * 0.061, 0.236], [s * 0.336, 1.092 - j * 0.095, 0.204], [s * (0.42 - j * 0.043), 0.097, 0.094 + j * 0.069]], 0.054, 13, 6);
    }
  }
  ball(body, stone, 0.289, 0.379, 0.281, 0, 1.8, 0.06, 16);
  ball(body, black, 0.232, 0.277, 0.167, 0, 1.806, 0.192);
  tube(body, stone, [[-0.262, 1.58, 0.197], [-0.24, 1.922, 0.325], [0, 2.111, 0.327], [0.24, 1.922, 0.325], [0.262, 1.58, 0.197]], 0.062);
  const mask = group(body, 0, 1.799, 0.334);
  mask.rotation.x = 0.31;
  plate(mask, brass, 0.31, 0.374, 0.084, 0, 0, 0);
  profile(mask, bone, [[-0.119, 0.104], [-0.11, -0.024], [0, -0.243], [0.11, -0.024], [0.119, 0.104], [0, 0.159]], 0.063, 0, 0, 0.038);
  for (const s of [-1, 1]) {
    box(mask, black, 0.105, 0.036, 0.022, s * 0.061, 0.042, 0.073).rotation.z = s * 0.199;
    for (let i = 0; i < 3; i++)
      box(mask, iron, 0.012, 0.178 - i * 0.042, 0.012, s * (0.021 + i * 0.026), -0.077 + i * 0.021, 0.073);
  }
  box(mask, silver, 0.015, 0.311, 0.052, 0, -0.015, 0.085);
  for (let j = 0; j < 2; j++) {
    const ring = new T.TorusGeometry(0.52 + j * 0.074, 0.029 - j * 0.015, 5, 36);
    mesh(body, ring, brass, 0, 1.864, -0.104);
  }
  for (let j = -7; j <= 7; j++) {
    const spoke = group(body, 0, 1.864, -0.111);
    spoke.rotation.z = j * 0.278;
    const len = j % 2 === 0 ? 0.31 : 0.171;
    cyl(spoke, j % 2 === 0 ? brass : steel, 0.001, 0.052, len, 0, 0.515 + len / 2, 0, 4);
    stud(spoke, brass, 0, 0.521, 0.073, 0.036, 0.097);
  }
}
