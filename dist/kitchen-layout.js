import { FOOD_MODELS } from './food-specs.js?v=food-polish';
import { PROJECT_MENU } from './projects.js';
import { refreshStarterDecorationPoses, updateStarterPolaroid } from './portfolio-content.js';

export const TILE_SIZE = .54;
export const FLOOR_STYLES = {
  stone: { name: 'Pale stone', colors: ['#c8c7b9', '#c2c3b7', '#c6c5b8', '#bfc0b4', '#cbcabd'] },
  charcoal: { name: 'Graphite', colors: ['#777e7c', '#717977', '#767b79', '#7d827f'] },
  clay: { name: 'Clay', colors: ['#b38f78', '#bb967e', '#b99581', '#b08b77'] },
};

export const BLOCKS = {
  table: { name: 'Prep table', width: 1.48, depth: 1.18, size: true, surface: 1.244 },
  sink: { name: 'Sink', width: 1.59, depth: 1.23, size: true, surface: 1.244 },
  range: { name: 'Six-burner range', width: 2.74, depth: 1.56, surface: 1.377 },
  griddle: { name: 'Flat-top griddle', width: 1.29, depth: 1.195, size: true, surface: 1.306 },
  fridge: { name: 'Fridge', width: 1.22, depth: 1.26 },
  pizza: { name: 'Pizza oven', width: .97, depth: .97, surface: .198, prop: true },
  board: { name: 'Cutting board', width: .47, depth: .49, prop: true },
  plates: { name: 'Plate stack', width: .37, depth: .37, prop: true },
  bottles: { name: 'Ingredient bottles', width: .39, depth: .23, prop: true },
  pan: { name: 'Copper pan', width: .4, depth: .50, prop: true },
  book: { name: 'Recipe book', width: .38, depth: .51, prop: true },
  tray: { name: 'Service tray', width: .49, depth: .33, prop: true },
  ...Object.fromEntries(Object.entries(FOOD_MODELS).map(([type, recipe]) => [
    type, { name: recipe.name, width: recipe.width, depth: recipe.depth, prop: true, food: true },
  ])),
};

export const RANGE_BURNERS = [
  { label: 'Back left', x: -.795, z: -.338 },
  { label: 'Back center', x: 0, z: -.338 },
  { label: 'Back right', x: .795, z: -.338 },
  { label: 'Front left', x: -.795, z: .334 },
  { label: 'Front center', x: 0, z: .334 },
  { label: 'Front right', x: .795, z: .334 },
];

export const OVEN_MOUTH = { x: 0, z: .315, maxDiameter: .63 };
export const OVEN_RACK = { x: -.665, z: .677, height: .477 };
export const GRIDDLE_PLATE = { edgeInset: .182, depth: .86, z: -.085 };

export function rangeCookwareZ(block) {
  const recipe = FOOD_MODELS[block.type];
  if (!recipe?.cookware || !Number.isInteger(block.burner) || block.burner >= 3) return block.z;
  const radius = (block.diameter ?? recipe.diameter) / 2;
  return Math.max(block.z, -.672 + radius);
}

export function cookwarePlacementCircles(block) {
  const recipe = FOOD_MODELS[block.type];
  if (!recipe?.cookware) return [];
  const radius = (block.diameter ?? recipe.diameter) / 2;
  const radians = countertopAngle(block) * Math.PI / 180;
  const sine = Math.sin(radians), cosine = Math.cos(radians);
  const z = rangeCookwareZ(block);
  const circles = [[0, 0, 1]];
  if (recipe.cookware === 'dutch' || recipe.cookware === 'steel-pot') {
    circles.push([-1.08, 0, .22], [1.08, 0, .22]);
  } else {
    const blue = recipe.cookware === 'blue-skillet';
    const gripRadius = recipe.cookware === 'skillet' ? .21 : .16;
    for (let offset = 1.04; offset <= (blue ? 1.65 : 2.06); offset += .17) {
      circles.push([0, offset, blue || offset < 1.25 ? .13 : gripRadius]);
    }
    if (recipe.cookware !== 'wok') circles.push([0, -1.03, .19]);
  }
  return circles.map(([x, depth, r]) => ({
    x: block.x + (x * cosine + depth * sine) * radius,
    z: z + (depth * cosine - x * sine) * radius,
    radius: r * radius,
  }));
}

export function cookwareTouches(a, b) {
  const first = cookwarePlacementCircles(a);
  const second = cookwarePlacementCircles(b);
  return first.some(p => second.some(q => Math.hypot(p.x - q.x, p.z - q.z) < p.radius + q.radius + .012));
}



export function countertopAngle(block) {
  const degrees = block.angle ?? (block.turn ?? 0) * 90 - (block.type === 'book' ? 12 : 0);
  return ((degrees % 360) + 360) % 360;
}

export function countertopFootprint(block) {
  const { width, depth } = BLOCKS[block.type];
  const radians = countertopAngle(block) * Math.PI / 180;
  const cosine = Math.abs(Math.cos(radians));
  const sine = Math.abs(Math.sin(radians));
  const recipe = FOOD_MODELS[block.type];
  const scale = recipe ? (block.diameter ?? recipe.diameter) / (recipe.modelDiameter ?? recipe.diameter) : 1;
  return [(width * cosine + depth * sine) * scale, (depth * cosine + width * sine) * scale];
}

export const RACKS = {
  none: 'No rack',
  rail: 'Low utensil rail',
  shelf: 'Shelf and pan rack',
};

const DRAFT_KEY = 'kitchen-layout-draft-v1';
const LIVE_KEY = 'kitchen-layout-applied-v1';
const STOCKED_LAYOUT_VERSION = 6;
const PORTFOLIO_LAYOUT_VERSION = 11;
const STARTER_BOOK = { id: 'recipe-book', type: 'book', parent: 'serving', x: .28, z: .03, turn: 0 };
const LEGACY_RANGE_DISHES = {
  'beef-stew': { burner: 1, angle: 7 },
  'steak-skillet': { burner: 3, angle: -17 },
};
const PREVIOUS_RANGE_DISHES = [
  ['beef-stew', 0, .64, 0],
  ['steak-skillet', 3, .68, -30],
  ['spaghetti', 2, .64, 0],
  ['stir-fry', 4, .70, 0],
  ['shakshuka', 5, .68, 30],
].map(([type, burner, diameter, angle]) => {
  const { x, z } = RANGE_BURNERS[burner];
  return { type, burner, x, z, diameter, angle };
});
const RANGE_DISHES = PREVIOUS_RANGE_DISHES.map(dish => ({
  ...dish,
  diameter: Number((dish.diameter * 1.06).toFixed(3)),
  cookwareHeight: Number((FOOD_MODELS[dish.type].height * 1.06).toFixed(3)),
  // Shift the front row slightly on its grates to clear the larger rear pots.
  z: dish.burner < 3 ? dish.z : .379,
}));

function upgradeLayout(layout) {
  if (layout.version >= 3) return layout;
  if (layout.version === 2) {
    const book = layout.blocks.find(block => block.id === STARTER_BOOK.id);
    if (book?.angle == null && book?.turn === 1) book.turn = STARTER_BOOK.turn;
    return { ...layout, version: 3 };
  }
  const counter = layout.blocks.find(block => block.id === STARTER_BOOK.parent && block.type === 'table');
  if (counter && !layout.blocks.some(block => block.type === 'book')) {
    const occupied = layout.blocks.filter(block => block.parent === counter.id);
    const [bookWidth, bookDepth] = countertopFootprint(STARTER_BOOK);
    const width = counter.width ?? BLOCKS.table.width;
    const depth = counter.depth ?? BLOCKS.table.depth;
    const fits = Math.abs(STARTER_BOOK.x) + bookWidth / 2 <= width / 2 &&
      Math.abs(STARTER_BOOK.z) + bookDepth / 2 <= depth / 2;
    const clear = occupied.every(block => {
      const [w, d] = countertopFootprint(block);
      return Math.abs(block.x - STARTER_BOOK.x) >= (w + bookWidth) / 2 ||
        Math.abs(block.z - STARTER_BOOK.z) >= (d + bookDepth) / 2;
    });
    if (fits && clear) layout.blocks.push({ ...STARTER_BOOK });
  }
  return { ...layout, version: 3 };
}

function addLegacyDishes(layout) {
  if (layout.version >= 4) return layout;
  const blocks = [...layout.blocks];
  const range = blocks.find(block => block.type === 'range');
  const hasFood = type => blocks.some(block => block.type === type);
  const addToRange = (type, burner, angle) => {
    if (!range || hasFood(type)) return;
    const { x, z } = RANGE_BURNERS[burner];
    const occupied = blocks.some(block => block.parent === range.id && Math.hypot(block.x - x, block.z - z) < .42);
    if (!occupied) blocks.push({ id: type, type, parent: range.id, x, z, burner, angle, turn: 0 });
  };
  for (const [type, { burner, angle }] of Object.entries(LEGACY_RANGE_DISHES)) addToRange(type, burner, angle);
  const oven = blocks.find(block => block.type === 'pizza');
  if (oven && !hasFood('margherita') && !blocks.some(block => block.parent === oven.id)) {
    blocks.push({ id: 'margherita', type: 'margherita', parent: oven.id,
      x: OVEN_MOUTH.x, z: OVEN_MOUTH.z, diameter: OVEN_MOUTH.maxDiameter, turn: 0 });
  }
  return { ...layout, version: 4, blocks };
}

function rangeDishFits(dish, neighbors) {
  return neighbors.every(other => {
    const recipe = FOOD_MODELS[other.type];
    if (recipe?.station === 'oven') return true;
    if (recipe?.cookware) return !cookwareTouches(dish, other);
    return Math.hypot(other.x - dish.x, other.z - dish.z) >= .42;
  });
}

function matchesRangePlacement(block, placement) {
  return placement && block.burner === placement.burner &&
    block.x === placement.x && block.z === placement.z &&
    block.angle === placement.angle && block.diameter === placement.diameter;
}

function enlargePresetCookware(blocks, range) {
  if (!range) return blocks;
  const updated = blocks.map(block => {
    if (block.id !== block.type || block.parent !== range.id || block.cookwareHeight != null) return block;
    const previous = PREVIOUS_RANGE_DISHES.find(dish => dish.type === block.type);
    const demo = LEGACY_RANGE_DISHES[block.type];
    const legacy = demo && { ...RANGE_BURNERS[demo.burner], ...demo };
    if (!matchesRangePlacement(block, previous) && !matchesRangePlacement(block, legacy)) return block;
    return { ...block, ...RANGE_DISHES.find(dish => dish.type === block.type) };
  });
  // Check the new placements together and keep any custom neighbors in place.
  return updated.every((block, index) => block === blocks[index] ||
    rangeDishFits(block, updated.filter(other => other !== block && other.parent === range.id)))
    ? updated : blocks;
}

function stockKitchen(layout) {
  const range = layout.blocks.find(block => block.type === 'range');
  const blocks = enlargePresetCookware([...layout.blocks], range);
  const griddle = blocks.find(block => block.type === 'griddle');
  const oven = blocks.find(block => block.type === 'pizza');

  function place(type, support, settings, fits) {
    if (!support || blocks.some(block => block.type === type)) return;
    const dish = { id: type, type, parent: support.id, turn: 0, ...settings };
    const neighbors = blocks.filter(block => block.parent === support.id);
    if (fits(dish, neighbors)) blocks.push(dish);
  }

  for (const { type, ...settings } of RANGE_DISHES) place(type, range, settings, rangeDishFits);

  if (griddle) {
    const width = (griddle.width ?? BLOCKS.griddle.width) - GRIDDLE_PLATE.edgeInset;
    const zone = width / 4;
    for (const [type, x, z] of [['smash-burgers', -zone, -.078], ['pancakes', zone, -.090]]) {
      place(type, griddle, { x, z, diameter: .60 }, (dish, neighbors) => {
        const [w, d] = countertopFootprint(dish);
        if (Math.abs(x) + w / 2 > width / 2 || Math.abs(z - GRIDDLE_PLATE.z) + d / 2 > GRIDDLE_PLATE.depth / 2) return false;
        return neighbors.every(other => {
          const [otherW, otherD] = countertopFootprint(other);
          return Math.abs(x - other.x) >= (w + otherW) / 2 + .018 ||
            Math.abs(z - other.z) >= (d + otherD) / 2 + .018;
        });
      });
    }
  }

  place('chocolate-chip-cookies', range, { x: OVEN_RACK.x, z: OVEN_RACK.z, diameter: .85 },
    (_dish, neighbors) => neighbors.every(other => FOOD_MODELS[other.type]?.station !== 'oven'));
  place('margherita', oven, { x: OVEN_MOUTH.x, z: OVEN_MOUTH.z, diameter: OVEN_MOUTH.maxDiameter },
    (_dish, neighbors) => !neighbors.length);
  return { ...layout, version: STOCKED_LAYOUT_VERSION, blocks };
}

const BASELINE_ROWS = [
  [-4, -7, 'ccccccccccccccc'],
  [-3, -7, 'csssssssssssssc'],
  [-2, -7, 'csssssssssssssc'],
  [-1, -7, 'csssssssssssssc'],
  [0, -7, 'cccccccccccsssc'],
  [1, 3, 'csssc'],
  [2, 3, 'csssc'],
  [3, 3, 'csssc'],
  [4, 3, 'csssc'],
  [5, 3, 'csssc'],
  [6, 3, 'csssc'],
  [7, 3, 'ccccc'],
];

const BASELINE_BLOCKS = [
  { id: 'fridge', type: 'fridge', x: -2.8475000488758093, z: -1.5455000026524064, turn: 0, hinge: 'left' },
  { id: 'range', type: 'range', x: 0.04749999165534957, z: -1.3800000000000001, turn: 0 },
  { id: 'sink', type: 'sink', x: 2.249999998807907, z: -1.4925000029653306, turn: 0, rack: 'shelf', rackWidth: 1.34, stocked: true },
  { id: 'flat-top', type: 'griddle', x: 3.771500020787121, z: 2.3124999666213997, turn: 3, width: 1.29, depth: 1.195 },
  { id: 'knife-board', type: 'board', parent: '4e2e80bb-4eef-4acd-bdc8-b3678ace6c4b', x: .08, z: .31, turn: 0 },
  { id: 'oil', type: 'bottles', parent: '4e2e80bb-4eef-4acd-bdc8-b3678ace6c4b', x: .26, z: -.34, turn: 1 },
  { id: 'plate-stack', type: 'plates', parent: '800d16b0-ceb8-4c1e-83f2-dc3399ab44e6', x: -.43, z: .35000000000000003, turn: 0 },
  { id: 'service-tray', type: 'tray', parent: '800d16b0-ceb8-4c1e-83f2-dc3399ab44e6', x: .69, z: .19, turn: 1 },
  { id: '800d16b0-ceb8-4c1e-83f2-dc3399ab44e6', type: 'table', name: 'Long prep table', width: 2.25, x: 3.6950000000000003, z: -1.0350000000000001, turn: 1 },
  { id: '451053ab-6163-417b-93d2-694354ed6267', type: 'table', name: 'Serving table', width: 1.48, x: 3.71, z: .8950000071525575, turn: 1 },
  { id: '912e22c3-0089-4d3f-8cac-def675a841c7', type: 'pizza', parent: '451053ab-6163-417b-93d2-694354ed6267', x: 0, z: 0, turn: 2 },
  { id: '4e2e80bb-4eef-4acd-bdc8-b3678ace6c4b', type: 'table', name: 'Short prep table', width: .85, x: -1.7800000238418583, z: -1.5545000236630437, turn: 0 },
  { id: 'b5529691-3c22-46a8-8023-57611f265874', type: 'tray', parent: '4e2e80bb-4eef-4acd-bdc8-b3678ace6c4b', x: -.05, z: -.33, turn: 1 },
  { id: '52c671fe-47bf-42a2-8089-1ee0befa0ccb', type: 'table', name: 'Short prep table', width: .85, x: 3.738000047400595, z: 3.395, turn: 1 },
  { id: '4022659b-387e-4ee6-8b0a-2f9479b21254', type: 'book', parent: '800d16b0-ceb8-4c1e-83f2-dc3399ab44e6', x: -.11, z: -.2, turn: 0, angle: 192 },
];

function addPortfolioAssociations(layout) {
  if (!layout || layout.version >= PORTFOLIO_LAYOUT_VERSION) return layout;
  const assignments = new Map();
  if (layout.version < 9) {
    for (const { dish, projectId } of PROJECT_MENU) {
      const block = layout.blocks.find(block => block.id === dish && block.type === dish)
        ?? layout.blocks.find(block => block.type === dish);
      if (block) assignments.set(block.id, projectId);
    }
  }
  return { ...layout, version: PORTFOLIO_LAYOUT_VERSION, blocks: layout.blocks.map(block => {
    if (layout.version >= 9 && block.id === 'beef-stew' && block.type === 'beef-stew' &&
        block.projectId === 'repurposed-macbook') return { ...block, projectId: 'custom-computer-hardware' };
    if (layout.version === 10) return block;
    if (block.type === 'fridge') return updateStarterPolaroid(layout.version < 8 ? refreshStarterDecorationPoses(block) : block);
    if (layout.version >= 9 || !Object.hasOwn(FOOD_MODELS, block.type)) return block;
    return { ...block, projectId: assignments.get(block.id) ?? null, relatedProjectIds: [] };
  }) };
}

export function starterLayout() {
  const finishes = { s: 'stone', c: 'clay' };
  const tiles = BASELINE_ROWS.flatMap(([z, left, row]) =>
    Array.from(row, (finish, column) => ({ x: left + column, z, finish: finishes[finish] })),
  );
  const layout = addPortfolioAssociations(stockKitchen({ tiles, blocks: structuredClone(BASELINE_BLOCKS) }));
  const fridge = layout.blocks.find(block => block.id === 'fridge');
  fridge.decorations = [
    {
      "id": "northwestern",
      "type": "northwestern",
      "x": -0.214,
      "y": 2.05,
      "angle": 7,
      "scale": 1,
      "action": "northwestern"
    },
    {
      "id": "peach",
      "type": "peach",
      "x": 0.234,
      "y": 2.01,
      "angle": -10,
      "scale": 1,
      "action": "atlanta"
    },
    {
      "id": "train",
      "type": "train",
      "x": 0.108,
      "y": 1.63,
      "angle": 5,
      "scale": 1,
      "action": "chicago"
    },
    {
      "id": "polaroid",
      "type": "polaroid",
      "x": -0.28,
      "y": 1.55,
      "angle": -7,
      "scale": 1,
      "action": "",
      "image": "/assets/portfolio/fridge-polaroid.jpg"
    },
    {
      "id": "resume",
      "type": "resume",
      "x": -0.143,
      "y": 1.025,
      "angle": 8,
      "scale": 1,
      "action": "resume"
    }
  ];
  return layout;
}

function load(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored && Array.isArray(stored.tiles) && Array.isArray(stored.blocks)) {
      const layout = addLegacyDishes(upgradeLayout(stored));
      const ovenIds = new Set(layout.blocks.filter(block => block.type === 'pizza').map(block => block.id));
      for (const dish of layout.blocks) {
        if (dish.type !== 'margherita' || !ovenIds.has(dish.parent)) continue;
        if (dish.x === 0 && dish.z === .57) dish.z = OVEN_MOUTH.z;
        dish.diameter = Math.min(dish.diameter ?? FOOD_MODELS.margherita.diameter, OVEN_MOUTH.maxDiameter);
      }
      return layout;
    }
  } catch {
    // The layout stays editable in memory if browser storage is unavailable.
  }
  return null;
}

function save(key, layout) {
  try {
    localStorage.setItem(key, JSON.stringify(layout));
    return true;
  } catch {
    return false;
  }
}

export function readAppliedLayout() {
  const layout = load(LIVE_KEY);
  if (!layout) return starterLayout();
  if (layout.version < 5) return addPortfolioAssociations(stockKitchen(layout));
  if (layout.version === 5) {
    const range = layout.blocks.find(block => block.type === 'range');
    return addPortfolioAssociations({ ...layout, version: STOCKED_LAYOUT_VERSION,
      blocks: enlargePresetCookware(layout.blocks, range) });
  }
  return addPortfolioAssociations(layout);
}

export function readDraftLayout() {
  return addPortfolioAssociations(load(DRAFT_KEY)) ?? readAppliedLayout();
}

export function saveDraftLayout(layout) {
  return save(DRAFT_KEY, layout);
}

export function applyLayout(layout) {
  return save(LIVE_KEY, { ...layout, version: PORTFOLIO_LAYOUT_VERSION });
}
