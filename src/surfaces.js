import * as T from '../vendor/three.module.min.js';
// All maps are tileable and generated at startup. The damage fields are shared
// between paint finishes. Packed red/green channels store occlusion/roughness.
const N = 512;
const n = N * N;
let seed = 4271;
const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
function field(freq) {
  const grid = Float32Array.from({ length: freq * freq }, () => random() - .5);
  const data = new Float32Array(n);
  for (let y = 0; y < N; y++) {
    let v = y * freq / N, a = Math.floor(v), b = (a + 1) % freq;
    v -= a;
    v *= v * (3 - 2 * v);
    for (let x = 0; x < N; x++) {
      let u = x * freq / N, i = Math.floor(u), j = (i + 1) % freq;
      u -= i;
      u *= u * (3 - 2 * u);
      data[y * N + x] = (grid[a * freq + i] * (1 - u) + grid[a * freq + j] * u) * (1 - v)
        + (grid[b * freq + i] * (1 - u) + grid[b * freq + j] * u) * v;
    }
  }
  return data;
}
function texture(bytes) {
  const tex = new T.DataTexture(new Uint8Array(bytes.buffer), N, N, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function wearMaps() {
  const macro = field(7), spot = field(23), chip = field(71), dust = field(166);
  const height = new Float32Array(n), etch = new Float32Array(n);
  const fibreHeight = height.slice(), shellHeight = height.slice();
  const paint = new Uint8ClampedArray(n * 4), normal = paint.slice(), packed = paint.slice(), organic = paint.slice();
  const weave = paint.slice(), shell = paint.slice(), cortexNormal = paint.slice(), matte = paint.slice();
  const index = (x, y) => (x & 511) + ((y & 511) << 9);
  for (let k = 0; k < 870; k++) {
    const x = random() * N, y = random() * N, a = random() * Math.PI * 2, len = 2 + random() ** 5 * 70, fade = .15 + random() * .85;
    for (let j = 0; j < len; j += .5) {
      if (random() > .91)
        continue;
      const ix = Math.round(x + Math.cos(a) * j), iy = Math.round(y + Math.sin(a) * j);
      etch[index(ix, iy)] = fade;
      etch[index(ix + 1, iy + 1)] = -fade * .56;
    }
  }
  for (let i = 0; i < n; i++) {
    const j = i * 4, grit = random() - .5, scratch = etch[i];
    const mass = macro[i] * .64 + spot[i] * .52 + chip[i] * .33 + dust[i] * .26 + grit * .18;
    const pit = Math.min(1, Math.max(0, (mass - .266) * 9));
    const oxide = Math.min(1, Math.max(0, (mass - .14) * 9));
    const m = 204 - mass * 142 + grit * 68 + scratch * 164 + chip[i] * 49 - pit * 131;
    paint[j] = m + oxide * 21;
    paint[j + 1] = m - oxide * 19;
    paint[j + 2] = m - oxide * 37;
    // Alternating warp/weft and compressed fibres. No hard-edged scratches
    // or oxide streaks in the weave or the porous keratin.
    const x = i % N, y = Math.floor(i/N);
    const thread = (((x>>1) ^ (y>>1)) & 1) ? Math.sin(x*Math.PI/2) : Math.cos(y*Math.PI/2);
    const fiber = 184 + thread * 20 + grit * 57 + mass * 128 - pit * 112;
    organic[j] = fiber + oxide * 10;
    organic[j + 1] = fiber;
    organic[j + 2] = fiber - oxide * 20;
    fibreHeight[i] = .1*thread + .16*grit + .31*dust[i] + .18*spot[i];
    const striae = Math.sin(x*Math.PI*.25 + 14*macro[i] + 4*spot[i] + chip[i]*2);
    const fissure = Math.pow(1-Math.min(1,Math.abs(macro[i]+spot[i]*.51+chip[i]*.119+dust[i]*.045)*29),2);
    const necrosis = Math.min(1,Math.max(0,(mass-.1)*4.2));
    const calcium = 203 - mass*124 + grit*52 + striae*13 - fissure*79 - pit*58;
    shell[j] = calcium + 18*necrosis;
    shell[j+1] = calcium - 31*necrosis;
    shell[j+2] = calcium - 46*necrosis;
    shellHeight[i]=.17*grit+.057*striae+.43*chip[i]+.34*spot[i]-.21*fissure-.2*pit;
    matte[j] = 249 - pit*82;
    matte[j+1] = 231 + grit*49 + mass*84;
    matte[j+2] = 240;
    matte[j+3] = shell[j+3] = 255;
    height[i] = dust[i] * .14 + chip[i] * .29 + mass * .27 + grit * .12 - pit * .4 + scratch * .37;
    packed[j] = 253 - pit * 98 - Math.max(0, -scratch) * 65;
    packed[j + 1] = 203 + mass * 146 + grit * 70 - scratch * 131;
    packed[j + 2] = 250 - oxide * 171;
    packed[j + 3] = organic[j + 3] = paint[j + 3] = 255;
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (x + y * N) * 4;
      normal[i] = 128 + (height[index(x - 1, y)] - height[index(x + 1, y)]) * 164;
      normal[i + 1] = 128 + (height[index(x, y - 1)] - height[index(x, y + 1)]) * 164;
      normal[i + 2] = normal[i + 3] = 255;
      weave[i] = 128 + (fibreHeight[index(x - 1,y)] - fibreHeight[index(x + 1,y)]) * 161;
      weave[i+1] = 128 + (fibreHeight[index(x,y - 1)] - fibreHeight[index(x,y + 1)]) * 161;
      cortexNormal[i] = 128 + (shellHeight[index(x - 1,y)] - shellHeight[index(x + 1,y)]) * 162;
      cortexNormal[i+1] = 128 + (shellHeight[index(x,y - 1)] - shellHeight[index(x,y + 1)]) * 162;
      weave[i+2] = weave[i+3] = cortexNormal[i+2] = cortexNormal[i+3] = 255;
    }
  return { paint: texture(paint), organic: texture(organic), normal: texture(normal), packed: texture(packed),
    weave:texture(weave), shell:texture(shell), cortexNormal:texture(cortexNormal), matte:texture(matte) };
}
const maps = wearMaps();
function worn(color, metalness, rough, strength = .68, soft = false) {
  const orm=soft?maps.matte:maps.packed;
  const mat = new T.MeshStandardMaterial({
    color, metalness, roughness: rough, map: soft==='shell' ? maps.shell : soft ? maps.organic : maps.paint,
    normalMap: soft==='shell' ? maps.cortexNormal : soft ? maps.weave : maps.normal, normalScale: new T.Vector2(strength, strength),
    roughnessMap: orm, metalnessMap: orm, aoMap: orm,
    aoMapIntensity: .91
  });
  mat.userData.worn = true;
  return mat;
}
function lit(color, emissive, emissiveIntensity) {
  return new T.MeshStandardMaterial({ color, emissive, emissiveIntensity });
}
export const M = {
  black: worn(0x121316, .45, .84, .32),
  iron: worn(0x242627, .77, .65),
  steel: worn(0x595b59, .77, .57, .54),
  silver: worn(0x9b9c94, .86, .47, .45),
  brass: worn(0x897452, .78, .66, .66),
  bone: worn(0xb6ae98, .14, .83, .78, 'shell'),
  red: worn(0x642924, .03, 1, .71, true),
  leather: worn(0x49352a, .04, .72, 1.04, 'shell'),
  stone: worn(0x575652, .04, 1, 1.3, 'shell'),
  green: worn(0x434d36, .42, .82),
  flesh: worn(0x713c37, .04, .55, .96, 'shell'),
  rust: worn(0x79402b, .59, .92, 1.28),
  wax: worn(0xbda27e, .02, .87, .27, true),
  parchment: worn(0xb69f79, .02, .99, .46, true),
  lamp: lit(0xeab578, 0xffa044, 3),
  flame: lit(0xffd281, 0xff9f2e, 5),
  warning: lit(0xbe1c09, 0xff2105, 2.8)
};
for (const [name, material] of Object.entries(M))
  material.name = name;
