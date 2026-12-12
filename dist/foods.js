import * as THREE from './vendor/three/three.module.min.js';
import { box, group, oval } from './furniture.js?v=food-polish';
import { cookware, foodMaterial, foodMesh, pizzaPeel, turned } from './cookware-models.js?v=food-polish';

import { solid, radialPoints, vein, herbLeaf, sculptedSurface } from './food-geometry.js?v=food-polish';
import { additionalFood } from './additional-foods.js?v=food-polish';
import { FOOD_MODELS } from './food-specs.js?v=food-polish';

const beefCuts = [
  [[-.044, -.007], [-.030, -.026], [.003, -.037], [.025, -.028], [.041, -.003], [.025, .009], [.020, .033], [-.015, .024], [-.038, .031]],
  [[-.040, -.022], [-.012, -.030], [.008, -.018], [.032, -.027], [.049, -.004], [.029, .022], [.005, .019], [-.011, .035], [-.033, .026]],
  [[-.031, -.033], [.003, -.029], [.030, -.035], [.036, -.009], [.043, .004], [.006, .036], [-.021, .025], [-.035, .006]],
  [[-.034, .006], [-.027, -.027], [-.004, -.033], [.015, -.012], [.034, -.019], [.040, .015], [.020, .042], [-.009, .030], [-.022, .038]],
];
const potatoCuts = [
  [[-.040, -.016], [-.006, -.036], [.027, -.025], [.041, .012], [.027, .027], [-.004, .035], [-.030, .014]],
  [[-.032, -.019], [-.016, -.026], [.032, -.023], [.041, -.006], [.018, .029], [-.024, .035], [-.037, .011]],
  [[-.039, -.025], [.015, -.033], [.027, -.014], [.033, .027], [.008, .036], [-.021, .021], [-.030, .023]],
];
const carrotCoins = [
  radialPoints(.029, [1, .96, .98, 1.05, .93, 1.04, .98, 1.01, .94, .97]),
  [[-.029, -.014], [-.012, -.027], [.016, -.023], [.031, -.007], [.022, .018], [-.006, .026], [-.025, .009]],
  radialPoints(.025, [.91, 1, .96, 1.12, 1.06, 1.05, .92, .94, 1.02, .98]),
];
const braisedMeat = [
  [foodMaterial('#76452d', { roughness: .66 }), foodMaterial('#563222', { roughness: .68 })],
  [foodMaterial('#92563a', { roughness: .66 }), foodMaterial('#633621', { roughness: .67 })],
  [foodMaterial('#81472f', { roughness: .65 }), foodMaterial('#633a27', { roughness: .60 })],
];

function stew(parent) {
  const broth = foodMaterial('#8d3e22', { roughness: .37, clearcoat: .36 });
  const liquid = turned(parent, [[0, 0], [.117, 0], [.220, .001], [.241, .002], [.252, .004], [.262, .008]], broth);
  liquid.name = 'Stew broth';
  liquid.material.side = THREE.DoubleSide;
  const oil = foodMaterial('#c17637', { roughness: .32, clearcoat: .36 });
  for (const [x, z, size] of [[-.137, -.034, .021], [.079, -.131, .025], [.153, .061, .018],
    [-.038, .075, .018], [-.183, .081, .012], [.033, .174, .021], [.193, .006, .025]]) {
    const speck = oval(parent, x, .003, z, size, .0018, size * .57, '#bb6a34');
    speck.material = oil;
  }

  const beef = [
    [-.129, -.138, .045, .6], [.021, -.163, .06, -.8], [.148, -.106, .043, .33],
    [-.197, -.017, .049, -1.4], [-.064, -.045, .067, .18], [.059, -.069, .044, .82],
    [.203, .021, .041, 1.5], [-.137, .102, .054, -.21], [.020, .081, .065, .97],
    [.115, .123, .042, -.58], [-.017, .192, .045, .15],
  ];
  beef.forEach(([x, z, height, angle], i) => {
    const cut = solid(parent, beefCuts[i % beefCuts.length], height, .008, braisedMeat[i % 3], x, -.024, z, angle, i % 3 !== 0);
    cut.scale.set(.92 + (i % 4) * .047, .89 + (i % 3) * .052, .89 + (i % 5) * .038);
    if (i % 2) {
      vein(parent, [[x - .018, height - .027, z + .004], [x - .006, height - .022, z - .006],
        [x + .012, height - .025, z - .013]], .0016, '#bb8255');
    }
  });

  const potatoes = [[-.083, -.183, .037, -.25], [.104, -.165, .04, 1.1], [.151, -.019, .052, .24],
    [-.126, .015, .042, 1.54], [-.082, .151, .045, -.37], [.056, .157, .042, .7]];
  potatoes.forEach(([x, z, h, angle], i) => {
    const piece = solid(parent, potatoCuts[i % potatoCuts.length], h, .009,
      [foodMaterial(i % 2 ? '#e0bb76' : '#eac88e'), foodMaterial('#b98143')],
      x, -.019, z, angle, i % 3 !== 1);
    piece.scale.set(1.05 - (i % 3) * .08, 1, .90 + (i % 3) * .09);
  });

  const carrots = [[-.184, -.090, .64], [-.018, -.113, 1.6], [.156, -.065, .4],
    [.106, .019, 1.38], [-.195, .057, -.44], [-.077, .089, .6], [.176, .103, -.8], [-.058, .210, .21]];
  carrots.forEach(([x, z, angle], i) => {
    const carrot = group(parent, x, -.002, z, angle);
    carrot.rotation.x = (i % 3 - 1) * .24;
    solid(carrot, carrotCoins[i % 3], .023, .005, i % 2 ? '#cf6934' : '#dd7b3d', 0, 0, 0);
    solid(carrot, radialPoints(.014, [1, 1, .96, 1, .97, 1]), .0018, 0, '#f6a95a', 0, .023, 0);
  });

  for (const [x, y, z, angle] of [
    [-.073, .036, -.048, .91], [.054, .028, -.076, -.63], [.136, .033, .108, 1.34],
    [-.130, .030, .108, -.57], [-.048, .031, .178, 1.06], [.115, .033, -.157, -.32],
  ]) {
    const sprig = group(parent, x, y, z, angle);
    vein(sprig, [[0, -.004, -.022], [0, .004, .009], [.005, .008, .029]], .0014, '#789342');
    herbLeaf(sprig, .004, .004, .022, .022, .036, .12, '#577734', .005);
    herbLeaf(sprig, -.017, .003, .002, .019, .031, -.96, '#698b37', .006);
    herbLeaf(sprig, .015, .005, -.002, .017, .028, 1.02, '#416b2b', .006);
  }
}

const steakShape = [
  [-.183, -.017], [-.178, -.064], [-.150, -.091], [-.109, -.103], [-.070, -.122],
  [-.033, -.117], [.009, -.096], [.038, -.093], [.069, -.109], [.101, -.103],
  [.148, -.081], [.169, -.050], [.167, -.013], [.179, .013], [.154, .039],
  [.110, .048], [.090, .084], [.052, .100], [.014, .096], [-.028, .114],
  [-.068, .098], [-.112, .101], [-.141, .067], [-.150, .038], [-.176, .022],
];

function steakHeight(x, z) {
  return .057 + .006 * Math.sin(12 * x - .63) + .004 * Math.cos(24 * z + 8 * x) +
    .0028 * Math.sin(145 * x + 22 * z) * Math.sin(94 * z - 36 * x) +
    .00115 * Math.sin(313 * x - 97 * z) * Math.cos(238 * z + 104 * x);
}

function steakCrust(parent) {
  const browned = new THREE.Color('#78421f');
  const brick = new THREE.Color('#5e2e1e');
  const charred = new THREE.Color('#21150f');
  const profile = [
    { radius: 0, height: () => .002 }, { radius: .84, height: () => .002 },
    { radius: .955, height: (x, z) => .012 + Math.sin(x * 62 + z * 43) * .0025 },
    { radius: 1, height: (x, z) => .029 + Math.sin(z * 70 + x * 57) * .006 },
    { radius: .992, height: (x, z) => steakHeight(x, z) - .012 },
    ...[.955, .91, .86, .81, .76, .71, .66, .61, .56, .51, .46, .41, .36, .31, .26, .21, .16, .11, .06, 0]
      .map(radius => ({ radius, height: steakHeight })),
  ];

  sculptedSurface(parent, steakShape, profile, (x, y, z, radius) => {
    const mottle = Math.sin(x * 66 + z * 45) * Math.cos(z * 83 - x * 38) +
      .43 * Math.sin(x * 137 - z * 107);
    const char = Math.max(0, Math.cos(x * 98 + z * 43) * Math.sin(z * 68 + x * 31) - .18);
    const crustPatch = Math.max(0, Math.sin(x * 37 + z * 27) * Math.sin(z * 50 - x * 24) - .24);
    const edge = THREE.MathUtils.smoothstep(radius, .78, .995) * (.43 + .14 * Math.sin(x * 56 - z * 41));
    const side = Math.max(0, .049 - y) * 12;
    return browned.clone().lerp(brick, THREE.MathUtils.clamp(.36 + mottle * .27, 0, 1))
      .lerp(charred, Math.min(.95, char * .84 + crustPatch * .52 + edge + side));
  }, .67, .12);
}

function renderedFat(parent) {
  const strips = [
    [[-.158, -.042], [-.139, -.071], [-.101, -.086], [-.070, -.095], [-.026, -.095], [.010, -.080], [.044, -.075]],
    [[-.071, -.068], [-.038, -.050], [-.026, -.026], [-.002, -.007], [.017, .008]],
  ];
  for (const [index, strip] of strips.entries()) {
    const points = strip.map(([x, z]) => [x, steakHeight(x, z) + .0015, z]);
    vein(parent, points, index === 0 ? .0048 : .002, index === 0 ? '#be8d51' : '#b47c43');
  }
  for (const [x, z, radius] of [[-.133, -.047, .011], [-.1, -.078, .013], [-.054, -.092, .011],
    [-.014, -.084, .012], [.041, -.075, .009], [.079, .037, .006], [-.103, .058, .007]]) {
    solid(parent, radialPoints(radius, [1.04, .65, 1.14, .82, .88, 1.09, .98]), .0029, .0006,
      '#b58149', x, steakHeight(x, z) - .0008, z, .16);
  }
}

function steak(parent) {
  turned(parent, [[0, .001], [.125, .001], [.169, .002], [.189, .003], [.198, .001]],
    foodMaterial('#513820', { roughness: .37, clearcoat: .30 })).material.side = THREE.DoubleSide;

  const cut = group(parent, -.012, .002, -.016, -.35);
  steakCrust(cut);
  renderedFat(cut);
  const x = .046;
  const z = -.025;
  const searHeight = steakHeight(x, z);
  const melt = radialPoints(.045, [1, .82, 1.14, .96, 1.22, .90, 1.12, .96]);
  solid(cut, melt, .005, .0015, foodMaterial('#c7944d', { roughness: .34, clearcoat: .27 }),
    x, searHeight + .0008, z, .3).name = 'Butter pool';
  const butter = box(cut, x + .002, searHeight + .015, z - .002, .065, .021, .050, '#efcb78', .007);
  butter.rotation.y = -.23;
  butter.name = 'Butter pat';

  const garlic = [[-.027, -.005], [-.020, -.019], [-.004, -.021], [.018, -.013],
    [.033, .001], [.018, .017], [.001, .021], [-.014, .012]];
  for (const [x, z, angle] of [[-.148, .112, -.51], [-.094, .165, .31], [.139, -.132, -.88]]) {
    solid(parent, garlic, .026, .006, ['#f1dbab', '#c69c68'].map(color => foodMaterial(color)), x, .003, z, angle);
    const mark = oval(parent, x, .029, z, .010, .0015, .004, '#b98145');
    mark.rotation.y = angle;
  }

  const rosemary = group(parent, .097, .016, .118, -.66);
  vein(rosemary, [[0, .004, -.088], [.001, .013, -.041], [0, .022, .027], [-.013, .018, .090]], .0023, '#677041');
  for (let i = 0; i < 9; i++) {
    const z = -.069 + .016 * i;
    for (const side of [-1, 1]) {
      const size = .047 - i * .0021;
      herbLeaf(rosemary, side * size * .32, .009 + i * .0018, z, .0066, size,
        side * (.74 + i * .036), side === 1 ? '#516c3d' : '#718552', .004);
    }
  }
}

const doughProfile = [[0, .002], [.235, .002], [.276, .004], [.297, .009], [.313, .019], [.322, .031],
  [.320, .049], [.313, .062], [.303, .072], [.293, .077], [.280, .071], [.271, .060], [.264, .043],
  [.250, .031], [.222, .027], [0, .027]];

function crust(parent) {
  const geometry = new THREE.LatheGeometry(doughProfile.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const position = geometry.attributes.position;
  const shades = [];
  const cream = new THREE.Color('#d89448');
  const brown = new THREE.Color('#873e20');
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const y = position.getY(index);
    const angle = Math.atan2(z, x);
    const radius = Math.hypot(x, z);
    const ripple = 1 + Math.sin(7 * angle + .7) * .017 + Math.cos(11 * angle) * .011 + Math.sin(3 * angle) * .016;
    const bubble = (Math.cos(6 * angle + .4) * .64 + Math.sin(11 * angle) * .36) * .0055;
    position.setXYZ(index, x * ripple, y + bubble * Math.min(1, y / .07) * (radius > .24 ? 1 : 0), z * ripple);
    const toasted = .28 + Math.max(0, Math.sin(7 * angle + .78) * Math.cos(3 * angle + .5)) * .36 +
      Math.max(0, Math.cos(13 * angle + radius * 34)) * .15 +
      (y < .022 ? .13 : 0);
    const color = cream.clone().lerp(brown, toasted);
    shades.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  geometry.computeVertexNormals();
  const baked = foodMaterial('#ffffff', { roughness: .85 });
  baked.vertexColors = true;
  foodMesh(parent, geometry, baked).userData.outline = true;
}

function mozzarella(parent, radius, height, turn, texture) {
  const points = radialPoints(radius, [1.04, .88, .96, 1.11, 1.01, .81, 1.06, .88, 1.12, .95]);
  const cheese = new THREE.Color('#f0dfb7');
  const gold = new THREE.Color('#d8ac66');
  const toast = new THREE.Color('#90502a');
  const heightAt = (x, z) => height * (.93 + .14 * Math.cos(x * 38 + z * 16 + texture) *
    Math.sin(z * 48 - x * 20 + texture));
  const profile = [
    { radius: 0, height: () => 0 },
    { radius: .91, height: () => 0 },
    { radius: 1.025, height: () => .005 },
    { radius: 1.007, height: (x, z) => heightAt(x, z) * .47 },
    { radius: .94, height: (x, z) => heightAt(x, z) * .79 },
    ...[.84, .72, .59, .48, .34, .20, .09, 0].map(radius => ({ radius, height: heightAt })),
  ];
  const pool = group(parent, 0, .041, 0, turn);
  sculptedSurface(pool, points, profile, (x, y, z, distance) => {
    const ovenKiss = Math.max(0, Math.sin(x * 160 + z * 39 + texture) *
      Math.sin(z * 133 - x * 41 + texture * 2) - .38);
    const rim = Math.max(0, distance - .78) * 1.4;
    return cheese.clone().lerp(gold, rim + ovenKiss * .35).lerp(toast, ovenKiss * .82 * (y / height));
  }, .49, .13);
  return heightAt(0, 0) + .041;
}

function basilLeaf(parent, x, y, z, width, length, angle, curl) {
  const leaf = group(parent, x, y, z, angle);
  const points = [];
  const colors = [];
  const faces = [];
  const beds = [-1, -.52, 0, .52, 1];
  const dark = new THREE.Color('#254c28');
  const green = new THREE.Color('#54883c');
  const stem = new THREE.Color('#829857');
  const color = foodMaterial('#ffffff', { roughness: .67 });
  color.vertexColors = true;
  color.side = THREE.DoubleSide;

  function sample(t, side) {
    const blade = Math.sin(t * Math.PI) ** .87;
    const center = width * .12 * Math.sin(Math.PI * t);
    const spine = .004 + Math.sin(Math.PI * t) * curl * .45 + t ** 3 * curl * .91;
    const folded = Math.abs(side) * blade * curl * (.49 + .18 * side);
    return [center + width * .5 * side * blade * (1 + side * .12),
      spine - folded + (side > 0 ? side * t ** 2 * curl * .42 : 0),
      length * (t - .49)];
  }

  for (let row = 0; row <= 12; row++) {
    const fraction = row / 12;
    for (const [column, bed] of beds.entries()) {
      points.push(...sample(fraction, bed));
      const ink = dark.clone().lerp(green, column === 3 ? .92 : column === 0 ? .28 : .60)
        .lerp(stem, column === 2 ? .32 : 0);
      colors.push(ink.r, ink.g, ink.b);
      if (row && column) {
        const current = row * beds.length + column;
        const prev = current - beds.length;
        faces.push(prev - 1, current - 1, prev, prev, current - 1, current);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  foodMesh(leaf, geometry, color);
  const veinPoints = [.04, .25, .51, .73, .95].map(t => {
    const [vx, vy, vz] = sample(t, 0);
    return [vx, vy + .001, vz];
  });
  vein(leaf, veinPoints, .00105, '#a2ad64');
  for (const t of [.30, .52, .69]) {
    for (const side of [-1, 1]) {
      const ribs = [sample(t, 0), sample(t + .07, side * .43), sample(t + .12, side * .79)]
        .map(([vx, vy, vz]) => [vx, vy + .0008, vz]);
      vein(leaf, ribs, .00055, '#849953');
    }
  }
}

function pizza(parent) {
  crust(parent);
  const sauce = foodMaterial('#9e221c', { roughness: .53, clearcoat: .13 });
  solid(parent, radialPoints(.263, [1, .99, 1.024, .99, 1.03, 1.013, .982, 1.015, 1, .978, 1.007, 1.025, .995, 1.016, .98, 1.02]),
    .017, .004, sauce, 0, .026, 0);
  for (const [x, z, r, rotate] of [[-.17, -.054, .039, .8], [-.062, -.174, .038, .6],
    [.088, -.117, .049, -.8], [.159, .036, .036, -.9], [-.12, .140, .035, .4], [.045, .183, .045, .25]]) {
    solid(parent, radialPoints(r, [1, .77, 1.11, .68, 1.18, .74, 1.17, .86]),
      .003, .0008, '#bb3923', x, .042, z, rotate);
  }

  const pools = [
    [-.105, -.137, .066, .034, .34], [.045, -.166, .057, .027, -.1],
    [.144, -.064, .069, .039, .8], [-.164, -.023, .049, .024, -.38],
    [-.045, -.016, .075, .036, .82], [.081, .010, .062, .026, .26],
    [-.136, .103, .061, .030, -.78], [-.019, .134, .065, .037, .69],
    [.133, .120, .057, .032, .75], [.013, .218, .025, .018, .3],
  ];
  const peaks = pools.map(([x, z, radius, height, turn], index) =>
    mozzarella(group(parent, x, 0, z), radius, height, turn, index * .81));
  for (const [pool, dx, dz, width, length, angle, curl] of [
    [0, -.008, .008, .043, .081, -.91, .024], [1, .001, .004, .044, .081, .92, .020],
    [2, -.005, .010, .038, .072, -.71, .018], [4, .008, .022, .045, .087, -1.02, .025],
    [6, -.005, .004, .039, .071, .53, .016], [8, -.01, -.005, .044, .076, -.39, .025],
    [8, -.028, -.015, .024, .053, .68, .019],
  ]) {
    const [x, z] = pools[pool];
    basilLeaf(parent, x + dx, peaks[pool] + .003, z + dz, width * 1.29, length * 1.23, angle, curl);
  }

  for (const [angle, size, tint] of [
    [.18, .019, '#824621'], [.75, .012, '#9c542c'], [1.28, .018, '#914220'],
    [1.68, .009, '#b5743d'], [2.17, .013, '#bd8143'], [2.79, .015, '#a46535'],
    [3.28, .010, '#b2763e'], [3.71, .014, '#a16b3c'], [4.39, .016, '#a86936'],
    [5.09, .012, '#b3753c'], [5.68, .015, '#a66435'],
  ]) {
    const mark = oval(parent, Math.cos(angle) * .293, .073, Math.sin(angle) * .293, size, .0045, size * .52, tint);
    mark.rotation.y = -angle + Math.PI / 2;
  }
}

export function buildFoodDish(parent, type, options = {}) {
  const recipe = FOOD_MODELS[type];
  const diameter = options.diameter ?? recipe.diameter;
  const scale = diameter / (recipe.modelDiameter ?? recipe.diameter);
  if (recipe.cookware) {
    const vessel = cookware(parent, recipe.cookware, { diameter, height: options.cookwareHeight ?? recipe.height });
    const ingredients = group(parent, 0, vessel.foodY, 0);
    ingredients.name = recipe.name + ' ingredients';
    ingredients.scale.setScalar(scale);
    if (type === 'beef-stew') stew(ingredients);
    else if (type === 'steak-skillet') steak(ingredients);
    else additionalFood[type](ingredients);
    return vessel.height + .052;
  }
  const ingredients = group(parent);
  ingredients.name = recipe.name;
  ingredients.scale.setScalar(scale);
  if (type === 'margherita') {
    if (options.onPeel) pizzaPeel(ingredients, .315);
    pizza(ingredients);
  } else {
    additionalFood[type](ingredients);
  }
  return Math.max(recipe.height, .11) * scale;
}
