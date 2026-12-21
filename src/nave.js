import { M, group, box, cyl, rod, tube, ring, rng } from './kit.js';
import { arc, conduit, corrosion, festoon, impact, ogive, plate, profile, sconce, slit, stud, vigil } from './nave-parts.js';
import { deck } from './nave-deck.js';
import { censer, petition, reliquary, standard } from './nave-votive.js';
// Shoulder and shaft of one flying buttress, origin on wall at deck height.
function pier(p, d, x, back, withLamp) {
  const { iron, steel, brass, rust, black } = M;
  const w = back ? 0.94 : 0.66;
  const post = group(p, x, 0, 0);
  box(post, iron, w, 7.9, 0.663, 0, 3.95, 0.307);
  box(post, black, w * 0.913, 5.99, 0.103, 0, 3.36, 0.683);
  for (const s of [-1, 1]) {
    conduit(post, steel, s * w * 0.443, 0.661, 0.697, 5.882, 0.103);
    cyl(post, brass, 0.034, 0.034, 5.204, s * w * 0.258, 3.28, 0.754, 7);
    box(post, rust, 0.035, 5.141, 0.122, s * w * 0.24, 3.018, 0.644);
    const spur = group(post, s * w * 0.391, 0, 0);
    spur.rotation.y = -Math.PI / 2;
    profile(spur, steel, [[0.52, 0.22], [1.064, 0.22], [1.064, 0.551], [0.827, 1.088], [0.827, 1.271], [0.521, 1.469]], 0.141);
    profile(spur, iron, [[0.629, 3.254], [0.992, 3.771], [0.992, 4.191], [0.644, 4.999]], 0.124);
    for (const y of [0.381, 1.381, 3.828, 4.128])
      stud(post, brass, s * w * 0.383, y, y > 1 && y < 2 ? 0.871 : 1.087, 0.048, 0.047);
  }
  for (const [y, h, depth, m] of [
    [0.165, 0.329, 1.214, iron], [0.327, 0.076, 1.236, steel], [0.399, 0.081, 1.127, brass],
    [0.541, 0.215, 1.012, steel], [0.722, 0.104, 0.985, black], [1.371, 0.127, 0.859, steel],
    [3.771, 0.095, 1.035, brass], [3.935, 0.266, 1.064, steel], [4.103, 0.076, 1.035, brass],
    [4.255, 0.224, 0.993, iron], [5.993, 0.36, 1.094, iron]
  ]) {
    box(post, m, w + 0.176, h, depth, 0, y, depth / 2);
  }
  plate(post, steel, w * 0.47, 2.175, 0.086, 0, 2.534, 0.741);
  plate(post, black, w * 0.391, 1.954, 0.04, 0, 2.524, 0.798);
  corrosion(post,0,0.161,1.217,w+0.162,0.308,x<0?1:0);
  corrosion(post,0,0.543,1.014,w+0.159,0.206,x>0?1:0);
  corrosion(post,0,3.937,1.066,w+0.167,0.254,x<0?1:0);
  corrosion(post,0,2.527,0.822,w*0.368,1.917,x<0?1:0);
  for (let j=-1;j<=1;j++) {
    const offset=j*w*0.297, h=0.243-Math.abs(j)*0.079;
    slit(post,brass,offset,1.138,0.81,w*0.153,h,0.056);
    slit(post,black,offset,1.133,0.842,w*0.091,h-0.021,0.022);
  }
  if(back || x===0) {
    impact(post,0.118,0.165,1.222,0.147,5586);
    petition(post,back?0.306:-0.094,1.386,0.882,x<0?-0.23:0.082);
  }
  if (withLamp)
    sconce(post, d, 0, back ? 2.2 : 2.25, back ? 1.101 : 0.95, back ? 1.29 : 1);
  else {
    for (let j = -1; j <= 1; j++) {
      slit(post, brass, j * 0.082, 2.842, 0.824, 0.052, 0.927, 0.036);
      box(post, iron, 0.041, 0.869, 0.035, j * 0.082, 2.364, 0.83);
    }
  }
}
// Oscillating service rotor behind the transept's window tracery.
function turbine(p, d) {
  const { black, rust, steel, iron, brass, warning } = M;
  const unit = group(p, 0, 1.902, 0.266);
  cyl(unit, black, 1.282, 1.282, 0.255, 0, 0, -0.104, 36).rotation.x = Math.PI / 2;
  ring(unit, rust, 1.159, 0.119, 0, 0, 0.104, 40);
  ring(unit, steel, 1.115, 0.052, 0, 0, 0.201, 40);
  ring(unit, brass, 1.243, 0.029, 0, 0, 0.177, 40);
  for (let i = 0; i < 24; i++) {
    const a = Math.PI * i / 12;
    stud(unit, iron, 1.192 * Math.sin(a), 1.192 * Math.cos(a), 0.209, 0.056, 0.074);
  }
  const rotor = group(unit, 0, 0, 0.111);
  rotor.userData.dynamic = true;
  d.rotors.push(rotor);
  for (let i = 0; i < 12; i++) {
    const blade = group(rotor);
    blade.rotation.z = i * Math.PI / 6;
    profile(blade, steel, [[-0.037, 0.215], [0.034, 0.785], [0.158, 1.02], [0.429, 0.959], [0.301, 0.753], [0.102, 0.215]], 0.067).rotation.y = 0.319;
    const socket = group(unit);
    socket.rotation.z = i * Math.PI / 6;
    box(socket, warning, 0.061, 0.139, 0.037, 0, 0.947, 0.036);
  }
  for (let i = 0; i < 3; i++) {
    const brace = group(unit);
    brace.rotation.z = i * Math.PI / 3;
    box(brace, iron, 0.083, 2.257, 0.091, 0, 0, 0.274);
    box(brace, brass, 0.019, 2.272, 0.012, 0, 0, 0.321);
  }
  ring(unit, steel, 0.613, 0.041, 0, 0, 0.269);
  cyl(unit, iron, 0.347, 0.347, 0.241, 0, 0, 0.262, 18).rotation.x = Math.PI / 2;
  ring(unit, brass, 0.284, 0.033, 0, 0, 0.374, 24);
  cyl(unit, steel, 0.192, 0.238, 0.177, 0, 0, 0.398, 8).rotation.x = Math.PI / 2;
  stud(unit, iron, 0, 0, 0.491, 0.113, 0.057);
  for (const s of [-1, 1]) {
    tube(p, black, [[s * 0.514, 0.94, 0.362], [s * 0.753, 0.377, 0.491], [s * 0.779, 0.123, 0.69],
      [s * 0.981, 0.182, 0.884], [s * 1.147, 0.809, 0.575]], 0.054);
    conduit(p, rust, s * 1.18, 0.359, 0.178, 1.127, 0.109, 1);
  }
}
function transept(p, d, side) {
  const { black, brass, steel, iron, rust, stone } = M;
  box(p, black, 10.71, 8.22, 0.435, 0, 4.105, -0.222);
  for (const x of [-3.4, 0, 3.4])
    pier(p, d, x, false, x * side >= 0);
  for (const x of [-1.7, 1.7]) {
    const bay = group(p, x, 0, 0);
    plate(bay, iron, 3.176, 7.91, 0.19, 0, 4.046, 0.04);
    ogive(bay, steel, 0, 3.204, 0.319, 1.231, 1.75, 0.371, 0.524);
    ogive(bay, iron, 0, 3.204, 0.531, 1.284, 1.815, 0.24, 0.321);
    ogive(bay, brass, 0, 3.204, 0.675, 1.305, 1.846, 0.035, 0.048);
    for (const s of [-1, 1]) {
      box(bay, steel, 0.341, 3.206, 0.551, s * 1.411, 1.602, 0.318);
      cyl(bay, brass, 0.044, 0.044, 3.208, s * 1.309, 1.602, 0.653, 7);
      conduit(bay, steel, s * 0.948, 0.192, 3.339, 5.207, 0.101, 1);
    }
    const shrine = x>0;
    if (shrine) {
      for (let i = -2; i <= 2; i++) {
        const y = 4.281 - Math.abs(i) * 0.292;
        slit(bay, black, 0.422 * i, y, 0.147, 0.387, y - 0.255, 0.096);
        cyl(bay, i === 0 ? brass : rust, 0.089, 0.089, y - 0.25, 0.422 * i, (y + 0.25) / 2, 0.207, 8);
      }
      reliquary(bay, d);
      censer(bay,d,side*0.89,0.014,0.933);
      petition(bay,-0.504,0.888,0.991,-0.27);
    }
    else
      turbine(bay, d);
    sconce(bay, d, 0, 4.662, 0.653, 0.64, true);
    plate(bay, steel, 0.282, 0.767, 0.352, 0, 5.245, 0.579);
    stud(bay, brass, 0, 5.263, 0.792, 0.104, 0.142);
    for (const s of [-1, 1]) {
      const x = s * 0.754;
      slit(bay, black, x, 6.681, 0.144, 1.254, 1.217, 0.035);
      ogive(bay, steel, x, 6.681, 0.206, 0.552, 0.878, 0.101, 0.229, 6);
      for (let i = -2; i <= 2; i++) {
        const h = 1.983 - Math.abs(i) * 0.302;
        cyl(bay, stone, 0.042, 0.042, h, x + i * 0.17, 5.461 + h / 2, 0.211, 6);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      conduit(p, j === 1 ? steel : rust, s * (3.961 + j * 0.374), 0.318, 0.08, 7.701, 0.152, 4);
    if (s * side < 0)
      standard(p, d, s * 4.354, 5.468, 0.667, 1.02, 3.321);
    else {
      for (let j = 0; j < 5; j++) {
        const wall = group(p, s * 4.257, j * 0.774 + 0.473, 0.557);
        wall.rotation.z = j === 1 ? -s * 0.237 : 0;
        if (j !== 2)
          plate(wall, iron, 0.928, 0.731, 0.129, 0, 0, 0);
        if (j === 1)
          profile(wall, steel, [[-0.46, 0.29], [-0.08, 0.57], [0, 0.411], [0.32, 0.639], [0.46, 0.352]], 0.084);
      }
      festoon(p, s * 3.904, 2.302, s * 4.742, 1.854, 0.721, 0.883, 0.037);
    }
  }
  for (let j = 0; j < 3; j++) {
    const main = group(p, 0, 5.826 + j * 0.361, 0.676);
    main.rotation.z = Math.PI / 2;
    conduit(main, j === 1 ? iron : rust, 0, 0, -5.336, 5.336, 0.145, 6);
    festoon(p, -4.538, 5.811, 0.101, 5.901, 0.986, 1.208 + j * 0.307, 0.039 + j * 0.006);
    festoon(p, 0.171, 5.716, 4.947, 5.869, 1.02, 0.471 + j * 0.331, 0.046);
  }
}
function gate(p, d) {
  const { black, steel, brass, iron, rust, red } = M;
  box(p, black, 3.652, 6.521, 0.523, 0, 3.05, -0.35);
  plate(p, steel, 3.28, 3.886, 0.249, 0, 1.83, 0, 0.474);
  plate(p, black, 2.821, 3.461, 0.153, 0, 1.693, 0.111, 0.439);
  for (const s of [-1, 1]) {
    const outline = [[0.019, 0], [0.019, 0.824], [0.135, 1.022], [0.135, 1.404], [0.014, 1.497],
      [0.014, 2.932], [0.769, 2.932], [1.267, 2.391], [1.267, 0.446], [0.913, 0]];
    profile(p, iron, outline.map(([x, y]) => [s * x, y]), 0.18, 0, 0, 0.212);
    plate(p, steel, 0.612, 1.974, 0.213, s * 0.648, 1.541, 0.248, 0.12);
    box(p, red, 0.152, 1.924, 0.015, s * 0.647, 1.541, 0.359);
    for (const j of [0.661, 2.376]) {
      box(p, iron, 0.487, 0.164, 0.285, s * 1.337, j, 0.265);
      rod(p, brass, [s * 1.257, j, 0.472], [s * 0.644, j, 0.472], 0.063);
      box(p, steel, 0.281, 0.344, 0.304, s * 0.714, j, 0.361);
      stud(p, iron, s * 0.712, j, 0.519, 0.078, 0.047);
    }
    box(p, brass, 0.043, 2.063, 0.105, s * 0.201, 1.553, 0.291);
    conduit(p, rust, s * 1.541, 0.229, 0.131, 3.321, 0.114);
  }
  cyl(p, black, 0.408, 0.412, 0.137, 0, 1.532, 0.39, 16).rotation.x = Math.PI / 2;
  ring(p, brass, 0.317, 0.044, 0, 1.532, 0.482);
  stud(p, steel, 0, 1.532, 0.469, 0.166, 0.121);
  sconce(p, d, 0, 2.947, 0.502, 0.821, true);
}
function passage(p, d) {
  const { steel, black, iron, rust, brass } = M;
  gate(group(p, 0, 0, -5.9), d);
  box(p, black, 3.66, 0.419, 5.919, 0, 4.933, -3.115);
  for (const s of [-1, 1]) {
    box(p, black, 0.311, 5.098, 5.941, s * 1.971, 2.477, -2.906);
    for (let j = 0; j < 4; j++) {
      const main = group(p, s * 1.677, 0.294 + j * 0.31, 0);
      main.rotation.x = Math.PI / 2;
      conduit(main, j === 1 ? rust : steel, 0, 0, -5.343, -0.121, 0.108, 3);
    }
    sconce(p, d, s * 1.152, 1.412, -2.71, 0.811);
    vigil(p, d, s * 1.237, 0, -0.432, 3);
  }
  for (const z of [-1.414, -2.923, -4.429]) {
    ogive(p, steel, 0, 2.429, z, 1.216, 1.755, 0.571, 0.293);
    ogive(p, iron, 0, 2.429, z + 0.129, 1.242, 1.788, 0.314, 0.148);
    ogive(p, brass, 0, 2.429, z + 0.213, 1.263, 1.812, 0.043, 0.036);
    box(p, steel, 0.219, 0.371, 0.364, 0, 4.263, z + 0.093);
    for (const s of [-1, 1]) {
      box(p, iron, 0.53, 2.431, 0.279, s * 1.481, 1.216, z);
      conduit(p, steel, s * 1.274, z + 0.146, 0.236, 2.409, 0.103, 1);
      box(p, brass, 0.474, 0.041, 0.544, s * 1.437, 2.441, z);
      box(p, steel, 0.519, 0.216, 0.487, s * 1.437, 0.127, z);
    }
  }
  festoon(p, -1.527, 3.629, 1.573, 3.264, -1.169, 0.708, 0.064);
  festoon(p, -1.124, 4.091, 1.419, 3.138, -3.702, 0.603, 0.055);
}
function narthex(p, d) {
  const { iron, steel, brass, black, rust, stone } = M;
  const spring = 2.622;
  const opening = arc(1.611, 2.235, 12);
  for (const s of [-1, 1]) {
    const gap = [[1.611, 0], ...opening.map(([x, y]) => [x, y + spring]), [0, 8.01], [5.164, 8.01], [5.164, 0]];
    profile(p, iron, gap.map(([x, y]) => [x * s, y]), 0.691, 0, 0, -0.318);
    pier(p, d, s * 2.45, true, true);
    for (let j = 0; j < 4; j++)
      conduit(p, j === 0 ? steel : rust, s * (3.271 + j * 0.344), 0.14, 0.119, 7.877, 0.138, 4);
    for (let j = 0; j < 3; j++) {
      const x = s * (3.336 + j * 0.422);
      slit(p, black, x, 4.695, 0.316, 0.388, 3.814, 0.104);
      box(p, steel, 0.058, 3.601, 0.091, x, 2.786, 0.407);
    }
    standard(p, d, s * 3.746, s<0?5.283:5.057, 0.598, 1.289, s<0?4.214:3.811);
    plate(p, iron, 1.426, 0.609, 0.898, s * 3.712, 0.318, 0.481);
    box(p, steel, 1.424, 0.108, 0.973, s * 3.712, 0.647, 0.495);
    box(p, brass, 1.345, 0.024, 0.021, s * 3.718, 0.527, 0.948);
    corrosion(p,s*3.711,0.329,0.933,1.267,0.521,s>0?1:0);
    if(s<0) {
      censer(p,d,-3.418,0.702,0.674);
      petition(p,-3.322,0.623,0.997,0.193);
      vigil(p,d,-3.951,0.704,0.702,5);
    } else {
      impact(p,3.681,0.296,0.936,0.214,5577);
      vigil(p,d,3.679,0.704,0.708,5);
    }
    vigil(p, d, 2.13 * s, 0.006, 1.304, s === 1 ? 6 : 4);
    for (const [w, rad, m, z] of [[1.618, 0.113, steel, 0.158], [1.761, 0.059, brass, 0.301], [1.913, 0.108, iron, 0.351]]) {
      conduit(p, m, s * w, z, 0.111, spring, rad, 1);
    }
    box(p, steel, 0.62, 0.131, 0.763, 1.812 * s, spring + 0.036, 0.214);
    box(p, brass, 0.62, 0.041, 0.787, 1.812 * s, spring - 0.053, 0.214);
    for (let j = 0; j < 9; j++) {
      const [x, y] = arc(1.954, 2.656, 9)[j];
      stud(p, brass, x * s, y + spring, 0.656, 0.046, 0.063);
    }
  }
  ogive(p, steel, 0, spring, 0.215, 1.486, 2.088, 0.782, 0.551, 12);
  ogive(p, iron, 0, spring, 0.419, 1.573, 2.2, 0.539, 0.264, 12);
  ogive(p, brass, 0, spring, 0.572, 1.622, 2.259, 0.071, 0.064, 12);
  ogive(p, black, 0, spring, 0.578, 1.726, 2.398, 0.11, 0.088, 12);
  ogive(p, steel, 0, spring, 0.582, 1.886, 2.566, 0.188, 0.136, 12);
  ogive(p, brass, 0, spring, 0.604, 2.105, 2.84, 0.045, 0.041, 12);
  plate(p, iron, 0.623, 1.384, 0.527, 0, 5.172, 0.652, 0.212);
  plate(p, brass, 0.517, 1.075, 0.153, 0, 5.187, 0.864, 0.196);
  plate(p, steel, 0.413, 0.912, 0.142, 0, 5.194, 0.888, 0.174);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      festoon(p, s * 0.151, 5.607, s * 3.162, 4.901, 0.748, 0.683 + j * 0.348, 0.035 + j * 0.022);
    }
    slit(p, black, s * 1.723, 6.654, 0.113, 1.394, 1.573, 0.075);
    ogive(p, stone, s * 1.723, 6.654, 0.154, 0.704, 0.964, 0.085, 0.202);
    for (let j = -2; j <= 2; j++)
      box(p, steel, 0.059, 2.1 - Math.abs(j) * 0.318, s * 0.048 + 0.12, s * 1.723 + j * 0.241, 6.178, 0.213);
  }
  passage(p, d);
}
export function buildNave() {
  const root = group(null);
  const left = group(root, -4.8, 0, 0.2);
  const right = group(root, 4.8, 0, 0.2);
  const back = group(root, 0, 0, -5.1);
  left.rotation.y = Math.PI / 2;
  right.rotation.y = -Math.PI / 2;
  left.userData.dynamic = right.userData.dynamic = back.userData.dynamic = true;
  const d = { candles: [], lamps: [], alerts: [], vents: [], rotors: [], random: rng(12653) };
  deck(root, d);
  narthex(back, d);
  transept(left, d, -1);
  transept(right, d, 1);
  const { candles, lamps, alerts, vents } = d;
  return { root, left, right, back, candles, lamps, alerts, vents, tick(t) {
      for (let j = 0; j < d.rotors.length; j++)
        d.rotors[j].rotation.z = (j === 0 ? 1 : -1) * (t * 0.36 + Math.sin(t * 1.18) * 0.03);
    } };
}
