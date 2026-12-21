import * as T from '../vendor/three.module.min.js';
import { box, cyl, group, mesh, M, rod, tube } from './kit.js';
import { corrosion, impact, plate, point, profile, stud, vigil } from './nave-parts.js';

// Inlaid seal over the nave's pressure lock. Missing segments were ripped
// away by the same salvo that breached the port cable race.
function lockSeal(p) {
  const { iron, black, brass, rust } = M;
  const seal = group(p, 0, 0.067, 0.002);
  for (const [r, width, h, mat] of [
    [0.522,0.048,0,black],[0.502,0.019,0.002,brass],
    [0.418,0.012,0.003,rust],[0.388,0.026,0.004,brass]
  ]) {
    for (const s of [0,1]) {
      const start = Math.PI * (s - 0.455);
      mesh(seal,new T.RingGeometry(r-width, r, 26, 1, start, s ? 2.48 : 2.86),mat,0,0,h);
    }
  }
  for (let j = 0; j < 32; j++) {
    if (j > 18 && j < 23) continue;
    const notch = group(seal);
    notch.rotation.z = j * Math.PI / 16;
    box(notch, j%4 ? iron : brass, 0.016, j%4 ? 0.047 : 0.091, 0.006, 0, 0.442, 0.004);
  }
  profile(seal,brass,[[0,0.541],[0.046,0.332],[0.036,-0.071],[0.1,-0.013],[0,-0.576],[-0.1,-0.013],[-0.036,-0.071],[-0.046,0.332]],0.005,0,0,0.004);
  for (const s of [-1,1]) {
    for (let j = 0; j < 2; j++) {
      const a = 0.28-0.055*j;
      profile(seal,brass,[[s*0.051,0],[s*0.051,0.037],[s*a,0.037],[s*(a-0.054),0]],0.005,0,0.109-j*0.073,0.004);
    }
  }
  impact(seal,-0.27,-0.357,0.008,0.369,88249);
}

function burstHatch(floor) {
  const { steel, black, iron, brass, rust, red } = M;
  const hatch=group(floor,-0.996,0,0);
  for (const s of [-1,1]) {
    box(hatch,steel,0.068,1.658,0.091,0.548*s,0,-0.058);
    box(hatch,rust,1.078,0.076,0.086,0,0.781*s,-0.056);
    for (const t of [-1,1]) stud(hatch,black,s*0.55,t*0.65,0.004,0.028);
  }
  const hinge=group(hatch,0,-0.745,0);
  hinge.rotation.x=0.27;
  profile(hinge,iron,[[-0.506,0],[-0.506,0.721],[-0.382,0.482],[-0.321,0.812],
    [-0.276,0.65],[-0.177,0.847],[-0.122,0.553],[0.083,0.393],[0.152,0.606],
    [0.231,0.282],[0.308,0.477],[0.372,0.302],[0.505,0.695],[0.505,0]],0.062);
  for(let j=-2;j<=2;j++) box(hinge,steel,0.046,j<0?0.49:0.246,0.017,j*0.163,j<0?0.249:0.13,0.037);
  box(hinge,brass,0.994,0.026,0.032,0,0.1,0.042);
  const collapsed=group(hatch,0,0.761,0);
  collapsed.rotation.x=0.347;
  profile(collapsed,rust,[[-0.501,0],[-0.501,-0.496],[-0.24,-0.359],[-0.18,-0.661],
    [-0.041,-0.442],[0.038,-0.608],[0.24,-0.534],[0.276,-0.31],[0.359,-0.485],[0.504,-0.304],[0.504,0]],0.065);
  tube(hatch,black,[[-0.361,0.682,-0.106],[-0.291,0.237,0.036],[0.016,0.011,0.248],[0.528,-0.231,0.203],[0.766,-0.574,0.056],[1.24,-0.541,0.033]],0.041,17,6);
  tube(hatch,red,[[-0.414,0.752,-0.105],[-0.221,0.338,0.067],[0.011,0.081,0.311],[0.446,0.099,0.274]],0.022,12,6);
  for (let i=-1;i<=1;i++)
    rod(hatch,brass,[0.441,0.099,0.274],[0.572-i*0.022,0.117+i*0.04,0.259-i*0.046],0.009,4,0.004);
}
// 1.7 m pressure seals. The inset channels are open to the conduits below.
function aisle(p, z, bay) {
  const { brass, black, steel, iron } = M;
  const floor = group(p, 0, 0, z);
  floor.rotation.x = -Math.PI / 2;
  plate(floor, iron, 1.77, 1.66, 0.082, 0, 0, -0.064, 0.128);
  plate(floor, black, 1.654, 1.557, 0.027, 0, 0, -0.03, 0.108);
  plate(floor, bay % 3 === 0 ? iron : steel, 1.606, 1.505, 0.029, 0, 0, -0.016, 0.104);
  corrosion(floor,0,0,0.001,1.592,1.491,bay);
  if (bay===3) lockSeal(floor);
  if (bay===2 || bay===4) {
    const s=bay===2?1:-1;
    impact(floor,0.371*s,0.219,0.003,0.373,14318+bay);
    impact(floor,0.154*s,0.037,0.003,0.153,1941+bay);
  }
  box(floor, black, 1.588, 0.016, 0.01, 0, -0.532, -0.003);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      stud(floor, black, s * 0.686, t * 0.635, -0.006, 0.061, 0.016);
      stud(floor, steel, s * 0.686, t * 0.635, 0.001, 0.034, 0.011);
    }
    box(floor, black, 0.051, 0.281, 0.018, s * 0.678, 0.214, -0.009);
    box(floor, iron, 0.046, 0.117, 0.013, s * 0.678, 0.209, -0.005);
    box(floor, iron, 0.063, 1.688, 0.106, s * 0.912, 0, -0.053);
    box(floor, brass, 0.021, 1.523, 0.005, s * 0.905, 0, 0.003);
    box(floor, iron, 0.128, 1.67, 0.149, s * 1.544, 0, -0.074);
    box(floor, black, 0.028, 1.45, 0.005, s * 1.526, 0, 0.003);
    box(floor, steel, 0.539, 0.106, 0.1, s * 1.212, 0.791, -0.05);
    for (let j = -7; j <= 7; j++) {
      box(floor, iron, 0.542, 0.044, 0.063, s * 1.212, j * 0.105 - 0.048, -0.033);
    }
    for (const t of [-1, 1])
      box(floor, steel, 0.034, 1.68, 0.039, s * 1.212 + t * 0.1, 0, -0.068);
  }
}
function catwalk(p, s, z, breached, grate) {
  const { iron, black, brass, steel, rust, red } = M;
  const floor = group(p, s * 3.21, 0, z);
  floor.rotation.x = -Math.PI / 2;
  if (s < 0)
    floor.rotation.z = Math.PI;
  box(floor, iron, 1.91, 1.667, 0.143, 0.662, 0, -0.078);
  if (grate) {
    plate(floor, black, 1.535, 1.382, 0.041, 0.569, 0, -0.025, 0.13);
    for (let j = -6; j <= 6; j++)
      box(floor, steel, 1.265, 0.044, 0.017, 0.569, j * 0.091, 0);
    for (const t of [-1, 1]) {
      box(floor, iron, 0.063, 1.159, 0.029, 0.569 + t * 0.172, 0, 0);
      box(floor, iron, 0.042, 1.159, 0.029, 0.569 + t * 0.493, 0, 0);
    }
  }
  else {
    plate(floor, steel, 1.71, 1.555, 0.056, 0.635, 0, -0.028, 0.095);
    for (const t of [-1, 1]) {
      box(floor, iron, 1.51, 0.018, 0.011, 0.635, 0.503 * t, -0.003);
      box(floor, black, 0.927, 0.043, 0.006, 0.387, 0.62 * t, 0.005);
    }
  }
  for (const t of [-1, 1]) {
    for (const sign of [-1, 1]) {
      stud(floor, iron, 0.614 + t * 0.742, 0.644 * sign, 0.002, 0.043);
    }
  }
  box(floor, iron, 0.103, 1.69, 0.162, -0.343, 0, -0.084);
  box(floor, brass, 0.026, 1.655, 0.033, -0.364, 0, -0.017);
  box(floor, red, 0.047, 1.625, 0.022, -0.252, 0, -0.008);
  if (s<0 && z>2 && z<3) {
    burstHatch(floor);
  }
  else if (breached) {
    // Sheared deck plate with exposed cable tray.
    const path = [[-1.58, -0.82], [-1.58, -0.33], [-1.4, -0.22], [-1.12, 0.23], [-1.09, -0.12],
      [-0.906, 0.139], [-0.83, 0.071], [-0.67, 0.322], [-0.69, 0.182], [-0.415, 0.425], [-0.415, -0.82]];
    profile(floor, steel, path, 0.061, 0, 0, 0.016).rotation.x = 0.086;
    profile(floor, rust, [[-1.58, 0.81], [-1.58, 0.086], [-1.282, 0.153], [-1.096, 0.514], [-1.02, 0.257], [-0.661, 0.82]], 0.095, 0, 0, -0.117).rotation.x = 0.096;
    tube(floor, black, [[-1.52, -0.53, -0.091], [-1.172, 0.282, 0.097], [-1.131, 0.699, 0.09], [-0.874, 1.037, -0.081]], 0.052);
    tube(floor, rust, [[-1.603, -0.425, -0.159], [-1.207, 0.197, 0.097], [-0.802, 0.542, 0.093], [-0.678, 0.853, -0.153]], 0.023);
  }
  else if (grate) {
    box(floor, steel, 1.201, 0.099, 0.133, -0.99, 0.787, -0.066);
    for (let j = -8; j <= 8; j++)
      box(floor, iron, 1.177, 0.051, 0.06, -0.99, j * 0.091 - 0.057, -0.034);
    for (let j = -2; j <= 2; j++)
      box(floor, iron, 0.024, 1.67, 0.039, -0.997 + j * 0.226, 0, -0.047);
  }
  else {
    plate(floor, iron, 1.176, 1.647, 0.073, -0.996, 0, -0.043);
    plate(floor, steel, 1.053, 1.508, 0.022, -0.996, 0, -0.012);
    corrosion(floor,-0.996,0,0.002,1.037,1.496,Math.round(z));
    for (let j = -3; j <= 3; j++)
      box(floor, iron, 0.39, 0.039, 0.007, -1.2, j * 0.124, 0.001);
    for (const t of [-1, 1])
      stud(floor, iron, -0.617, t * 0.64, 0.004, 0.042);
  }
}
function coffer(p, x, y, z, angle) {
  const { brass, black, iron, green, bone, steel, leather } = M;
  const unit = group(p, x, y, z);
  unit.rotation.y = angle;
  plate(unit, green, 0.958, 0.445, 0.597, 0, 0.23, 0, 0.051);
  plate(unit, black, 0.992, 0.091, 0.644, 0, 0.407, 0, 0.018);
  plate(unit, green, 1.012, 0.076, 0.657, 0, 0.446, 0, 0.024);
  plate(unit, iron, 1.012, 0.082, 0.657, 0, 0.045, 0, 0.022);
  plate(unit, steel, 0.243, 0.122, 0.043, -0.081, 0.236, 0.288, 0.013);
  for (let j = 0; j < 4; j++)
    box(unit, black, 0.184, 0.009, 0.004, -0.083, 0.195 + j * 0.019, 0.311);
  for (const s of [-1, 1]) {
    box(unit, iron, 0.092, 0.457, 0.633, s * 0.428, 0.234, 0);
    box(unit, iron, 0.108, 0.031, 0.654, s * 0.428, 0.479, 0);
    box(unit, leather, 0.064, 0.51, 0.667, s * 0.271, 0.256, 0);
    box(unit, brass, 0.092, 0.132, 0.063, s * 0.271, 0.363, 0.328);
    box(unit, black, 0.051, 0.082, 0.014, s * 0.271, 0.362, 0.357);
    box(unit, green, 0.031, 0.178, 0.392, s * 0.492, 0.261, 0);
    box(unit, iron, 0.093, 0.041, 0.268, s * 0.514, 0.271, 0);
    for (const t of [-1, 1])
      stud(unit, steel, s * 0.428, 0.242 + t * 0.116, 0.322, 0.022);
  }
  box(unit, bone, 0.15, 0.011, 0.337, -0.08, 0.486, 0);
  for (let j = 0; j < 3; j++)
    box(unit, iron, 0.146, 0.009, 0.018, -0.08, 0.494, 0.038 * j - 0.106);
}
function trail(p, d) {
  const { brass, black, iron, stone, parchment, steel, rust } = M;
  const rand = d.random;
  for (const [x, z, n] of [[-1.97, 2.668, 18], [1.78, 1.663, 12], [-0.56, -2.683, 8], [2.111, -3.693, 11]]) {
    for (let i = 0; i < n; i++) {
      const shell = group(p, x + rand() - 0.5, 0.027, z + rand() * 1.3 - 0.65);
      shell.rotation.y = rand() * 6.28;
      cyl(shell, brass, 0.019, 0.02, 0.097, 0, 0, 0, 7).rotation.x = Math.PI / 2;
      cyl(shell, black, 0.014, 0.014, 0.002, 0, 0, 0.049, 6).rotation.x = Math.PI / 2;
      cyl(shell, brass, 0.024, 0.024, 0.009, 0, 0, -0.051, 7).rotation.x = Math.PI / 2;
    }
  }
  const rubble = [stone, iron, steel, rust, black, iron];
  for (let i = 0; i < 148; i++) {
    const u = i % 2 === 0 ? 1 : -1;
    const x = u * (1.45 + rand() ** 2 * 2.71), z = rand() * 9.4 - 4.7, t = rand() ** 3 * 0.101 + 0.016;
    const piece = cyl(p, rubble[i % 6], t*0.451,t*0.586,t*0.39,x,0.187*t,z,4);
    piece.scale.x*=1+rand()*1.28;
    piece.rotation.set(rand() * 0.54, rand() * 6.3, rand() * 0.535);
  }
  for (let i = 0; i < 17; i++) {
    const s = i % 3 === 0 ? -1 : 1;
    const x = s * (1.92 + rand() * 1.95), z = rand() * 4.94 - 2.4;
    const page = group(p, x, 0.018, z);
    page.rotation.y = rand() * 6.28;
    box(page, parchment, 0.118, 0.005, 0.178, 0, 0, 0);
    for (let row = 0; row < 6; row++)
      box(page, rust, 0.056 + rand() * 0.021, 0.003, 0.004, 0, 0.003, -0.051 + row * 0.015);
  }
  // Brush streaks run out of the breach towards the missing crewman's kit.
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  for (let i = 0; i < 1420; i++) {
    const u = rand(), r = rand() ** 4 * 57 + 0.44;
    c.fillStyle = i % 3 === 0 ? '#47120d4a' : '#11090862';
    c.beginPath();
    c.ellipse(192 + (rand() - 0.5) * 201 + u * 145, 94 + u * (rand() * 391), r ** 0.78, r, 0.27, 0, Math.PI * 2);
    c.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const stain = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.79 });
  for (const [x, z, a] of [[1.884, -1.2, 0.2], [-2.351, 1.42, -1.5]]) {
    const smear = mesh(p, new T.PlaneGeometry(1.435, 2.21), stain, x, 0.008, z);
    smear.rotation.set(-Math.PI / 2, 0, a);
  }
}
export function deck(p, d) {
  const { black, rust, steel, iron, red } = M;
  box(p, black, 11, 0.212, 13.19, 0, -0.525, 0.657);
  box(p, black, 3.66, 0.201, 5.78, 0, -0.409, -7.883);
  for (let i = -3; i < 7; i++) {
    const z = 1.7 * i - 4.25;
    aisle(p, z, i);
    if (i >= 0) {
      for (const s of [-1, 1])
        catwalk(p, s, z, i === (s === 1 ? 2 : 3), i % 3 !== 0);
    }
  }
  for (const s of [-1, 1]) {
    for (const [x, r, m] of [[1.26, 0.077, rust], [2.05, 0.154, iron], [2.399, 0.113, red], [2.697, 0.108, steel]]) {
      rod(p, m, [x * s, -0.258, -5.31], [x * s, -0.258, 6.7], r, 8);
    }
    for (let j = 0; j < 7; j++) {
      box(p, iron, 3.27, 0.179, 0.261, s * 3.121, -0.148, j * 1.7 - 5.099);
    }
  }
  d.vents.push(point(p, -2.33, 0.048, 0.687), point(p, 2.19, 0.044, -0.881));
  coffer(p, -3.364, 0, -1.049, 0.76);
  coffer(p, -3.364, 0.514, -1.051, 0.603);
  coffer(p, -2.782, 0, -1.983, 1.249);
  coffer(p, 2.911, 0, 2.62, -0.63);
  coffer(p, 3.514, 0, 1.747, -0.876);
  coffer(p, 2.901, 0, -3.293, -0.217);
  vigil(p, d, -3.353, 1.033, -1.018, 4);
  vigil(p, d, 2.831, 0.517, -3.337, 3);
  tube(p, black, [[-4.12, 1.421, -2.48], [-3.857, 0.091, -2.38], [-2.536, 0.042, -2.78], [-1.873, 0.052, -3.41],
    [-2.109, 0.042, -3.926], [-3.577, 0.04, -3.565], [-4.51, 1.211, -3.161]], 0.047, 36);
  tube(p, black, [[4.426, 0.411, 1.41], [3.104, 0.067, 0.85], [2.521, 0.047, 1.279],
    [2.135, 0.05, 2.72], [2.897, 0.042, 3.478], [3.745, 0.077, 3.48], [3.994, 1.199, 4.32]], 0.052, 32);
  trail(p, d);
}
