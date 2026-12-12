import { addFridgeDecorations, addTicketRail } from './kitchen-decor.js';
import { cookbookCoverColor, DEFAULT_COOKBOOK_COLOR, portfolioContent } from './portfolio-content.js';
import * as THREE from './vendor/three/three.module.min.js';
import {
  box, cylinder, flatTop, group, material, oval, palette as p, pizzaOven,
  prepCounter, range, refrigerator, torus,
} from './furniture.js?v=food-polish';
import { BLOCKS, countertopAngle, OVEN_RACK, rangeCookwareZ } from './kitchen-layout.js?v=food-polish';
import { buildFloor } from './kitchen-floor.js?v=kitchen-studio';
import { buildFoodDish } from './foods.js?v=food-polish';
import { stirringSpoon, turned } from './cookware-models.js?v=food-polish';

function bowl(parent, x, y, z, size, color, sheen = 0) {
  const lathe = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(size * .48, 0),
    new THREE.Vector2(size * .65, size * .12), new THREE.Vector2(size * .9, size * .45),
    new THREE.Vector2(size, size * .65), new THREE.Vector2(size * .94, size * .65),
    new THREE.Vector2(size * .74, size * .36), new THREE.Vector2(size * .44, size * .1),
    new THREE.Vector2(0, size * .1),
  ], 32);
  const vessel = new THREE.Mesh(lathe, material(color, sheen));
  vessel.position.set(x, y, z);
  vessel.castShadow = true;
  vessel.receiveShadow = true;
  parent.add(vessel);
  return vessel;
}

function bottle(parent, x, y, z, width, height, color) {
  const bottle = group(parent, x, y, z);
  box(bottle, 0, height * .37, 0, width, height * .74, width, color, .038, .08);
  cylinder(bottle, 0, height * .79, 0, width * .22, width * .404, height * .17, color, .08);
  cylinder(bottle, 0, height * .898, 0, width * .19, width * .19, height * .15, color, .08);
  cylinder(bottle, 0, height * .983, 0, width * .23, width * .22, height * .09, p.brass, .23);
  box(bottle, 0, height * .46, width / 2 + .005, width * .76, height * .252, .008, p.cream, .009);
  return bottle;
}

function storageTray(parent, x, y, z, width, depth, enamel) {
  const tray = group(parent, x, y, z);
  const [base, lip] = enamel ?? [p.steelDark, p.steel];
  box(tray, 0, .015, 0, width, .032, depth, base, .035);
  for (const direction of [-1, 1]) {
    box(tray, direction * width / 2, .049, 0, .035, .096, depth, lip, .013);
    box(tray, 0, .049, direction * depth / 2, width + .027, .096, .035, lip, .013);
  }
}

function board(parent, x, y, z, width, depth, rotation) {
  const surface = group(parent, x, y, z, rotation);
  box(surface, 0, .037, 0, width, .074, depth, p.wood, .047);
  for (const lane of [-.31, -.18, .22, .36]) {
    box(surface, 0, .074, lane * depth, width * .9, .004, .007, p.honey, .001);
  }
  box(surface, .04 - width / 2, .076, 0, .02, .008, depth * .68, p.endgrain, .003);
  return surface;
}

function knife(parent, x, y, z, rotation) {
  const tool = group(parent, x, y, z, rotation);
  box(tool, -.125, 0, 0, .31, .014, .097, p.edge, .02);
  box(tool, -.044, .008, .024, .204, .012, .041, p.steelDark, .006);
  box(tool, .104, .012, .021, .17, .038, .049, p.endgrain, .016);
  for (const dx of [.066, .125]) oval(tool, dx, .032, .021, .009, .003, .009, p.brass);
}

function hangingPan(rack, x, y, radius, { rotation = 0, steel = false } = {}) {
  const hinge = group(rack, x, y + radius + .228, .136);
  const pan = group(hinge, 0, -radius - .228, -.055, rotation);
  hinge.name = 'Hanging pan hinge';
  const finish = steel ? p.steel : p.copper;
  const body = bowl(pan, 0, 0, 0, radius, finish, .39);
  body.rotation.x = Math.PI / 2;
  torus(pan, 0, 0, radius * .65, radius * .97, .013, steel ? p.edge : '#d8996e', .39);
  box(pan, 0, radius + .105, .055, .062, .239, .035, steel ? p.seam : p.copperDark, .017);
  torus(pan, 0, radius + .228, .055, .031, .009, p.edge, .32);
  for (const dx of [-.027, .027]) oval(pan, dx, radius * .83, radius * .38, .019, .017, .019, p.edge);
}

const REAR_FOOT_INSET = .092;
const RACK_FOOT_SPACING = .235;

function sinkRack(counter, block, width, depth) {
  if (block.rack === 'none' || !block.rack) return;
  const tall = block.rack === 'shelf';
  const stocked = block.stocked !== false;
  const shelfWidth = Math.min(width, block.rackWidth ?? width);
  const footX = width / 2 - .028;
  const frontFoot = RACK_FOOT_SPACING;
  const height = tall ? 1.42 : .82;
  const top = 1.243 + height;
  const frame = group(counter, 0, 0, -depth / 2 + REAR_FOOT_INSET);

  for (const x of [-footX, footX]) {
    for (const z of tall ? [0, frontFoot] : [0]) {
      cylinder(frame, x, 1.254, z, .034, .034, .022, p.steelDark);
      cylinder(frame, x, 1.252 + height / 2, z, .023, .023, height, p.steel);
    }
    if (tall) box(frame, x, top + .01, frontFoot / 2, .045, .036, frontFoot + .07, p.edge, .012);
  }

  const hooksY = tall ? top - .15 : top - .019;
  const hooks = cylinder(frame, 0, hooksY, tall ? frontFoot : 0, .018, .018, footX * 2 + .047, p.steel);
  hooks.rotation.z = Math.PI / 2;

  const rack = group(frame, 0, 0, (tall ? frontFoot : 0) - .136);
  rack.scale.x = shelfWidth / 1.52;
  if (tall) {
    for (const z of [0, frontFoot]) {
      box(frame, 0, top + .021, z, footX * 2 + .046, .04, .05, p.edge, .012);
    }
    for (let index = 0; index < 6; index++) {
      box(rack, 0, top + .048, -.23 + index * .072, 1.47, .029, .035, p.steelDark, .008);
    }
    for (const z of [-.239, .151]) box(rack, 0, top + .048, z, 1.52, .044, .042, p.edge, .012);
    for (const x of [-.738, .738]) box(rack, x, top + .046, -.043, .044, .046, .411, p.steel, .012);
  }
  if (!stocked) return;

  hangingPan(rack, -.45, hooksY - .398, .165, { rotation: -.18 });
  hangingPan(rack, .44, hooksY - .346, .116, { rotation: .18, steel: true });
  if (tall) {
    hangingPan(rack, .046, hooksY - .413, .179, { rotation: .07 });
    const deck = top + .064;
    for (let index = 0; index < 3; index++) {
      bowl(rack, -.478, deck + index * .045, -.067, .170, p.steel, .30);
    }
    bottle(rack, -.067, deck, -.069, .13, .28, '#68764d');
    bottle(rack, .171, deck, -.07, .149, .25, '#917148');
    const cup = cylinder(rack, .528, deck + .086, -.056, .087, .08, .172, p.steel);
    cup.rotation.z = -.03;
    for (let index = 0; index < 3; index++) {
      const utensil = box(rack, .488 + index * .037, deck + .221 + (index % 2) * .029, -.056,
        .023, .23, .021, p.wood, .008);
      utensil.rotation.z = index * .105 - .14;
    }
  } else {
    const whisk = group(rack, .235, hooksY - .119, .126);
    torus(whisk, 0, .12, .01, .021, .006, p.edge, .27);
    box(whisk, 0, .037, .014, .027, .134, .027, p.wood, .010);
    for (const angle of [-.8, 0, .8]) {
      const wire = torus(whisk, 0, -.105, .016, .044, .005, p.edge, .28);
      wire.scale.y = 2.3;
      wire.rotation.y = angle;
    }
  }
}

function sinkProps(table, width, depth, rack) {
  const edge = width / 2 - .105;
  const front = depth / 2;
  const narrow = width < 1.49;
  const rackFootZ = -front + REAR_FOOT_INSET + (rack === 'shelf' ? RACK_FOOT_SPACING : 0);
  const hasRack = rack === 'shelf' || rack === 'rail';
  const crockZ = hasRack ? rackFootZ + .125 : front - .127;
  const bottleZ = hasRack
    ? narrow ? crockZ + .158 : rackFootZ + .103
    : narrow ? .032 : front - .13;
  bottle(table, narrow ? -edge : edge, 1.244, bottleZ, .105, .193, '#687859');
  const crock = group(table, -edge, 1.244, crockZ);
  crock.name = 'Utensil cup';
  turned(crock, [
    [0, 0], [.065, 0], [.071, .006], [.074, .021], [.082, .181],
    [.081, .200], [.076, .205], [.070, .202], [.067, .182], [.057, .024], [0, .019],
  ], material('#c27e60', .06));
  const spoon = stirringSpoon(crock);
  spoon.position.set(.008, .308, -.023);
  spoon.rotation.set(1.39, -.30, .065);
}

function stockLowerShelf(unit, width, depth, style) {
  const shelfY = .341;
  if (width < .70) return;
  if (style === 'trays') {
    const trayWidth = Math.min(width * .57, .68);
    const trayDepth = Math.min(depth - .20, .55);
    const finishes = [
      ['#526f84', '#67869b'],
      ['#b28a48', '#c39c51'],
      ['#aa5240', '#ba604a'],
    ];
    finishes.forEach((finish, index) => {
      storageTray(unit, -.13, shelfY + index * .047, .21, trayWidth - index * .035,
        trayDepth - index * .025, finish);
    });
    return;
  }

  const radius = Math.min(.218, depth * .25, width * .23);
  const offset = width < 1.08 ? 0 : -width * .24;
  const bowls = style === 'sink' ? ['#3d697b', '#c79a51', '#e9ddbc'] : ['#9f5449', '#d0a450', '#596b91'];
  bowls.forEach((color, index) => {
    bowl(unit, offset, shelfY + index * .038, .18, radius - index * .014, color, .10);
  });

  if (width >= 1.08) {
    const tub = group(unit, width * .246, shelfY, .18);
    box(tub, 0, .107, 0, .31, .214, .33, '#547665', .041);
    box(tub, 0, .226, 0, .335, .043, .355, '#51392e', .025);
    box(tub, 0, .128, .167, .169, .075, .008, p.cream, .006);
    box(tub, 0, .127, .172, .096, .009, .003, '#8e775b', .001);
  }
}

function bookCover(color) {
  const { r, g, b } = new THREE.Color(color);
  const pale = .2126 * r + .7152 * g + .0722 * b > .36;
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  const ink = canvas.getContext('2d');
  ink.fillStyle = color;
  ink.fillRect(0, 0, 192, 256);
  ink.strokeStyle = pale ? '#614131' : '#dfb989';
  ink.lineWidth = 2.5;
  ink.strokeRect(16, 15, 160, 226);
  ink.strokeRect(22, 21, 148, 214);
  ink.fillStyle = pale ? '#463025' : '#f4dfb7';
  ink.font = 'bold 30px Georgia';
  ink.textAlign = 'center';
  ink.fillText('RECIPES', 96, 94);
  ink.beginPath();
  ink.moveTo(65, 158);
  ink.quadraticCurveTo(96, 198, 127, 158);
  ink.moveTo(65, 158);
  ink.lineTo(127, 158);
  ink.moveTo(84, 169);
  ink.quadraticCurveTo(96, 179, 108, 169);
  ink.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: .86 });
}

function bookPageRules(parent, x, face, side) {
  box(parent, x - .031, face, -.123, .166, .001, .009, '#954f40', .001);
  for (const [index, width] of [.219, .195, .212, .152].entries()) {
    box(parent, x - (.219 - width) / 2, face, -.065 + index * .037,
      width, .001, .006, '#b8a181', .001);
  }
  box(parent, x + side * .102, face, .155, .016, .001, .007, '#954f40', .001);
}

function recipeBook(parent, color) {
  const original = color === DEFAULT_COOKBOOK_COLOR;
  const tint = factor => '#' + new THREE.Color(color).multiplyScalar(factor).getHexString();
  box(parent, 0, .011, 0, .377, .022, .506, original ? '#743b32' : tint(.77), .011);
  const pages = group(parent, 0, 0, 0);
  pages.name = 'Recipe book page block';
  box(pages, .012, .058, -.002, .337, .040, .478, '#f1e0bb', .012);
  bookPageRules(pages, .012, .078, 1);
  const spine = box(parent, -.169, .048, 0, .049, .092, .502, original ? '#7e3d32' : tint(.88), .018);
  spine.name = 'Recipe book spine';
  const lid = group(parent, -.172, .084, 0);
  lid.name = 'Recipe book cover';
  box(lid, .172, .004, 0, .377, .018, .507, color, .012).userData.outline = true;
  box(lid, .176, -.027, -.002, .314, .034, .462, '#f3e5c6', .008);
  bookPageRules(lid, .176, -.044, -1);
  for (const y of [-.018, -.027, -.036]) {
    box(lid, .333, y, -.002, .003, .003, .439, '#cbb78f', .001);
    box(lid, .176, y, .229, .291, .003, .003, '#cbb78f', .001);
  }
  for (const y of [.050, .059, .068]) {
    box(pages, .181, y, -.003, .003, .003, .451, '#cbb78f', .001);
    box(pages, .013, y, .238, .313, .003, .003, '#cbb78f', .001);
  }

  const ribbon = new THREE.Shape();
  ribbon.moveTo(.066, -.219);
  ribbon.quadraticCurveTo(.087, -.259, .087, -.294);
  ribbon.lineTo(.095, -.346);
  ribbon.lineTo(.122, -.328);
  ribbon.lineTo(.149, -.338);
  ribbon.quadraticCurveTo(.138, -.273, .111, -.217);
  ribbon.closePath();
  const bookmark = new THREE.Mesh(new THREE.ShapeGeometry(ribbon), material('#ba813b'));
  bookmark.rotation.x = -Math.PI / 2;
  bookmark.position.y = .017;
  bookmark.receiveShadow = true;
  parent.add(bookmark);

  const cover = new THREE.Mesh(new THREE.PlaneGeometry(.347, .477), bookCover(color));
  cover.userData.ownedMaterial = true;
  cover.userData.ownedTexture = cover.material.map;
  cover.rotation.x = -Math.PI / 2;
  cover.position.set(.172, .014, 0);
  cover.receiveShadow = true;
  lid.add(cover);
}

function buildProp(parent, type, coverColor) {
  switch (type) {
    case 'book':
      recipeBook(parent, coverColor);
      break;
    case 'pizza':
      pizzaOven(parent);
      break;
    case 'board': {
      const cut = board(parent, 0, 0, 0, .37, .445, -.11);
      knife(cut, -.026, .092, -.078, -.41);
      oval(cut, .113, .113, .091, .058, .05, .056, '#d5ae5d');
      oval(cut, .047, .082, .120, .05, .009, .017, p.leaf).rotation.y = -.31;
      break;
    }
    case 'plates':
      for (let index = 0; index < 5; index++) {
        cylinder(parent, 0, .018 + index * .028, 0, .164, .14, .024, index % 2 ? '#e3d8be' : '#efe3ca');
      }
      break;
    case 'bottles':
      bottle(parent, -.107, 0, 0, .125, .263, '#667852');
      bottle(parent, .073, 0, .026, .142, .223, '#92704f');
      break;
    case 'pan':
      bowl(parent, 0, .015, -.057, .153, p.copper, .34);
      box(parent, 0, .075, .166, .038, .028, .215, p.copperDark, .013);
      break;
    case 'tray':
      storageTray(parent, 0, 0, 0, .47, .31);
      break;
  }
}

export function buildKitchen(scene, layout, { editor = false, onAssetLoad } = {}) {
  const room = group(scene, 0, 0, 0, Math.PI / 2);
  const setClayPalette = buildFloor(room, layout.tiles, layout.platform);
  const coverColor = cookbookCoverColor(layout.portfolio?.cookbook?.coverColor);

  const entries = new Map();
  const fridges = [];
  const contacts = [];
  const ranges = new Map();
  const griddlesWithFood = new Set(layout.blocks
    .filter(block => ['smash-burgers', 'pancakes'].includes(block.type))
    .map(block => block.parent));
  const ovensWithTrays = new Set(layout.blocks
    .filter(block => block.type === 'chocolate-chip-cookies')
    .map(block => block.parent));

  for (const block of layout.blocks) {
    const spec = BLOCKS[block.type];
    if (!spec || spec.prop) continue;
    const pivot = group(room, block.x, 0, block.z, block.turn * Math.PI / 2);
    pivot.userData.blockId = block.id;
    const width = block.width ?? spec.width;
    const depth = block.depth ?? spec.depth;

    switch (block.type) {
      case 'fridge': {
        const fridge = refrigerator(pivot, 0, 0);
        if (block.hinge !== 'right') fridge.cabinet.scale.x = -1;
        const decorations = addFridgeDecorations(fridge, block, onAssetLoad);
        fridges.push({ ...fridge, id: block.id, decorations });
        break;
      }
      case 'range': {
        const hasTray = ovensWithTrays.has(block.id);
        const equipment = range(pivot, 0, 0, { hasTray, ovenOpen: editor && hasTray });
        if (block.ticketRail !== false) equipment.rail = addTicketRail(pivot, portfolioContent(layout).categories);
        ranges.set(block.id, equipment);
        break;
      }
      case 'griddle':
        flatTop(pivot, 0, 0, width, 0, { toolOnGriddle: !griddlesWithFood.has(block.id) });
        stockLowerShelf(pivot, width, depth, 'trays');
        break;
      default: {
        const isSink = block.type === 'sink';
        const table = prepCounter(pivot, 0, 0, width, depth, { sink: isSink });
        stockLowerShelf(table, width, depth, isSink ? 'sink' : 'prep');
        if (isSink) {
          sinkProps(table, width, depth, block.rack);
          sinkRack(table, block, width, depth);
        }
      }
    }

    entries.set(block.id, { node: pivot, width, depth, surface: spec.surface });
    const swapped = Math.abs(block.turn % 2) === 1;
    contacts.push([block.x, block.z, (swapped ? depth : width) + .35, (swapped ? width : depth) + .35]);
  }

  const props = layout.blocks.filter(block => BLOCKS[block.type]?.prop);
  const blocksById = new Map(layout.blocks.map(block => [block.id, block]));
  const building = new Set();

  function addProp(block) {
    if (entries.has(block.id) || building.has(block.id)) return;
    building.add(block.id);
    const parent = blocksById.get(block.parent);
    if (parent && BLOCKS[parent.type]?.prop) addProp(parent);
    const support = entries.get(block.parent);
    if (support?.surface) {
      const spec = BLOCKS[block.type];
      const inOven = block.type === 'chocolate-chip-cookies' && parent.type === 'range';
      const y = inOven ? OVEN_RACK.height : support.surface;
      const z = inOven && !editor ? OVEN_RACK.z - .36 : parent.type === 'range' ? rangeCookwareZ(block) : block.z;
      const pivot = group(support.node, block.x, y, z, countertopAngle(block) * Math.PI / 180);
      pivot.userData.blockId = block.id;
      const height = spec.food
        ? buildFoodDish(pivot, block.type, block)
        : (buildProp(pivot, block.type, coverColor), 0);
      entries.set(block.id, {
        node: pivot, width: spec.width, depth: spec.depth, surface: spec.surface, height,
      });
    }
    building.delete(block.id);
  }

  for (const block of props) addProp(block);

  return { room, fridges, contacts, entries, ranges, setClayPalette };
}
