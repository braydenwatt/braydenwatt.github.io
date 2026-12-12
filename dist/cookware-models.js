import * as THREE from './vendor/three/three.module.min.js';
import { box, group, material, oval, palette, torus } from './furniture.js?v=food-polish';

export function foodMaterial(color, { roughness = .75, metalness = 0, clearcoat = 0 } = {}) {
  const key = [color, roughness, metalness, clearcoat].join(':');
  if (!finishes.has(key)) {
    finishes.set(key, new THREE.MeshPhysicalMaterial({
      color, roughness, metalness, clearcoat, clearcoatRoughness: .38,
    }));
  }
  return finishes.get(key);
}

const finishes = new Map();

export function foodMesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

export function stirringSpoon(parent) {
  const spoon = group(parent);
  spoon.name = 'Wooden stirring spoon';
  spoon.rotation.order = 'YXZ';
  oval(spoon, 0, 0, 0, .053, .014, .071, palette.wood);
  box(spoon, 0, .021, .165, .035, .026, .237, palette.honey, .012);
  return spoon;
}

export function turned(parent, profile, surface, x = 0, y = 0, z = 0, segments = 56) {
  const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
  return foodMesh(parent, new THREE.LatheGeometry(points, segments), surface, x, y, z);
}

const red = foodMaterial('#ac3027', { roughness: .32, clearcoat: .4 });
const lip = foodMaterial('#6e271c', { roughness: .42, clearcoat: .14 });
const enamel = foodMaterial('#ecd7b5', { roughness: .4, clearcoat: .23 });
const iron = foodMaterial('#33312c', { roughness: .77, metalness: .20 });
const ironInside = foodMaterial('#292923', { roughness: .56, metalness: .13 });
const wornIron = foodMaterial('#74756e', { roughness: .39, metalness: .55 });
const silicone = foodMaterial('#a44836', { roughness: .69, clearcoat: .04 });

function dutchOven(parent, radius, height) {
  const r = radius;
  const h = height;
  turned(parent, [
    [0, .009], [r * .69, .009], [r * .79, .013], [r * .855, .025],
    [r * .92, h * .14], [r * .984, h * .29], [r, h * .50],
    [r * .998, h * .74], [r * .982, h * .91], [r * .973, h * .977],
  ], red).userData.outline = true;
  turned(parent, [
    [0, h * .149], [r * .65, h * .149], [r * .778, h * .177],
    [r * .842, h * .235], [r * .899, h * .43], [r * .914, h * .78],
    [r * .923, h * .932], [r * .943, h * .981], [r * .975, h * .985],
  ], enamel).material.side = THREE.DoubleSide;
  turned(parent, [[r * .933, h * .982], [r * .944, h], [r * .976, h * 1.013], [r * .995, h * .994]], lip).material.side = THREE.DoubleSide;
  turned(parent, [[r * .985, h * .825], [r * .995, h * .845], [r * .982, h * .858]], red);

  for (const side of [-1, 1]) {
    const ear = group(parent, side * r * 1.025, h * .80, 0);
    const handle = foodMesh(ear, new THREE.TorusGeometry(r * .171, r * .058, 10, 24), red);
    handle.rotation.x = -Math.PI / 2;
    handle.scale.set(1.12, 1.40, .81);
    handle.userData.outline = true;
    for (const z of [-.135 * r, .135 * r]) {
      box(ear, -side * r * .071, -.006, z, r * .27, .029, r * .17, '#a93129', .013);
    }
  }
  return { foodY: h * .82, innerRadius: r * .894, height: h };
}

function skilletGrip(parent, r, y) {
  const sleeve = new THREE.Shape();
  sleeve.moveTo(-r * .159, -r * 1.27);
  sleeve.quadraticCurveTo(-r * .179, -r * 1.32, -r * .168, -r * 1.42);
  sleeve.bezierCurveTo(-r * .163, -r * 1.60, -r * .202, -r * 1.79, -r * .184, -r * 1.89);
  sleeve.bezierCurveTo(-r * .157, -r * 2.03, r * .155, -r * 2.03, r * .184, -r * 1.89);
  sleeve.bezierCurveTo(r * .202, -r * 1.79, r * .163, -r * 1.57, r * .168, -r * 1.42);
  sleeve.quadraticCurveTo(r * .179, -r * 1.32, r * .159, -r * 1.27);
  sleeve.closePath();
  const cover = foodMesh(parent, new THREE.ExtrudeGeometry(sleeve, {
    depth: .031, bevelEnabled: true, bevelThickness: .009, bevelSize: .008,
    bevelSegments: 4, curveSegments: 12, steps: 1,
  }), silicone, 0, y - .005, 0);
  cover.rotation.x = -Math.PI / 2;
  cover.name = 'Terracotta silicone handle cover';
  cover.userData.outline = true;
}

function skillet(parent, radius, height, enameled = false) {
  const r = radius;
  const h = height;
  const exterior = enameled ? foodMaterial('#204b80', { roughness: .40, clearcoat: .27 }) : iron;
  const interior = enameled ? foodMaterial('#243845', { roughness: .60 }) : ironInside;
  turned(parent, [
    [0, .005], [r * .76, .005], [r * .84, .012], [r * .906, .027],
    [r * .958, h * .52], [r * .997, h * .87], [r, h * .952],
    [r * .973, h], [r * .93, h * .98],
  ], exterior).userData.outline = true;
  turned(parent, [
    [0, .023], [r * .74, .023], [r * .807, .029], [r * .86, h * .49],
    [r * .906, h * .83], [r * .931, h * .99],
  ], interior).material.side = THREE.DoubleSide;

  // The cast handle flares into its attachment and widens slightly at the grip.
  const handle = new THREE.Shape();
  handle.moveTo(-.071 * r / .3, -r * .88);
  handle.bezierCurveTo(-r * .13, -r * 1.27, -r * .17, -r * 1.62, -r * .15, -r * 1.88);
  handle.quadraticCurveTo(0, -r * 2.04, r * .15, -r * 1.88);
  handle.bezierCurveTo(r * .17, -r * 1.60, r * .13, -r * 1.25, .071 * r / .3, -r * .88);
  handle.closePath();
  const hole = new THREE.Path();
  hole.absellipse(0, -r * 1.80, r * .055, r * .11, 0, Math.PI * 2, true);
  handle.holes.push(hole);
  const grip = foodMesh(parent, new THREE.ExtrudeGeometry(handle, {
    depth: .022, bevelEnabled: true, bevelThickness: .007, bevelSize: .006, bevelSegments: 3,
    curveSegments: 12, steps: 1,
  }), exterior, 0, h * .60, 0);
  grip.rotation.x = -Math.PI / 2;
  grip.userData.outline = true;
  if (enameled) {
    grip.scale.y = .86;
  } else {
    turned(parent, [[r * .999, h * .943], [r * 1.000, h * .953],
      [r * .988, h * .986], [r * .974, h * 1.004], [r * .954, h * .995]], wornIron)
      .material.side = THREE.DoubleSide;
    skilletGrip(parent, r, h * .60);
  }

  const helper = torus(parent, 0, h * .68, -r * 1.007, r * .157, r * .053, enameled ? '#204b80' : '#38352f', .18);
  helper.rotation.x = -Math.PI / 2;
  helper.scale.set(1.42, .76, .82);
  return { foodY: .025, innerRadius: r * .835, height: h };
}

function pastaPot(parent, r, h) {
  const brushed = material(palette.steel);
  const rim = foodMaterial('#cfd3cb', { roughness: .32, metalness: .65 });
  const inside = foodMaterial('#8b9694', { roughness: .44, metalness: .45 });
  turned(parent, [
    [0, .006], [r * .92, .006], [r * .969, .015], [r * .994, .038],
    [r, h * .22], [r, h * .93], [r * .983, h * .982],
  ], brushed).userData.outline = true;
  turned(parent, [
    [0, .03], [r * .83, .03], [r * .914, h * .19],
    [r * .946, h * .87], [r * .952, h * .98], [r * .979, h],
  ], inside).material.side = THREE.DoubleSide;
  const lip = foodMesh(parent, new THREE.TorusGeometry(r * .975, .010, 10, 48), rim, 0, h, 0);
  lip.rotation.x = -Math.PI / 2;
  const bottomBand = foodMesh(parent, new THREE.TorusGeometry(r * .965, .005, 8, 42), rim, 0, .036, 0);
  bottomBand.rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) {
    const ear = group(parent, side * r * 1.06, h * .74, 0);
    const handle = foodMesh(ear, new THREE.TorusGeometry(r * .181, .010, 9, 24), rim);
    handle.rotation.x = -Math.PI / 2;
    handle.scale.set(1.08, 1.29, .74);
    handle.userData.outline = true;
    for (const z of [-r * .162, r * .162]) {
      box(ear, -side * r * .06, -.006, z, .065, .029, .040, palette.steel, .011);
    }
  }
  return { foodY: h - r * .36, innerRadius: r * .93, height: h };
}

function wokHandle(parent, r, h, steel) {
  const handle = group(parent, 0, h * .80, r * .94);
  handle.rotation.x = -.16;
  handle.name = 'Wok handle';
  box(handle, 0, 0, r * .13, r * .18, .032, r * .44, '#666e6a', .013, .36);
  const collar = turned(handle, [[0, .06 * r], [.102 * r, .06 * r], [.119 * r, .10 * r],
    [.119 * r, .22 * r], [.107 * r, .24 * r], [0, .24 * r]], steel);
  collar.rotation.x = Math.PI / 2;
  const wood = foodMaterial('#ffffff', { roughness: .57, clearcoat: .08 });
  wood.vertexColors = true;
  const grip = turned(handle, [[0, .18 * r], [.106 * r, .18 * r], [.131 * r, .25 * r],
    [.145 * r, .39 * r], [.151 * r, .60 * r], [.145 * r, .82 * r],
    [.124 * r, 1.00 * r], [.092 * r, 1.06 * r], [0, 1.065 * r]], wood, 0, 0, 0, 40);
  grip.rotation.x = Math.PI / 2;
  grip.userData.outline = true;
  const points = grip.geometry.attributes.position;
  const shades = [];
  const honey = new THREE.Color('#bb7943');
  const grain = new THREE.Color('#865738');
  for (let i = 0; i < points.count; i++) {
    const angle = Math.atan2(points.getZ(i), points.getX(i));
    const t = points.getY(i) / r;
    const stripe = Math.sin(15 * angle + Math.sin(6 * angle + t * 1.6) + t * .7);
    const color = honey.clone().lerp(grain, .24 + .16 * stripe + Math.max(0, t - .85) * .8);
    shades.push(color.r, color.g, color.b);
  }
  grip.geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  const hook = foodMesh(handle, new THREE.TorusGeometry(r * .045, r * .011, 8, 20), wornIron,
    0, -.004, r * 1.086);
  hook.rotation.x = -Math.PI / 2;
}

function wok(parent, r, h) {
  const carbon = foodMaterial('#a6aeab', { roughness: .39, metalness: .49 });
  const rim = foodMaterial('#b5bebb', { roughness: .34, metalness: .64 });
  const inside = foodMaterial('#202522', { roughness: .61, metalness: .16 });
  turned(parent, [
    [0, .006], [r * .51, .006], [r * .60, .018], [r * .71, h * .22],
    [r * .83, h * .43], [r * .92, h * .68], [r, h * .975], [r * .96, h],
  ], carbon).userData.outline = true;
  turned(parent, [
    [0, .032], [r * .54, .032], [r * .65, h * .20],
    [r * .78, h * .42], [r * .89, h * .72], [r * .958, h],
  ], inside).material.side = THREE.DoubleSide;
  const rolled = foodMesh(parent, new THREE.TorusGeometry(r * .972, .0054, 8, 48), rim, 0, h * .986);
  rolled.rotation.x = -Math.PI / 2;
  wokHandle(parent, r, h, rim);
  return { foodY: h * .47, innerRadius: r * .84, height: h };
}

export function cookware(parent, kind, { diameter, height }) {
  const vessel = group(parent);
  vessel.name = kind + ' cookware';
  const radius = diameter / 2;
  switch (kind) {
    case 'dutch': return dutchOven(vessel, radius, height);
    case 'steel-pot': return pastaPot(vessel, radius, height);
    case 'wok': return wok(vessel, radius, height);
    default: return skillet(vessel, radius, height, kind === 'blue-skillet');
  }
}

export function bakingTray(parent, width, depth) {
  const tray = group(parent);
  tray.name = 'Baking tray';
  box(tray, 0, .016, 0, width, .031, depth, '#8e9895', .015, .32).userData.outline = true;
  box(tray, 0, .035, 0, width * .94, .023, depth * .92, '#bdc4bc', .011, .42);
  for (const sign of [-1, 1]) {
    box(tray, sign * (width / 2 - .011), .046, 0, .024, .044, depth, palette.steel, .009);
    box(tray, 0, .046, sign * (depth / 2 - .011), width, .044, .024, palette.steel, .009);
  }
  box(tray, 0, .049, -.008, width * .87, .005, depth * .86, '#ddcba6', .0025);
  return { tray, linerHeight: .053 };
}

export function pizzaPeel(parent, radius) {
  const peel = group(parent, 0, -0.024, 0);
  peel.name = 'Pizza peel';
  turned(peel, [
    [0, 0], [radius * 1.03, 0], [radius * 1.09, .005], [radius * 1.09, .013],
    [radius * 1.045, .023], [0, .023],
  ], material('#b8b2a5', .49));
  const handle = box(peel, 0, -.008, radius * 1.35, radius * .22, .031, radius * .83, '#947252', .015);
  handle.rotation.x = -.035;
  box(peel, 0, .002, radius * 1.04, radius * .26, .018, radius * .38, '#a8a395', .007, .34);
}
