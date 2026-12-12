import * as THREE from './vendor/three/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';
import { GRIDDLE_PLATE, OVEN_RACK, RANGE_BURNERS } from './kitchen-layout.js?v=food-polish';

export const palette = {
  steel: '#c9cbca', edge: '#e0dfd8', steelDark: '#a5aaa9', seam: '#57605f',
  black: '#293233', grate: '#42494a', glass: '#242b2a', rubber: '#344040',
  copper: '#bc7653', copperDark: '#8c5139', brass: '#a98052',
  wood: '#c99863', endgrain: '#8a5d39', honey: '#ddb782',
  cream: '#e9dbc1', linen: '#d7cdb4', leaf: '#62784e', newLeaf: '#8e9c63',
};

const geometries = new Map();
const materials = new Map();
let steelGrain = null;

function brushedGrain() {
  if (steelGrain) return steelGrain;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const image = context.createImageData(128, 128);
  let state = 83;
  function noise() {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  }
  for (let y = 0; y < 128; y++) {
    const line = 242 + noise() * 10;
    for (let x = 0; x < 128; x++) {
      const value = line + noise() * 2;
      const offset = (y * 128 + x) * 4;
      image.data[offset] = value;
      image.data[offset + 1] = value;
      image.data[offset + 2] = value;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  steelGrain = new THREE.CanvasTexture(canvas);
  steelGrain.colorSpace = THREE.SRGBColorSpace;
  steelGrain.wrapS = steelGrain.wrapT = THREE.RepeatWrapping;
  steelGrain.repeat.set(1, 1.6);
  steelGrain.anisotropy = 4;
  return steelGrain;
}

export function material(color, sheen = 0) {
  const key = color + ':' + sheen;
  if (!materials.has(key)) {
    const brushed = color === palette.steel || color === palette.edge || color === palette.steelDark;
    materials.set(key, new THREE.MeshStandardMaterial({
      color,
      roughness: brushed ? .37 : sheen ? .46 : .88,
      metalness: brushed ? .58 : sheen,
      map: brushed ? brushedGrain() : null,
    }));
  }
  return materials.get(key);
}

function mesh(parent, geometry, color, x, y, z, sheen = 0) {
  const piece = new THREE.Mesh(geometry, material(color, sheen));
  piece.position.set(x, y, z);
  piece.castShadow = true;
  piece.receiveShadow = true;
  parent.add(piece);
  return piece;
}

export function box(parent, x, y, z, w, h, d, color, radius = .035, sheen = 0) {
  const bevel = Math.min(radius, Math.min(w, h, d) / 2);
  const key = [w, h, d, bevel].join('/');
  if (!geometries.has(key)) {
    geometries.set(key, bevel ? new RoundedBoxGeometry(w, h, d, 2, bevel) : new THREE.BoxGeometry(w, h, d));
  }
  return mesh(parent, geometries.get(key), color, x, y, z, sheen);
}

export function cylinder(parent, x, y, z, top, bottom, height, color, sheen = 0) {
  const key = ['cylinder', top, bottom, height].join('/');
  if (!geometries.has(key)) geometries.set(key, new THREE.CylinderGeometry(top, bottom, height, 24));
  return mesh(parent, geometries.get(key), color, x, y, z, sheen);
}

export function torus(parent, x, y, z, radius, tube, color, sheen = 0, arc = Math.PI * 2) {
  const geometry = new THREE.TorusGeometry(radius, tube, 9, 35, arc);
  return mesh(parent, geometry, color, x, y, z, sheen);
}

export function oval(parent, x, y, z, w, h, d, color) {
  if (!geometries.has('oval')) geometries.set('oval', new THREE.SphereGeometry(1, 14, 10));
  const result = mesh(parent, geometries.get('oval'), color, x, y, z);
  result.scale.set(w, h, d);
  return result;
}

export function group(parent, x = 0, y = 0, z = 0, rotation = 0) {
  const result = new THREE.Group();
  result.position.set(x, y, z);
  result.rotation.y = rotation;
  parent.add(result);
  return result;
}

const p = palette;

function legs(parent, width, depth, height) {
  for (const x of [-width / 2 + .11, width / 2 - .11]) {
    for (const z of [-depth / 2 + .11, depth / 2 - .11]) {
      cylinder(parent, x, height / 2 + .04, z, .046, .046, height, p.steelDark);
      cylinder(parent, x, .066, z, .057, .056, .07, p.rubber);
    }
  }
}

export function prepCounter(parent, x, z, width, depth, { rotation = 0, sink = false, lowerShelf = true } = {}) {
  const table = group(parent, x, 0, z, rotation);
  legs(table, width, depth, 1.17);
  if (lowerShelf) box(table, 0, .31, 0, width - .09, .058, depth - .1, p.steelDark, .023);
  box(table, 0, 1.108, depth / 2 - .053, width - .04, .133, .076, p.steelDark, .017);
  if (sink) {
    sinkTop(table, width, depth);
  } else {
    box(table, 0, 1.194, 0, width + .065, .097, depth + .064, p.steel, .033);
    box(table, 0, 1.188, depth / 2 + .032, width - .02, .033, .018, p.edge, .008);
  }
  return table;
}

function sinkTop(table, width, depth) {
  const basinWidth = .97;
  const basinDepth = .67;
  const middle = .085;
  const sideWidth = (width + .065 - basinWidth) / 2;
  const edgeDepth = (depth + .064 - basinDepth) / 2;
  box(table, middle - (basinWidth + sideWidth) / 2 - .045, 1.194, 0, sideWidth + .09, .097, depth + .064, p.steel);
  box(table, middle + (basinWidth + sideWidth) / 2 - .045, 1.194, 0, sideWidth - .09, .097, depth + .064, p.steel);
  for (const sign of [-1, 1]) {
    box(table, middle, 1.194, sign * (basinDepth + edgeDepth) / 2, basinWidth + .022, .095, edgeDepth, p.steel);
    box(table, middle + sign * .487, 1.092, 0, .035, .267, .67, p.steelDark, .018);
    box(table, middle, 1.092, sign * .333, .97, .267, .035, p.steelDark, .018);
  }
  box(table, middle, .956, 0, .998, .045, .696, p.steelDark, .033);
  box(table, middle, .985, 0, .897, .035, .594, '#798783', .037, .30);
  cylinder(table, middle, 1.008, .035, .060, .06, .014, p.black, .23);
  cylinder(table, middle, 1.012, .035, .039, .039, .013, p.steel);
  const deckLeft = -(width + .065) / 2;
  const drainboard = middle - basinWidth / 2 - deckLeft;
  for (const fraction of [.22, .43, .64]) {
    box(table, deckLeft + drainboard * fraction, 1.246, .008, .012, .012, .52, p.edge, .006);
  }
  const tapZ = -Math.min(.429, (basinDepth + edgeDepth) / 2);
  const flange = Math.min(.078, edgeDepth / 2 - .007);
  const faucet = group(table, middle, 0, tapZ);
  faucet.name = 'Faucet';
  cylinder(faucet, 0, 1.267, 0, flange, flange + .004, .056, p.steel).userData.outline = true;
  cylinder(faucet, 0, 1.44, 0, .026, .030, .34, p.edge).userData.outline = true;
  const spout = torus(faucet, 0, 1.61, .156, .156, .025, p.edge, .38, Math.PI);
  spout.rotation.y = Math.PI / 2;
  const outlet = cylinder(faucet, 0, 1.572, .312, .030, .031, .065, p.steel);
  outlet.name = 'Faucet outlet';
  outlet.userData.outline = true;
  spout.userData.outline = true;
  cylinder(faucet, .20, 1.27, 0, .037, .046, .07, p.edge).userData.outline = true;
}

function trayOven(oven, center, opened = false) {
  const inside = '#444944';
  const frame = group(oven);
  box(frame, center, .267, 0, 1.202, .137, 1.43, p.steelDark, .030).userData.outline = true;
  box(frame, center, .886, 0, 1.202, .109, 1.43, p.steelDark, .031).userData.outline = true;
  box(oven, center, .564, -.666, 1.193, .526, .116, inside, .025);
  for (const side of [-1, 1]) {
    box(frame, center + side * .56, .587, .052, .104, .525, 1.47, p.steelDark, .026).userData.outline = true;
    box(oven, center + side * .499, .578, .06, .027, .489, 1.41, inside, .009);
    box(oven, center + side * .466, OVEN_RACK.height - .024, .213, .047, .030, 1.35, p.steel, .013);
  }
  box(oven, center, .791, .123, .90, .030, 1.12, inside, .012);
  box(oven, center, .338, .114, .91, .031, 1.16, '#5e6055', .012);
  for (let index = 0; index < 12; index++) {
    const x = center - .438 + index * .080;
    box(oven, x, OVEN_RACK.height - .009, .232, .017, .018, 1.305, p.steel, .005);
  }
  for (const z of [-.399, .557, .874]) {
    box(oven, center, OVEN_RACK.height - .009, z, .955, .025, .024, p.edge, .008);
  }

  const door = group(oven, center, .26, .797);
  door.name = 'Oven door hinge';
  door.rotation.x = opened ? 1.48 : 0;
  for (const x of [-.549, .549]) box(door, x, .306, 0, .159, .617, .075, p.steelDark, .023).userData.outline = true;
  for (const y of [.059, .553]) box(door, 0, y, 0, .957, .129, .075, p.steel, .019).userData.outline = true;
  const glass = box(door, 0, .305, .003, .961, .370, .017, p.glass, .016);
  glass.material = new THREE.MeshPhysicalMaterial({
    color: '#454943', metalness: .08, roughness: .23, transparent: true, opacity: .41, depthWrite: false,
  });
  glass.userData.ownedMaterial = true;
  glass.castShadow = false;
  const highlight = new THREE.Shape();
  highlight.moveTo(-.451, -.046);
  highlight.lineTo(.232, .169);
  highlight.lineTo(.431, .169);
  highlight.lineTo(-.451, -.082);
  highlight.closePath();
  const reflection = new THREE.Mesh(new THREE.ShapeGeometry(highlight), new THREE.MeshBasicMaterial({
    color: '#eee9d8', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide,
  }));
  reflection.position.set(0, .305, .014);
  reflection.userData.ownedMaterial = true;
  door.add(reflection);
  box(door, 0, .562, .086, 1.055, .043, .072, p.edge, .018);
  const light = new THREE.PointLight('#ffba68', 1.4, 1.12, 2);
  light.position.set(center + .23, .756, .38);
  oven.add(light);
  return { door, light, frame };
}

export function range(parent, x, z, { hasTray = false, ovenOpen = false } = {}) {
  const oven = group(parent, x, 0, z);
  legs(oven, 2.68, 1.49, .18);
  const leftOven = trayOven(oven, OVEN_RACK.x, hasTray && ovenOpen);
  trayOven(oven, -OVEN_RACK.x);
  const tray = hasTray ? leftOven : null;
  box(oven, 0, 1.034, .79, 2.63, .224, .096, p.steel, .029);
  box(oven, 0, 1.145, .769, 2.59, .043, .11, p.edge, .016);
  box(oven, 0, 1.177, 0, 2.74, .112, 1.56, p.steel, .036);
  box(oven, 0, 1.244, -.01, 2.56, .064, 1.43, p.black, .031);
  box(oven, 0, 1.355, -.736, 2.69, .285, .098, p.steel, .021);
  box(oven, 0, 1.498, -.729, 2.69, .051, .135, p.edge, .017);

  const dials = [];
  for (const px of [-1.05, -.77, -.49, .49, .77, 1.05]) {
    const flange = cylinder(oven, px, 1.032, .842, .078, .078, .019, p.steelDark);
    flange.rotation.x = Math.PI / 2;
    const pivot = group(oven, px, 1.032, .88);
    const dial = cylinder(pivot, 0, 0, 0, .052, .057, .074, p.black);
    dial.rotation.x = Math.PI / 2;
    dial.userData.outline = true;
    box(pivot, 0, .033, .038, .010, .029, .007, '#e0d3b7', .003);
    dials.push(pivot);
  }
  box(oven, 0, 1.034, .84, .49, .096, .016, p.seam, .013);
  box(oven, -.067, 1.035, .851, .23, .037, .012, '#323d37', .008);
  box(oven, -.079, 1.036, .859, .068, .013, .005, '#d0b785', .003);
  for (const px of [.11, .175]) {
    const indicator = cylinder(oven, px, 1.034, .854, .020, .020, .010, px < .15 ? p.copper : '#9eac8a');
    indicator.rotation.x = Math.PI / 2;
  }

  const burners = [];
  for (const { label, x: px, z: pz } of RANGE_BURNERS) {
    const burner = group(oven, px, 0, pz);
    burners.push(burner);
    burner.name = label + ' burner';
    cylinder(burner, 0, 1.287, 0, .209, .228, .032, p.grate);
    cylinder(burner, 0, 1.304, 0, .134, .166, .024, p.black);
    const ring = torus(burner, 0, 1.312, 0, .149, .013, '#979990', .23);
    ring.rotation.x = -Math.PI / 2;
    for (const sign of [-1, 1]) {
      box(burner, 0, 1.348, sign * .257, .626, .048, .043, p.grate, .014);
      box(burner, sign * .292, 1.348, 0, .043, .048, .482, p.grate, .014);
      for (const xSign of [-1, 1]) {
        const finger = box(burner, xSign * .202, 1.35, sign * .162, .244, .054, .044, p.grate, .014);
        finger.rotation.y = -xSign * sign * Math.PI / 4;
      }
    }
  }
  return { tray, dials, burners };
}

export function refrigerator(parent, x, z) {
  const cabinet = group(parent, x, 0, z);
  legs(cabinet, 1.15, 1.28, .14);
  for (const px of [-.557, .557]) {
    box(cabinet, px, 1.32, 0, .104, 2.33, 1.26, p.steelDark, .045);
  }
  box(cabinet, 0, 1.29, -.574, 1.12, 2.23, .114, p.steel, .041);
  box(cabinet, 0, .243, .003, 1.14, .126, 1.18, p.steel, .027);
  box(cabinet, 0, 2.46, .008, 1.22, .406, 1.264, p.steelDark, .055);
  box(cabinet, 0, 2.515, .642, 1.145, .228, .091, p.steel, .032);
  box(cabinet, -.11, 2.515, .693, .77, .132, .022, p.seam, .022);
  for (let index = 0; index < 14; index++) {
    box(cabinet, -.455 + index * .053, 2.515, .708, .014, .078, .014, p.steelDark, .004);
  }
  box(cabinet, .404, 2.514, .696, .164, .087, .028, p.black, .013);
  box(cabinet, .4, 2.515, .713, .057, .026, .006, '#9aaf86', .004);

  for (const y of [.63, 1.06, 1.49, 1.91]) {
    for (const z of [-.45, .47]) {
      box(cabinet, 0, y, z, 1.018, .032, .033, p.edge, .009);
    }
    for (let index = 0; index < 13; index++) {
      box(cabinet, -.475 + index * .079, y, .01, .019, .022, .91, p.steel, .007);
    }
  }
  const interiorLight = box(cabinet, 0, 2.248, .059, .56, .023, .066, p.edge, .013);
  interiorLight.userData.ownedMaterial = true;
  interiorLight.material = new THREE.MeshBasicMaterial({ color: '#92958a' });
  const light = new THREE.PointLight('#ffddb3', 0, 1.7, 2);
  light.position.set(0, 2.19, .24);
  cabinet.add(light);

  const door = group(cabinet, .565, 0, .658);
  box(door, -.565, 1.314, .011, 1.14, 2.19, .11, p.seam, .045);
  box(door, -.565, 1.317, .06, 1.106, 2.14, .097, p.steel, .05).userData.outline = true;
  box(door, -.565, 1.30, -.05, .955, 1.94, .041, '#adb5ac', .045).userData.outline = true;
  for (const y of [.505, .808]) {
    box(door, -.565, y, -.083, .827, .093, .15, p.steel, .031);
    box(door, -.565, y + .062, -.147, .83, .028, .033, p.edge, .012);
  }
  for (const y of [1.24, 1.677]) box(door, -1.0, y, .126, .074, .073, .109, p.seam, .023);
  const handle = box(door, -1.0, 1.455, .176, .073, .541, .067, p.black, .028);
  handle.userData.outline = true;
  for (const y of [.53, 2.05]) box(cabinet, .56, y, .678, .102, .14, .053, p.edge, .02);
  return { cabinet, door, handle, light, interiorLight };
}


export function flatTop(parent, x, z, width, rotation, { toolOnGriddle = true } = {}) {
  const cooking = group(parent, x, 0, z, rotation);
  const depth = 1.195;
  legs(cooking, width, depth, 1.065);
  box(cooking, 0, .307, 0, width - .09, .055, depth - .10, p.steelDark, .023);
  box(cooking, 0, 1.111, 0, width, .260, depth, p.steel, .040);
  box(cooking, 0, 1.118, .608, width - .066, .155, .036, p.steelDark, .018);
  box(cooking, 0, 1.247, -.038, width - .112, .083, 1.015, p.black, .026);
  box(cooking, 0, 1.294, GRIDDLE_PLATE.z, width - GRIDDLE_PLATE.edgeInset, .026, GRIDDLE_PLATE.depth, '#545956', .011, .18);
  box(cooking, 0, 1.299, -.525, width - .083, .162, .063, p.steel, .015);
  for (const sign of [-1, 1]) {
    box(cooking, sign * (width / 2 - .060), 1.296, -.044, .058, .149, .936, p.steel, .017);
  }
  box(cooking, 0, 1.249, .457, width - .16, .024, .077, p.seam, .011);
  box(cooking, 0, 1.265, .498, width - .122, .027, .027, p.edge, .008);
  box(cooking, 0, 1.087, .645, .274, .073, .046, p.seam, .017);
  for (const dx of [-.33, .33]) {
    const knob = cylinder(cooking, dx, 1.114, .651, .050, .054, .053, p.black);
    knob.rotation.x = Math.PI / 2;
    box(cooking, dx, 1.140, .679, .009, .023, .009, p.edge, .003);
  }
  if (toolOnGriddle) {
    const blade = group(cooking, -.37, 1.336, -.354, -.17);
    box(blade, 0, 0, 0, .217, .018, .19, p.edge, .024);
    box(blade, 0, .011, .187, .061, .040, .210, p.endgrain, .017);
  }
  return cooking;
}


function ovenOpening() {
  const hole = new THREE.Path();
  hole.moveTo(-.367, .175);
  hole.lineTo(-.367, .365);
  hole.quadraticCurveTo(-.34, .533, 0, .549);
  hole.quadraticCurveTo(.34, .533, .367, .365);
  hole.lineTo(.367, .175);
  hole.closePath();
  return hole;
}

export function pizzaOven(parent) {
  box(parent, 0, .051, -.018, .96, .093, .963, p.steelDark, .039).userData.outline = true;
  const shape = new THREE.Shape();
  shape.moveTo(-.457, .09);
  shape.lineTo(.457, .09);
  shape.lineTo(.457, .375);
  shape.quadraticCurveTo(.408, .658, 0, .677);
  shape.quadraticCurveTo(-.408, .658, -.457, .375);
  shape.closePath();
  shape.holes.push(ovenOpening());
  const chassis = new THREE.ExtrudeGeometry(shape, {
    depth: .85, bevelEnabled: true, bevelThickness: .026, bevelSize: .024, bevelSegments: 3, steps: 1,
  });
  mesh(parent, chassis, p.steel, 0, 0, -.458).userData.outline = true;
  box(parent, 0, .346, -.46, .744, .379, .032, '#45362e', .055);
  box(parent, 0, .170, -.043, .722, .056, .892, '#b4a084', .024);
  box(parent, 0, .181, .418, .746, .031, .090, '#8d795e', .012);
  box(parent, 0, .171, .503, .733, .057, .212, p.steel, .027);
  for (const x of [-.254, .254]) box(parent, x, .128, .453, .102, .050, .168, p.steelDark, .017);
  cylinder(parent, .255, .736, -.249, .079, .085, .221, p.steelDark).userData.outline = true;
  cylinder(parent, .255, .856, -.249, .105, .105, .044, p.steel).userData.outline = true;
}

export function disposeRoom(room) {
  const shared = new Set(geometries.values());
  room.traverse(object => {
    if (object.geometry && !shared.has(object.geometry)) object.geometry.dispose();
    if (object.userData.ownedMaterial) object.material.dispose();
    object.userData.ownedTexture?.dispose();
  });
}
