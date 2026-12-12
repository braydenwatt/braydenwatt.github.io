import * as THREE from './vendor/three/three.module.min.js';
import { group, oval } from './furniture.js?v=food-polish';
import { bakingTray, foodMaterial, foodMesh, turned } from './cookware-models.js?v=food-polish';
import { herbLeaf, radialPoints, sculptedSurface, solid, vein } from './food-geometry.js?v=food-polish';

const speckledRim = [1, .95, 1.04, .96, 1.03, .99, 1.05, .98, .96, 1.03, .98, 1.02];

function shapeAt(radius, variation = speckledRim) {
  return radialPoints(radius, variation);
}

function tomatoSauceHeight(x, z) {
  const radius = Math.hypot(x, z);
  const meniscus = THREE.MathUtils.smoothstep(radius, .277, .311) * .006;
  const ripple = .0029 * Math.sin(x * 49 + z * 16) * Math.cos(z * 38 - x * 11);
  const pulp = .0017 * Math.sin(x * 89 - z * 38) * Math.sin(z * 77 + x * 21);
  return .064 + (ripple + pulp) * (1 - meniscus / .007) + meniscus;
}

function spaghettiStrand(parent, route, index) {
  const points = route.map(([x, z, rise]) => new THREE.Vector3(x, tomatoSauceHeight(x, z) + rise, z));
  const curve = new THREE.CatmullRomCurve3(points);
  const segments = 36;
  const sides = 8;
  const radius = .0074 + (index % 3) * .0006;
  const geometry = new THREE.TubeGeometry(curve, segments, radius, sides, false);
  const pasta = new THREE.Color(index % 3 ? '#f1c575' : '#e6aa57');
  const coated = new THREE.Color(index % 2 ? '#c35325' : '#b93d1e');
  const colors = [];
  const point = new THREE.Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    curve.getPointAt(ring / segments, point);
    const height = point.y - tomatoSauceHeight(point.x, point.z);
    const exposed = THREE.MathUtils.smoothstep(height, -.002, .022);
    const color = coated.clone().lerp(pasta, .18 + exposed * .82);
    for (let side = 0; side <= sides; side++) colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const surface = foodMaterial('#ffffff', { roughness: .58, clearcoat: .09 });
  surface.vertexColors = true;
  foodMesh(parent, geometry, surface).name = 'Spaghetti strand ' + (index + 1);
}

function meatball(parent, x, z, radius, index) {
  const geometry = new THREE.SphereGeometry(radius, 24, 16);
  const positions = geometry.attributes.position;
  const colors = [];
  const roasted = new THREE.Color('#743d23');
  const crust = new THREE.Color('#46261a');
  const sear = new THREE.Color('#ad673b');
  const glaze = new THREE.Color('#a83720');
  const center = tomatoSauceHeight(x, z) + radius * .13;
  for (let vertex = 0; vertex < positions.count; vertex++) {
    const a = positions.getX(vertex) / radius;
    const b = positions.getY(vertex) / radius;
    const c = positions.getZ(vertex) / radius;
    const grain = Math.sin(a * 20 + b * 13 + index) * Math.cos(c * 22 + a * 12);
    const lumps = Math.sin(a * 7 - c * 3 + index) * Math.cos(b * 9 + c * 4);
    const contour = 1 + .048 * lumps + .018 * grain + .018 * Math.cos(c * 16 - b * 13);
    const y = b * radius * contour * .94;
    positions.setXYZ(vertex, a * radius * contour * (1.04 - index * .018), y, c * radius * contour);
    const color = roasted.clone().lerp(crust, .13 + Math.max(0, -grain) * .64)
      .lerp(sear, Math.max(0, grain) * .59 + Math.max(0, lumps) * .14);
    color.lerp(glaze, (1 - THREE.MathUtils.smoothstep(y, -.010, .011 + .004 * lumps)) * .59);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const surface = foodMaterial('#ffffff', { roughness: .73, clearcoat: .10 });
  surface.vertexColors = true;
  const ball = foodMesh(parent, geometry, surface, x, center, z);
  ball.name = 'Browned meatball ' + (index + 1);
  ball.rotation.y = index * 1.74;
}

function spaghetti(parent) {
  const sauce = group(parent);
  sauce.name = 'Tomato sauce';
  const scarlet = new THREE.Color('#a6251b');
  const reduction = new THREE.Color('#721a15');
  const tomato = new THREE.Color('#cb4727');
  const sauceProfile = [
    { radius: 0, height: () => .034 }, { radius: 1, height: () => .041 },
    ...[1, .94, .84, .72, .61, .50, .39, .27, .15, 0].map(radius => ({
      radius, height: tomatoSauceHeight,
    })),
  ];
  sculptedSurface(sauce, shapeAt(.312, Array(16).fill(1)),
    sauceProfile, (x, y, z, edge) => {
      const swirl = Math.sin(x * 41 + z * 17) * Math.sin(z * 44 - x * 24);
      const thick = Math.cos(x * 69 + z * 30) * Math.sin(z * 66 - x * 32);
      const low = 1 - THREE.MathUtils.smoothstep(y, .061, .069);
      return scarlet.clone().lerp(reduction, Math.max(0, -swirl) * .35 + low * .13 + Math.max(0, edge - .87))
        .lerp(tomato, Math.max(0, swirl) * .36 + Math.max(0, thick) * .20);
    }, .58, .14);
  const pulp = [
    [-.199, -.062, .021], [-.066, -.210, .025], [.019, -.137, .027],
    [.197, -.155, .018], [.218, .008, .026], [.078, .084, .020],
    [.235, .120, .023], [.002, .233, .026], [-.183, .140, .021],
    [-.038, .107, .020], [-.141, -.063, .016], [.095, -.202, .022],
  ];
  for (const [i, [x, z, size]] of pulp.entries()) {
    solid(sauce, shapeAt(size, [1, .74, 1.19, .92, 1.25, .81, 1.01, .86]), .011 + (i % 3) * .001, .004,
      ['#aa2a1e', '#b23920', '#961e16'][i % 3], x, tomatoSauceHeight(x, z) - .005, z, i * .91);
  }

  const pasta = group(parent);
  pasta.name = 'Spaghetti in sauce';
  const strands = [
    [[-.23, -.12, -.017], [-.183, -.041, .019], [-.108, -.040, .024], [-.071, -.103, .007], [-.040, -.152, -.020]],
    [[-.211, -.036, -.016], [-.163, -.019, .017], [-.097, -.003, .027], [-.055, .035, .020], [-.018, .051, -.024]],
    [[-.162, -.111, -.018], [-.074, -.096, .004], [-.044, -.130, .020], [.005, -.165, .023], [.070, -.146, -.024]],
    [[-.055, -.205, -.023], [.026, -.189, .010], [.093, -.165, .018], [.093, -.116, -.009], [.089, -.068, -.017]],
    [[-.043, -.088, -.020], [.013, -.100, .013], [.044, -.068, .017], [.026, -.025, -.009], [.017, .008, -.025]],
    [[-.066, -.036, -.017], [-.030, -.012, .013], [.025, -.007, .027], [.064, -.047, .015], [.118, -.057, -.020]],
    [[.040, -.089, -.017], [.084, -.066, .017], [.082, -.021, .011], [.044, .014, -.014], [.051, .057, -.020]],
    [[.116, -.191, -.012], [.179, -.151, .016], [.220, -.088, .022], [.228, -.033, -.003], [.208, .001, -.024]],
    [[-.194, .044, -.016], [-.146, .052, .019], [-.099, .086, .019], [-.098, .133, -.010], [-.134, .159, -.020]],
    [[-.213, .099, -.019], [-.175, .140, .016], [-.124, .170, .018], [-.061, .173, -.004], [-.019, .128, -.023]],
    [[-.136, .179, -.014], [-.095, .204, .012], [-.021, .200, .020], [.049, .159, .014], [.063, .119, -.017]],
    [[-.076, .035, -.022], [-.049, .078, .016], [.011, .092, .026], [.064, .061, .010], [.086, .021, -.023]],
    [[.104, -.001, -.012], [.117, .042, .016], [.168, .077, .022], [.212, .071, .002], [.230, .037, -.019]],
    [[.096, .067, -.020], [.084, .115, .013], [.111, .166, .024], [.155, .185, .012], [.196, .153, -.020]],
    [[.005, .220, -.018], [.043, .208, .013], [.093, .201, .015], [.130, .219, -.012], [.145, .234, -.023]],
    [[-.171, -.030, -.020], [-.143, -.017, .009], [-.090, -.025, .028], [-.029, -.022, .034], [.018, .022, .006], [.037, .053, -.022]],
    [[-.096, .040, -.020], [-.106, .061, .016], [-.067, .106, .024], [-.013, .115, .007], [.018, .084, -.019]],
    [[.153, .022, -.019], [.144, .047, .010], [.180, .061, .026], [.209, .102, .016], [.176, .137, -.018]],
  ];
  strands.forEach((route, index) => spaghettiStrand(pasta, route, index));

  const meatballs = group(parent);
  meatballs.name = 'Meatballs';
  [[-.125, -.145, .057], [.152, -.082, .060], [-.174, .047, .050], [.127, .115, .055]]
    .forEach(([x, z, radius], index) => meatball(meatballs, x, z, radius, index));

  for (const [x, z, angle, length, curl] of [
    [.014, .040, -.66, .101, .018], [.011, .057, 1.95, .077, .011],
    [.040, .043, .75, .071, .015], [-.037, -.132, -.66, .051, .010],
    [.207, .103, 1.63, .055, .012],
  ]) herbLeaf(parent, x, tomatoSauceHeight(x, z) + .017, z, length * .52, length, angle, '#487a37', curl);

  for (const [x, z, rotation, rise] of [
    [-.048, -.053, .4, .006], [.049, -.104, -.62, .005], [-.022, .095, .8, .004],
    [.131, .110, -.12, .058], [.182, .018, -1.24, .004], [-.149, -.126, .74, .058],
    [.060, .159, -.59, .006], [-.131, .180, .87, .009],
  ]) {
    solid(parent, [[-.008, -.005], [.014, -.004], [.017, .001], [.006, .005], [-.012, .003]],
      .0027, .0005, '#f0deb4', x, tomatoSauceHeight(x, z) + rise, z, rotation, false);
  }
}

function broccoli(parent, x, y, z, rotation, scale) {
  const sprout = group(parent, x, y, z, rotation);
  sprout.userData.toss = true;
  sprout.scale.setScalar(scale);
  sprout.rotation.z = .24;
  const stems = [
    [[-.008, .004, -.007], [0, .029, 0], [.007, .050, -.004]],
    [[0, .020, 0], [-.016, .042, .005], [-.020, .055, .008]],
    [[0, .025, 0], [.014, .045, .011], [.024, .049, .014]],
  ];
  for (const stem of stems) vein(sprout, stem, .0065, '#71964a');
  for (const [fx, fy, fz, width, shade] of [
    [-.024, .055, .009, .017, '#416a35'], [-.007, .064, -.009, .020, '#527a38'],
    [.017, .058, -.011, .018, '#3c6433'], [.025, .050, .017, .016, '#578441'],
    [.004, .053, .022, .017, '#4d7737'],
    [-.022, .063, .011, .008, '#658a44'], [-.002, .077, -.009, .008, '#668843'],
    [.017, .067, -.014, .009, '#4b7639'], [.029, .060, .012, .008, '#68934a'],
  ]) oval(sprout, fx, fy, fz, width, width * .78, width * .89, shade);
}

const pepperStrip = [
  [-.048, .008], [-.035, -.016], [-.005, -.027], [.027, -.024], [.047, -.011],
  [.045, -.001], [.026, -.010], [.006, -.012], [-.020, -.004], [-.035, .015],
];

function stirFry(parent) {
  turned(parent, [[.21, .005], [.184, .002], [.12, 0], [0, 0]], foodMaterial('#4e3525', {
    roughness: .53, clearcoat: .15,
  })).material.side = THREE.DoubleSide;

  const chicken = [
    [-.063, -.139, .027, .43], [.075, -.111, .041, -.67], [.158, -.030, .035, 2.1],
    [-.142, -.008, .043, -.91], [-.017, -.016, .044, .14], [.048, .066, .040, .77],
    [-.109, .084, .037, .82], [.137, .118, .031, -.40], [-.012, .168, .031, -1.25],
  ];
  chicken.forEach(([x, z, height, turn], i) => {
    const y = Math.hypot(x, z) * .15;
    const bite = group(parent, x, y - .003, z);
    bite.userData.toss = true;
    const piece = solid(bite, [[-.041, -.015], [-.020, -.025], [.020, -.030], [.041, -.009],
      [.032, .018], [.009, .023], [-.027, .016]], height, .007,
      [foodMaterial(i % 2 ? '#ddb37e' : '#d7a36d'), foodMaterial('#99613c')],
      0, 0, 0, turn, i % 3 !== 0);
    piece.scale.x = i % 2 ? .95 : 1.08;
    solid(bite, shapeAt(.012, [1, .6, 1.18, .81, .91, .72, 1.02]), .0027, 0, '#a16b40',
      -.009, height + .001, .003, turn);
  });

  for (const [x, z, turn, shade, lift] of [
    [-.137, -.102, -.49, '#c2462e', .037], [-.105, -.078, -.8, '#dba536', .044],
    [.004, -.155, 1.04, '#d64d31', .038], [.099, -.108, .35, '#e2b144', .038],
    [.162, .035, -1.24, '#d0482d', .043], [.117, .090, .96, '#dcaf3c', .045],
    [-.083, .038, -.7, '#d45135', .047], [-.045, .068, .83, '#dfac3e', .039],
    [.025, .128, -1.12, '#ce4830', .044], [-.130, .113, .5, '#e0af3c', .053],
    [.081, .002, -.73, '#d24c31', .046], [.104, .051, .57, '#e6b743', .043],
    [-.187, -.008, -1.03, '#bf392a', .059], [.022, .155, 1.30, '#e1ae36', .045],
    [-.059, -.183, .53, '#bd3f2a', .055], [.178, -.066, .8, '#e3b134', .061],
  ]) {
    const strip = solid(parent, pepperStrip, .018, .0052,
      foodMaterial(shade, { roughness: .49, clearcoat: .15 }), x, lift, z, turn);
    strip.scale.set(1.18, 1, 1.16);
    strip.userData.toss = true;
  }

  for (const [x, z, turn, scale] of [
    [-.174, -.040, .7, .91], [-.026, -.115, -.40, 1.10], [.123, -.114, -.90, .88],
    [.164, .073, .85, .91], [-.028, .065, .22, 1.16], [-.116, .135, 1.8, 1.05],
    [.051, .185, .54, .95],
  ]) broccoli(parent, x, .024 + Math.hypot(x, z) * .105, z, turn, scale);

  for (const [x, z, turn] of [[-.115, -.146, .73], [.055, -.146, 1.64], [.188, -.056, .42],
    [-.181, .045, -.16], [.029, .033, -.27], [-.056, .147, .78], [.078, .159, -.89]]) {
    solid(parent, [[-.028, -.004], [.020, -.007], [.030, .002], [.010, .007], [-.025, .005]],
      .012, .0028, '#dc8037', x, .036 + Math.hypot(x, z) * .07, z, turn, false).userData.toss = true;
  }
}

function shakshuka(parent) {
  const sauce = foodMaterial('#ac3524', { roughness: .55, clearcoat: .14 });
  const surface = turned(parent, [[.257, .039], [.250, .035], [.223, .030], [.12, .029], [0, .029]], sauce);
  surface.name = 'Shakshuka sauce';
  surface.material.side = THREE.DoubleSide;
  for (const [x, z, radius, turn] of [[-.171, -.083, .041, 1.21], [-.080, -.184, .042, 1.81],
    [.066, -.188, .045, -.68], [.180, -.098, .035, 1.32], [.165, .031, .037, -.78],
    [.164, .122, .037, .57], [.058, .185, .045, .52], [-.084, .182, .044, -.6], [-.186, .093, .034, -.30],
    [-.028, -.017, .061, .70], [.018, .101, .045, -.4]]) {
    solid(parent, shapeAt(radius, [1, .71, 1.09, .83, 1.04, .73, 1.12, .89]),
      .010, .0025, turn > .5 ? '#c6502f' : '#933720', x, .030, z, turn);
  }

  const white = foodMaterial('#f2e5c8', { roughness: .66, clearcoat: .09 });
  const yolk = foodMaterial('#eeb450', { roughness: .36, clearcoat: .29 });
  const eggs = [[-.090, -.089, .092, -.20], [.104, -.072, .080, .63], [-.025, .099, .096, 1.7]];
  eggs.forEach(([x, z, r, turn], i) => {
    const egg = group(parent, x, .038, z, turn);
    const fringe = shapeAt(r, [1, .91, 1.12, .78, 1.03, .86, 1.11, .78, 1.03, .92, 1.14, .88]);
    solid(egg, fringe, .014, .0045, white, 0, 0, 0);
    const cap = turned(egg, [
      [0, .016], [.025, .016], [.038, .020], [.042, .030], [.039, .042],
      [.032, .050], [.021, .056], [0, .059],
    ], yolk, -.006 + i * .003, 0, i % 2 ? .008 : -.005, 38);
    cap.scale.set(1 - i * .04, 1, .98 + i * .012);
  });

  for (const [x, z, turn, shade] of [[-.166, -.040, .45, '#4a7235'], [.017, -.158, -.43, '#68883e'],
    [.166, .007, -1.04, '#567e38'], [.108, .119, 1.09, '#698940'], [-.116, .148, .48, '#4b7332'],
    [-.018, .192, 1.2, '#63853e'], [-.031, -.014, -.89, '#547d36']]) {
    herbLeaf(parent, x, .048, z, .019, .031, turn, shade, .004);
  }
}

export function smashPatty(parent, radius, variation) {
  const beef = new THREE.Color('#57321e');
  const bark = new THREE.Color('#291b16');
  const heat = new THREE.Color('#9a5a31');
  const ripple = Array.from({ length: 36 }, (_, i) =>
    1 + .065 * Math.sin(i * 1.61 + variation) + .038 * Math.cos(i * 2.71) + .052 * Math.sin(i * .47));
  const profile = [
    { radius: 0, height: () => .001 }, { radius: .93, height: () => .001 },
    { radius: 1.025, height: (x, z) => .006 + .003 * Math.sin(x * 310 + z * 163) },
    { radius: .98, height: (x, z) => .014 + .004 * Math.sin(x * 196 - z * 143) },
    ...[.90, .77, .60, .42, .25, .10, 0].map(fraction => ({
      radius: fraction, height: (x, z) => .023 + .0035 * Math.sin(x * 250 + z * 71) * Math.cos(z * 189 - x * 37),
    })),
  ];
  const mesh = sculptedSurface(parent, shapeAt(radius, ripple), profile, (x, y, z, edge) => {
    const char = Math.max(0, Math.cos(x * 119 + z * 175 + variation) * Math.sin(z * 99 - x * 229));
    return beef.clone().lerp(heat, char * .63).lerp(bark, Math.max(0, edge - .7) * 1.65 + (1 - y / .029) * .31);
  }, .82);
  mesh.userData.outline = true;
  return mesh;
}

function pattySurface(patty, slice, size) {
  slice.updateWorldMatrix(true, false);
  patty.updateWorldMatrix(true, false);
  const transform = slice.matrixWorld.clone().invert().multiply(patty.matrixWorld);
  const { position } = patty.geometry.attributes;
  const indices = patty.geometry.index.array;
  const points = Array.from({ length: position.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(transform));
  // Bin the triangles so each sample checks only the meat directly beneath it.
  const cellSize = size / 6;
  const cell = value => Math.floor(value / cellSize);
  const key = (x, z) => x + ',' + z;
  const bins = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const a = points[indices[i]];
    const b = points[indices[i + 1]];
    const c = points[indices[i + 2]];
    const maxX = cell(Math.max(a.x, b.x, c.x));
    const maxZ = cell(Math.max(a.z, b.z, c.z));
    for (let x = cell(Math.min(a.x, b.x, c.x)); x <= maxX; x++) {
      for (let z = cell(Math.min(a.z, b.z, c.z)); z <= maxZ; z++) {
        const id = key(x, z);
        if (!bins.has(id)) bins.set(id, []);
        bins.get(id).push([a, b, c]);
      }
    }
  }
  const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  const hit = new THREE.Vector3();
  return (x, z) => {
    ray.origin.set(x, .12, z);
    let height = 0;
    for (const [a, b, c] of bins.get(key(cell(x), cell(z))) ?? []) {
      if (ray.intersectTriangle(a, b, c, true, hit)) height = Math.max(height, hit.y);
    }
    return height;
  };
}

export function americanCheese(parent, patty, size, turn, variant) {
  const slice = group(parent, 0, 0, 0, turn);
  slice.name = 'Melted American cheese';
  const pattyHeight = pattySurface(patty, slice, size);
  const vertices = [];
  const shades = [];
  const indices = [];
  const count = 37;
  const thickness = .0023;
  const clearance = .0033;
  const gold = new THREE.Color('#f6b53f');
  const edge = new THREE.Color('#d38321');
  for (let row = 0; row < count; row++) {
    const v = row / (count - 1) * 2 - 1;
    for (let column = 0; column < count; column++) {
      const u = column / (count - 1) * 2 - 1;
      const fold = Math.sin(u * 5 + v * 6 + variant);
      const fall = THREE.MathUtils.smoothstep(Math.hypot(u, v), .98, 1.42);
      const x = u * size * .5 * (1 - .04 * Math.abs(v) ** 5) + fall * .005 * fold;
      const z = v * size * .5 * (1 - .04 * Math.abs(u) ** 5) + fall * .007 * Math.sin(u * 4 - v * 5);
      const height = pattyHeight(x, z);
      const shoulder = pattyHeight(x * .94, z * .94);
      const ripple = .0012 * Math.sin(u * 6 - variant) * Math.cos(v * 5);
      const drape = .026 - fall * (.024 + .004 * fold) + ripple;
      // Follow the actual surface under the slice. The inset sample supports the
      // overhang as it curls down past the irregular edge.
      const underside = Math.max(.003, height + clearance, shoulder - .0015, drape);
      vertices.push(x, underside + thickness, z);
      const color = gold.clone().lerp(edge, fall * .31 + .05 * Math.cos(u * 4 - v * 8));
      shades.push(color.r, color.g, color.b);
      if (row && column) {
        const node = row * count + column;
        indices.push(node - count - 1, node - 1, node - count, node - count, node - 1, node);
      }
    }
  }
  const skin = count * count;
  const top = indices.slice();
  const perimeter = [];
  for (let i = 0; i < count - 1; i++) perimeter.push(i);
  for (let i = 0; i < count - 1; i++) perimeter.push(i * count + count - 1);
  for (let i = count - 1; i > 0; i--) perimeter.push((count - 1) * count + i);
  for (let i = count - 1; i > 0; i--) perimeter.push(i * count);
  for (let vertex = 0; vertex < skin; vertex++) {
    const p = vertex * 3;
    vertices.push(vertices[p], vertices[p + 1] - thickness, vertices[p + 2]);
    shades.push(shades[p] * .91, shades[p + 1] * .91, shades[p + 2] * .91);
  }
  for (let index = 0; index < top.length; index += 3) {
    indices.push(top[index] + skin, top[index + 2] + skin, top[index + 1] + skin);
  }
  for (const [i, current] of perimeter.entries()) {
    const next = perimeter[(i + 1) % perimeter.length];
    indices.push(current, next, current + skin, next, next + skin, current + skin);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const surface = foodMaterial('#ffffff', { roughness: .46, clearcoat: .15 });
  surface.vertexColors = true;
  surface.side = THREE.DoubleSide;
  foodMesh(slice, geometry, surface);
}

export function briocheHalf(parent, radius, crown, variation) {
  const crumb = new THREE.Color('#e8b975');
  const toasted = new THREE.Color('#88441e');
  const glaze = new THREE.Color('#b87230');
  const rim = shapeAt(radius, speckledRim.map((point, i) => point + Math.cos(i * 2.7 + variation) * .025));
  const height = crown ? .070 : .034;
  const profile = [
    { radius: 0, height: () => 0 }, { radius: .78, height: () => 0 },
    { radius: .96, height: () => height * .20 }, { radius: 1.02, height: () => height * .60 },
    { radius: .96, height: () => height * (crown ? .76 : .89) },
    ...[.83, .64, .39, .17, 0].map(at => ({
      radius: at, height: (x, z) => height * (crown ? 1 - at ** 2 * .28 : 1) +
        .0015 * Math.cos(x * 131 + z * 99 + variation),
    })),
  ];
  const mesh = sculptedSurface(parent, rim, profile, (x, y, z, at) => {
    const spot = .5 + .5 * Math.sin(x * 117 - z * 74 + variation) * Math.cos(z * 92 + x * 49);
    if (y < height * .57) return crumb.clone().lerp(glaze, y / height + spot * .19);
    if (crown) return glaze.clone().lerp(toasted, .18 + spot * .27 + (1 - at) * .20);
    return crumb.clone().lerp(toasted, .24 + spot ** 2 * .40 + THREE.MathUtils.smoothstep(at, .74, 1) * .29);
  }, crown ? .49 : .79, crown ? .18 : 0);
  mesh.userData.outline = true;
}

function burgers(parent) {
  for (const [x, turn, variation] of [[-.116, -.23, 1], [.112, .41, 4]]) {
    const assembly = group(parent, x, 0, -.119 + variation * .008);
    assembly.name = 'Burger assembly';
    const patty = group(assembly);
    patty.name = 'Smash patty';
    const meat = smashPatty(patty, .102, variation);
    americanCheese(assembly, meat, .174, turn, variation);
    const bun = group(parent, x * .94, 0, .122 + variation * .007, -turn);
    bun.name = variation === 1 ? 'Brioche crown' : 'Toasting brioche heel';
    briocheHalf(bun, variation === 1 ? .091 : .095, variation === 1, variation);
  }
}

function pancake(parent, radius, thickness, variation) {
  const batter = new THREE.Color('#e2b376');
  const amber = new THREE.Color('#ab602b');
  const brown = new THREE.Color('#88441c');
  const r = shapeAt(radius, speckledRim.map((value, i) => value + .021 * Math.cos(i * 2 + variation)));
  const ring = [
    { radius: 0, height: () => 0 }, { radius: .84, height: () => 0 },
    { radius: .986, height: () => thickness * .27 }, { radius: 1, height: () => thickness * .63 },
    { radius: .94, height: () => thickness * .91 },
    ...[.85, .75, .65, .55, .45, .35, .22, .1, 0].map(at => ({
      radius: at, height: (x, z) => thickness + .0019 * Math.sin(x * 116 + z * 128) * Math.cos(x * 72 - z * 156),
    })),
  ];
  const surface = sculptedSurface(parent, r, ring, (x, y, z, at) => {
    const baked = Math.max(0, Math.sin(x * 100 + z * 157 + variation) * Math.cos(z * 149 - x * 46) - .09);
    const bakedCenter = (1 - THREE.MathUtils.smoothstep(at, .61, 1)) * .39;
    return batter.clone().lerp(amber, bakedCenter + baked * .32 + (y >= thickness * .89 ? .47 : 0))
      .lerp(brown, baked * .33);
  }, .80);
  surface.userData.outline = true;
  for (const [x, z, dim] of [[-.036, -.022, .0058], [.039, .027, .0047], [.015, -.052, .0045],
    [-.045, .037, .0040], [-.016, .054, .0033], [.046, -.024, .0036]]) {
    const bubble = oval(parent, x, thickness + .0013, z, dim, .0010, dim * .7, '#ac7744');
    bubble.rotation.y = variation;
  }
}

function blueberry(parent, x, y, z, radius) {
  const fruit = oval(parent, x, y - radius * .28, z, radius, radius * .75, radius * .90, '#394760');
  fruit.material = foodMaterial('#405579', { roughness: .61, clearcoat: .05 });
  solid(parent, shapeAt(radius * .28, [1, .65, 1, .66, 1, .65, 1, .68, 1, .63]),
    .0012, 0, '#27344e', x, y + radius * .45, z);
}

function blueberryPancakes(parent) {
  const arrangement = [[-.100, -.115, .093, .028, .3], [.103, -.070, .092, .030, 2.0], [-.005, .122, .100, .032, 1.1]];
  const berries = [
    [[-.030, -.010, .014], [.021, -.028, .012], [.031, .027, .014], [-.008, .036, .011]],
    [[-.041, -.027, .012], [.014, -.013, .016], [.030, .039, .013], [-.029, .025, .014]],
    [[-.033, -.021, .016], [.016, -.038, .012], [.041, .015, .015], [-.015, .041, .014]],
  ];
  arrangement.forEach(([x, z, radius, thickness, phase], i) => {
    const cake = group(parent, x, 0, z, phase);
    cake.name = 'Blueberry pancake ' + (i + 1);
    pancake(cake, radius, thickness, phase);
    for (const [bx, bz, size] of berries[i]) blueberry(cake, bx, thickness, bz, size);
  });
}

function cookie(parent, radius, height, variant) {
  const golden = new THREE.Color('#cf9354');
  const browned = new THREE.Color('#a36335');
  const flour = new THREE.Color('#dfad70');
  const profile = [
    { radius: 0, height: () => 0 }, { radius: .88, height: () => 0 },
    { radius: .99, height: () => height * .32 }, { radius: 1, height: () => height * .55 },
    { radius: .94, height: () => height * .78 },
    ...[.85, .72, .61, .53, .42, .34, .22, .12, 0].map(at => ({
      radius: at, height: (x, z) => height - at * height * .21 +
        .0023 * Math.sin(x * 147 + z * 161 + variant) * Math.cos(z * 165 - x * 77),
    })),
  ];
  sculptedSurface(parent, shapeAt(radius, speckledRim.map((r, i) => r + Math.sin(i * 2.4 + variant) * .039)),
    profile, (x, y, z, at) => {
      const tint = Math.abs(Math.cos(x * 94 + z * 103 + variant) * Math.sin(z * 92 - x * 140)) * .32;
      const edge = THREE.MathUtils.smoothstep(at, .64, 1) * .71;
      return golden.clone().lerp(flour, tint).lerp(browned, edge + tint * .25);
    }, .86);

  for (let i = 0; i < 7; i++) {
    const turn = i * 2.39996 + variant;
    const r = radius * (.22 + (i % 4) * .18);
    const cx = Math.cos(turn) * r;
    const cz = Math.sin(turn) * r;
    const size = .008 + (i % 3) * .0029;
    const chunk = solid(parent, [[-size, -.004], [-size * .3, -size], [size * .63, -size * .62],
      [size, .003], [size * .48, size * .72], [-size * .65, size * .52]],
      .0053 + (i % 2) * .002, .0010, i % 3 ? '#543624' : '#39271f', cx,
      height - height * r / radius * .21 - .0026, cz, turn, false);
    chunk.scale.z = .84 + (i % 3) * .13;
  }
  for (const turn of [variant + .7, variant + 3.56]) {
    const crack = group(parent, 0, 0, 0, turn);
    const y = height * .85;
    vein(crack, [[.037, y + .003, -.004], [.047, y + .002, .003], [.057, y, .001],
      [.068, y - .002, .01]], .001, '#966236');
  }
}

function cookies(parent) {
  const { tray, linerHeight } = bakingTray(parent, .82, .53);
  const positions = [[-.255, -.130, .098], [0, -.128, .096], [.249, -.124, .095],
    [-.246, .126, .098], [.004, .124, .100], [.248, .127, .093]];
  positions.forEach(([x, z, radius], i) =>
    cookie(group(tray, x, linerHeight, z, i * .96), radius, .024 + (i % 3) * .0028, i * 1.31));
}

export const additionalFood = {
  spaghetti,
  'stir-fry': stirFry,
  shakshuka,
  'smash-burgers': burgers,
  pancakes: blueberryPancakes,
  'chocolate-chip-cookies': cookies,
};
