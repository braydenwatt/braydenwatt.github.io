import { sandboxLayout, studioStarter } from './sandbox.js';
import {
  BLOCKS, countertopAngle, countertopFootprint, FLOOR_STYLES,
  cookwareTouches, GRIDDLE_PLATE, OVEN_MOUTH, OVEN_RACK, RANGE_BURNERS, RACKS, starterLayout, TILE_SIZE,
} from '../kitchen-layout.js?v=food-polish';
import { kitchenAppearance, paintKitchenAppearance } from '../kitchen-appearance.js';
import { renderAppearanceSettings } from './appearance-settings.js';
import { FOOD_MODELS } from '../food-specs.js?v=food-polish';
import { dishProjectIds } from '../projects.js';
import { portfolioContent } from '../portfolio-content.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#scene-canvas');
const library = $('#block-library');
const inspector = $('#inspector');
const status = $('#status');
const undo = $('#undo');
const redo = $('#redo');
const floorGrid = $('#floor-grid');
const finishButtons = new Map();
const libraryButtons = new Map();
const cells = new Map();
const floorKey = (x, z) => x + ',' + z;
const snap = (value, increment) => Math.round(value / increment) * increment;
const limit = (value, min, max) => Math.min(max, Math.max(min, value));
const turn = value => (value + 4) % 4;

const authoring = globalThis.kitchenLocalAuthoring;
const builderKey = 'public-kitchen-builder-v1';
const savedKey = 'public-kitchen-layouts-v1';

function loadSaves() {
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey));
    if (saved?.slots?.some(slot => slot.id === saved.active)) {
      return { ...saved, slots: saved.slots.map(slot => ({ ...slot, layout: sandboxLayout(slot.layout) })) };
    }
    const previous = JSON.parse(localStorage.getItem(builderKey));
    if (Array.isArray(previous?.tiles) && Array.isArray(previous?.blocks)) {
      return { active: 'first', slots: [{ id: 'first', name: 'My kitchen', layout: sandboxLayout(previous) }] };
    }
  } catch { /* A fresh builder is available without storage. */ }
  return { active: 'first', slots: [{ id: 'first', name: 'My kitchen', layout: studioStarter() }] };
}

let saves = authoring ? null : loadSaves();
const activeSlot = () => saves.slots.find(slot => slot.id === saves.active);
const readBuilder = () => activeSlot().layout;

function saveBuilder(value) {
  activeSlot().layout = value;
  try {
    localStorage.setItem(savedKey, JSON.stringify(saves));
    return true;
  } catch { return false; }
}

const readDraftLayout = authoring?.readDraftLayout ?? readBuilder;
const saveDraftLayout = authoring?.saveDraftLayout ?? saveBuilder;
let layout = readDraftLayout();
let selected = null;
let tool = null;
let mode = 'scene';
let activity = 'build';
let floorTool = 'paint';
let finish = 'stone';
let stroke = null;
let floorDirty = false;
let snapGrid = $('#snap-grid').checked;
let gridSpacing = Number($('#grid-spacing').value);
let viewport;
const past = [];
const future = [];

function setMessage(text) {
  status.textContent = text;
}

function newButton(text, handler, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  if (className) button.className = className;
  button.addEventListener('click', handler);
  return button;
}

function blockOf(id, source = layout) {
  return source.blocks.find(block => block.id === id);
}

function blockName(block) {
  return block.type === 'table' && block.name ? block.name : BLOCKS[block.type].name;
}

function dimensions(block) {
  const spec = BLOCKS[block.type];
  return [block.width ?? spec.width, block.depth ?? spec.depth];
}

function footprintSize(block) {
  const [width, depth] = dimensions(block);
  return block.turn % 2 === 1 ? [depth, width] : [width, depth];
}

function floorPlacement(block, point) {
  if (!snapGrid) return { x: snap(point.x, .01), z: snap(point.z, .01) };
  const [width, depth] = footprintSize(block);
  return {
    x: snap(point.x - width / 2, TILE_SIZE * gridSpacing) + width / 2,
    z: snap(point.z - depth / 2, TILE_SIZE * gridSpacing) + depth / 2,
  };
}

function equipmentFits(block, position) {
  if (authoring) return true;
  const [width, depth] = footprintSize(block);
  const tileSet = new Set(layout.tiles.map(tile => floorKey(tile.x, tile.z)));
  const left = Math.floor((position.x - width / 2 + .025) / TILE_SIZE);
  const right = Math.floor((position.x + width / 2 - .025) / TILE_SIZE);
  const rear = Math.floor((position.z - depth / 2 + .025) / TILE_SIZE);
  const front = Math.floor((position.z + depth / 2 - .025) / TILE_SIZE);
  for (let z = rear; z <= front; z++) {
    for (let x = left; x <= right; x++) {
      if (!tileSet.has(floorKey(x, z))) return false;
    }
  }
  return !layout.blocks.some(other => {
    if (other.id === block.id || BLOCKS[other.type].prop) return false;
    const [otherWidth, otherDepth] = footprintSize(other);
    return Math.abs(other.x - position.x) < (width + otherWidth) / 2 - .025
      && Math.abs(other.z - position.z) < (depth + otherDepth) / 2 - .025;
  });
}

function addEquipment() {
  const block = tool.block;
  const center = floorPlacement(block, { x: 0, z: 0 });
  if (authoring || equipmentFits(block, center)) {
    placeBlock(center);
    return;
  }
  const candidates = layout.tiles.map(tile => floorPlacement(block, {
    x: (tile.x + .5) * TILE_SIZE, z: (tile.z + .5) * TILE_SIZE,
  })).sort((left, right) => Math.hypot(left.x, left.z) - Math.hypot(right.x, right.z));
  const available = candidates.find(position => equipmentFits(block, position));
  if (available) placeBlock(available);
  else setMessage('No clear space fits this object. Extend the platform or move nearby equipment.');
}

function remember(before) {
  if (authoring) return;
  past.push(before);
  if (past.length > 60) past.shift();
  future.length = 0;
}

function setLayout(next, message, fit = false) {
  remember(layout);
  layout = next;
  refresh(message, fit);
}

function changeBlock(id, changes, message) {
  const next = structuredClone(layout);
  Object.assign(blockOf(id, next), changes);
  setLayout(next, message);
}

function redrawScene(fit = false) {
  if (mode !== 'scene' && mode !== 'appearance') {
    floorDirty = true;
    return;
  }
  if (!authoring) updateStudioAppearance();
  viewport?.update(layout, { selected: mode === 'scene' ? selected : null, fit });
  floorDirty = false;
}

function refresh(message, fit = false, persist = true) {
  if (!blockOf(selected)) selected = null;
  renderInspector();
  redrawScene(fit);
  if (mode === 'floor') paintFloorView();
  updateControls();
  const saved = !persist || saveDraftLayout(layout);
  setMessage(saved ? message : message + ' Browser storage is unavailable.');
}

function updateControls() {
  if (!authoring) {
    undo.disabled = !past.length;
    redo.disabled = !future.length;
  }
  $('#tile-count').textContent = (authoring ? '' : layout.blocks.length + ' objects · ') + layout.tiles.length + ' tiles';
  for (const [key, button] of libraryButtons) button.setAttribute('aria-pressed', String(tool?.key === key));
  canvas.classList.toggle('placing', Boolean(tool));
  viewport?.previewFootprint(null);
  updateObjectTools();
  authoring?.setPreviewSceneEditor?.(mode === 'scene' && !$('.editor').hidden, selected);
  const name = tool?.block ? blockName(tool.block) : '';
  const hint = tool?.mode === 'move'
    ? 'Click a new position for ' + name + '.'
    : tool?.mode === 'add'
      ? BLOCKS[tool.block.type].prop
        ? 'Click a countertop to place ' + name + '.'
        : 'Click the floor to place ' + name + '.'
      : selected ? 'Use Block settings to edit the selection. Press R to rotate.'
        : 'Select a block in the kitchen, or find one in the library to add it.';
  $('#tool-hint').textContent = !authoring && !tool ? '' : hint + (authoring && tool ? ' Press Esc to cancel.' : '');
}

function updateObjectTools() {
  if (authoring) return;
  const tools = $('#object-tools');
  const point = selected && !tool && mode === 'scene' && ['build', 'cook'].includes(activity)
    ? viewport?.selectionAnchor(selected) : null;
  tools.hidden = !point || point.x < 5 || point.x > 95 || point.y < 5 || point.y > 95;
  if (!tools.hidden) {
    tools.style.left = point.x + '%';
    tools.style.top = point.y + '%';
  }
}

function rotateSelection() {
  const item = blockOf(selected);
  if (!item) return;
  if (BLOCKS[item.type].prop) rotateCountertopItem(item, countertopAngle(item) + 15);
  else changeBlock(selected, { turn: turn(item.turn + 1) }, 'Block rotated.');
}

function selectBlock(id) {
  selected = id;
  tool = null;
  viewport?.highlight(id);
  renderInspector();
  updateControls();
}

function stepHistory(direction) {
  const source = direction < 0 ? past : future;
  const destination = direction < 0 ? future : past;
  if (!source.length) return;
  destination.push(layout);
  layout = source.pop();
  tool = null;
  refresh(direction < 0 ? 'Change undone.' : 'Change restored.');
}

function previewAppearance(settings) {
  paintKitchenAppearance($('#scene-wrap'), settings);
  viewport?.setAppearance(settings);
  if (mode === 'appearance') authoring?.previewAppearance?.(settings);
}

function commitAppearance(settings) {
  if (JSON.stringify(settings) === JSON.stringify(kitchenAppearance(layout.appearance))) return;
  remember(layout);
  layout = { ...layout, appearance: settings };
  updateControls();
  setMessage(saveDraftLayout(layout, 'appearance')
    ? 'Appearance saved to the draft.'
    : 'Appearance changed. Browser storage is unavailable.');
}

function showMode(next) {
  if (next === mode) return;
  endStroke();
  if (authoring) tool = null;
  const wasAppearance = mode === 'appearance';
  mode = next;
  const isAppearance = next === 'appearance';
  $('.editor').dataset.mode = next;
  $('#scene-wrap').hidden = next !== 'scene' && !isAppearance;
  if (authoring) {
    $('.placement-guides').hidden = next !== 'scene';
    $('#tool-hint').hidden = next !== 'scene';
  }
  $('#scene-wrap').classList.toggle('kitchen-appearance', isAppearance);
  if (authoring) $('.appearance-preview-sign').hidden = !isAppearance;
  else updateStudioAppearance();
  $('#floor-workspace').hidden = next !== 'floor';
  $('#scene-tools').hidden = next !== 'scene';
  for (const view of ['scene', 'floor', 'appearance']) {
    $(`#${view}-mode`)?.setAttribute('aria-pressed', String(next === view));
  }
  if (authoring || isAppearance || wasAppearance) renderInspector();
  if (isAppearance || wasAppearance) {
    viewport?.previewFootprint(null);
    viewport?.showGrid(!isAppearance && snapGrid, gridSpacing);
    if (wasAppearance) viewport?.setAppearance(undefined);
  }
  if (authoring) updateControls();
  if (next === 'floor') paintFloorView();
  else if (floorDirty) redrawScene(authoring);
  else {
    viewport?.highlight(isAppearance ? null : selected);
    viewport?.render(authoring != null);
  }
}


function field(name, control) {
  const label = document.createElement('label');
  label.className = 'field';
  label.append(name, control);
  return label;
}

function optionMenu(values, current, onChange) {
  const select = document.createElement('select');
  for (const [value, label] of values) select.add(new Option(label, value));
  select.value = current;
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

function numberField(name, value, min, max, step, onChange) {
  const input = document.createElement('input');
  input.type = 'number';
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = Number(value.toFixed(3));
  input.addEventListener('change', () => {
    if (!Number.isFinite(input.valueAsNumber)) {
      input.value = value;
      return;
    }
    onChange(limit(input.valueAsNumber, min, max));
  });
  return field(name, input);
}

function row(...children) {
  const div = document.createElement('div');
  div.className = 'field-row';
  div.append(...children);
  return div;
}

function floorBounds(block) {
  const exact = viewport?.footprintBounds(block.id);
  if (exact) return exact;
  const [width, depth] = footprintSize(block);
  return {
    min: { x: block.x - width / 2, z: block.z - depth / 2 },
    max: { x: block.x + width / 2, z: block.z + depth / 2 },
  };
}

function alignmentControls(block) {
  const neighbors = layout.blocks.filter(item => item.id !== block.id && !BLOCKS[item.type]?.prop);
  if (!neighbors.length) return null;

  const group = document.createElement('div');
  group.className = 'alignment';
  const target = optionMenu(
    [['', 'Choose a block'], ...neighbors.map(item => [item.id, blockName(item)])],
    '',
    value => { align.disabled = !value; },
  );
  const alignments = [
    ['Back edges', 'z', 'min', 'min'],
    ['Front edges', 'z', 'max', 'max'],
    ['Left edges', 'x', 'min', 'min'],
    ['Right edges', 'x', 'max', 'max'],
    ['Right face to left face', 'x', 'max', 'min'],
    ['Left face to right face', 'x', 'min', 'max'],
    ['Front face to back face', 'z', 'max', 'min'],
    ['Back face to front face', 'z', 'min', 'max'],
  ];
  const edge = optionMenu(alignments.map(([label], i) => [String(i), label]), '0', () => {});
  const align = newButton('Align edges', () => {
    const neighbor = blockOf(target.value);
    if (!neighbor) return;
    const [, axis, from, to] = alignments[Number(edge.value)];
    const offset = floorBounds(neighbor)[to][axis] - floorBounds(block)[from][axis];
    changeBlock(block.id, { [axis]: block[axis] + offset },
      blockName(block) + ' aligned with ' + blockName(neighbor) + '.');
  });
  align.disabled = true;
  const actions = document.createElement('div');
  actions.className = 'inspector-actions';
  actions.append(align);
  group.append(field('Align with', target), field('Edge', edge), actions);
  return group;
}

function inspectorGroup(title, contents, open = true) {
  const details = document.createElement('details');
  details.className = 'inspector-group';
  details.open = open;
  const summary = document.createElement('summary');
  summary.textContent = title;
  details.append(summary, contents);
  return details;
}

function floorInspector() {
  const settings = layout.platform ?? {};
  const fields = document.createElement('div');
  fields.className = 'inspector-fields';
  const color = document.createElement('input');
  color.type = 'color';
  color.value = settings.color ?? '#4c4843';
  const update = changes => setLayout({ ...layout, platform: { ...settings, ...changes } }, 'Platform saved.');
  color.addEventListener('change', () => update({ color: color.value }));
  fields.append(field('Platform edge', color),
    numberField('Edge thickness (scene units)', settings.thickness ?? .252, .08, .5, .01, thickness => update({ thickness })));
  inspector.replaceChildren(inspectorGroup('Platform', fields));
}

function updateStudioAppearance() {
  const settings = kitchenAppearance(layout.appearance);
  $('#scene-wrap').classList.add('kitchen-appearance');
  paintKitchenAppearance($('#scene-wrap'), settings);
  viewport?.setAppearance(settings);
}

function renderInspector() {
  if (authoring && mode === 'floor') {
    $('#inspector-title').textContent = 'Floor plan';
    const help = document.createElement('p');
    help.className = 'inspector-help';
    help.textContent = 'Choose Paint and a finish to add tiles, or Erase to remove them. Switch to 3D layout to move equipment.';
    inspector.replaceChildren(help);
    return;
  }
  if (!authoring && activity === 'floor') {
    $('#inspector-title').textContent = 'Floor properties';
    floorInspector();
    return;
  }
  $('#inspector-title').textContent = (mode === 'appearance' || activity === 'style') ? 'Scene style' : authoring ? 'Block settings' : 'Properties';
  if (mode === 'appearance' || activity === 'style') {
    const settings = kitchenAppearance(layout.appearance);
    renderAppearanceSettings(inspector, settings, previewAppearance, commitAppearance, !authoring, next => {
      if (authoring) authoring.replayEntrance(next);
      else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) viewport?.playEntrance(next);
    });
    previewAppearance(settings);
    return;
  }
  const choices = layout.blocks.map(block => {
    const support = blockOf(block.parent);
    const location = support ? ' on ' + blockName(support) : '';
    return [block.id, blockName(block) + (authoring ? location : '')];
  });
  if (authoring) choices.sort(([, a], [, b]) => a.localeCompare(b));
  const picker = optionMenu(
    [['', 'Select a block'], ...choices],
    selected ?? '', id => {
      selectBlock(id || null);
      if (authoring) inspector.querySelector('select')?.focus();
    },
  );
  inspector.replaceChildren(field('Selected block', picker));
  const block = blockOf(selected);

  if (tool?.mode === 'add') {
    const hint = document.createElement('p');
    hint.className = 'inspector-help';
    hint.textContent = BLOCKS[tool.block.type].prop
      ? 'Click a countertop, or choose a surface here.'
      : authoring ? 'Click the floor, or add the block at the center and enter its coordinates.'
        : 'Choose a clear spot on the platform, or place it in the nearest open space.';
    inspector.append(hint);
    const actions = document.createElement('div');
    actions.className = 'inspector-actions';
    if (BLOCKS[tool.block.type].prop) {
      const supports = layout.blocks.filter(item => canSupport(item, tool.block));
      if (supports.length) {
        const selector = optionMenu(
          [['', 'Choose a surface'], ...supports.map(item => [item.id, blockName(item)])],
          '', parent => {
            const support = blockOf(parent);
            if (!support) return;
            const position = countertopPlacement(support, tool.block, preferredPosition(tool.block));
            if (position) placeBlock(position);
            else setMessage('That cooking station is occupied.');
          },
        );
        inspector.append(field('Place on', selector));
      }
    } else {
      actions.append(newButton(authoring ? 'Add at center' : 'Place in open space', addEquipment));
    }
    actions.append(newButton('Cancel placement', () => {
      tool = null;
      renderInspector();
      updateControls();
    }));
    inspector.append(actions);
    return;
  }

  if (!block) {
    const help = document.createElement('p');
    help.className = 'inspector-help';
    help.textContent = authoring ? 'Select a block to change its position, rotation, or settings.'
      : 'Select an object to edit its position, size or rotation.';
    inspector.append(help);
    return;
  }

  const fields = document.createElement('div');
  fields.className = 'inspector-fields';
  const spec = BLOCKS[block.type];
  const edit = (changes, message = 'Block updated.') => changeBlock(block.id, changes, message);
  if (!authoring) {
    const heading = document.createElement('div');
    heading.className = 'inspector-heading';
    const sample = [...libraryButtons.values()].find(button => button.textContent === blockName(block))?.querySelector('canvas');
    if (sample) {
      const thumb = document.createElement('canvas');
      thumb.width = sample.width;
      thumb.height = sample.height;
      thumb.getContext('2d').drawImage(sample, 0, 0);
      heading.append(thumb);
    }
    heading.append(blockName(block));
    inspector.append(heading);
  }
  const [width, depth] = dimensions(block);
  const coordinateLimit = spec.prop ? 2 : 9;
  fields.append(row(
    numberField(spec.prop ? 'Counter X' : 'Position X', block.x, -coordinateLimit, coordinateLimit, .01, x => edit({ x, burner: undefined })),
    numberField(spec.prop ? 'Counter Z' : 'Position Z', block.z, -coordinateLimit, coordinateLimit, .01, z => edit({ z, burner: undefined })),
  ));
  if (spec.prop) {
    fields.append(numberField('Rotation (°)', countertopAngle(block), -360, 360, .01,
      angle => rotateCountertopItem(block, angle)));
  } else {
    fields.append(field('Rotation', optionMenu(
      [['0', '0°'], ['1', '90°'], ['2', '180°'], ['3', '270°']],
      String(block.turn), value => edit({ turn: Number(value) }, 'Block rotated.'),
    )));
  }

  if (spec.size) {
    const length = numberField('Length', width, block.type === 'sink' ? 1.28 : block.type === 'griddle' ? .88 : .45, 4, .01, value => edit({ width: value }));
    if (block.type === 'griddle') fields.append(length);
    else fields.append(row(length, numberField('Depth', depth, block.type === 'sink' ? .88 : .58, 2, .01, value => edit({ depth: value }))));
  }

  if (block.type === 'sink') {
    fields.append(field('Overhead rack', optionMenu(Object.entries(RACKS), block.rack ?? 'none',
      rack => edit({ rack }, 'Sink rack swapped.'))));
    if (block.rack && block.rack !== 'none') {
      fields.append(numberField('Rack width', Math.min(width, block.rackWidth ?? width), .65, width, .01,
        rackWidth => edit({ rackWidth })));
      const stocked = document.createElement('input');
      stocked.type = 'checkbox';
      stocked.checked = block.stocked !== false;
      stocked.addEventListener('change', () => edit({ stocked: stocked.checked }));
      const checkbox = document.createElement('label');
      checkbox.className = 'check';
      checkbox.append(stocked, 'Stock rack with cookware');
      fields.append(checkbox);
    }
  }

  if (block.type === 'range' && authoring) {
    const rail = document.createElement('input');
    rail.type = 'checkbox';
    rail.checked = block.ticketRail !== false;
    rail.addEventListener('change', () => edit({ ticketRail: rail.checked }));
    const label = document.createElement('label');
    label.className = 'check';
    label.append(rail, 'Order ticket rail');
    fields.append(label);
    if (authoring) fields.append(newButton('Edit order tickets', authoring.editTickets));
  }

  if (block.type === 'fridge') {
    fields.append(field('Door hinge', optionMenu([['left', 'Left'], ['right', 'Right']],
      block.hinge ?? 'left', hinge => edit({ hinge }))));
    if (authoring) fields.append(newButton('Edit fridge magnets', () => authoring.editMagnets(block.id)));
  }
  if (spec.prop) {
    const currentSupport = blockOf(block.parent);
    const available = layout.blocks.filter(item => canSupport(item, block));
    fields.append(field('Surface', optionMenu(available.map(item => [item.id, blockName(item)]),
      currentSupport?.id ?? '', parent => {
        const position = countertopPlacement(blockOf(parent), block, preferredPosition(block));
        if (position) edit(position, 'Moved to another surface.');
        else {
          renderInspector();
          setMessage('That cooking station is occupied.');
        }
      })));

    const recipe = FOOD_MODELS[block.type];
    if (recipe) {
      if (currentSupport?.type === 'range' && recipe.cookware) {
        const options = RANGE_BURNERS.flatMap(({ label }, index) =>
          burnerAvailable(currentSupport, block, index) ? [[String(index), label]] : []);
        fields.append(field('Burner', optionMenu([['', 'Custom position'], ...options],
          String(block.burner ?? ''), burner => {
            if (burner === '') edit({ burner: undefined });
            else {
              const index = Number(burner);
              edit(burnerPosition(currentSupport, block, index), 'Moved to ' + RANGE_BURNERS[index].label.toLowerCase() + '.');
            }
          })));
      }
      const usesScale = ['griddle', 'oven'].includes(recipe.station);
      const toControl = diameter => usesScale ? diameter / recipe.diameter * 100 : diameter;
      const maxDiameter = currentSupport?.type === 'pizza' ? OVEN_MOUTH.maxDiameter : recipe.maxDiameter;
      fields.append(numberField(usesScale ? 'Scale (%)' : recipe.cookware ? 'Cookware diameter' : 'Diameter',
        toControl(block.diameter ?? recipe.diameter), toControl(recipe.minDiameter), toControl(maxDiameter),
        usesScale ? .1 : .001, value => {
          const diameter = usesScale ? value * recipe.diameter / 100 : value;
          const updated = { ...block, diameter };
          const coordinates = currentSupport && !['range', 'pizza'].includes(currentSupport.type)
            ? countertopPosition(currentSupport, updated, block) : {};
          edit({ diameter, ...coordinates }, 'Dish size updated.');
        }));
      if (recipe.cookware) {
        fields.append(numberField('Cookware height', block.cookwareHeight ?? recipe.height,
          recipe.minHeight, recipe.maxHeight, .001, cookwareHeight => edit({ cookwareHeight }, 'Cookware height updated.')));
      }
      if (authoring) {
        const { projects } = portfolioContent(layout);
        const linked = dishProjectIds(block, projects);
        const summary = document.createElement('p');
        summary.className = 'inspector-help';
        summary.textContent = linked.length ? linked.map(id => projects[id].title).join(' · ') : 'No projects assigned';
        fields.append(summary, newButton('Edit project assignments', () => authoring.editDish(block.id)));
      }
    }
  }
  if (authoring) inspector.append(fields);
  else {
    const transform = document.createElement('div');
    transform.className = 'inspector-fields';
    transform.append(...[...fields.children].slice(0, spec.size ? 3 : 2));
    inspector.append(inspectorGroup('Transform', transform));
    if (fields.children.length) inspector.append(inspectorGroup('Object settings', fields));
  }

  const actions = document.createElement('div');
  actions.className = 'inspector-actions';
  actions.append(
    newButton('Move', () => startMove(block)),
    newButton('Duplicate', () => duplicateBlock(block)),
    newButton('Remove', () => removeBlock(block), 'remove'),
  );
  inspector.append(actions);
  if (!spec.prop) {
    const alignment = alignmentControls(block);
    if (alignment) inspector.append(alignment);
  }
}

function makeId() {
  return crypto.randomUUID();
}

function descendants(id, blocks) {
  const children = blocks.filter(block => block.parent === id);
  return children.flatMap(child => [child, ...descendants(child.id, blocks)]);
}

function startMove(block) {
  showMode('scene');
  tool = { mode: 'move', block };
  renderInspector();
  updateControls();
}

function removeBlock(block) {
  const ids = new Set([block.id, ...descendants(block.id, layout.blocks).map(item => item.id)]);
  selected = null;
  tool = null;
  setLayout({ ...layout, blocks: layout.blocks.filter(item => !ids.has(item.id)) }, 'Object removed.');
}

function duplicateBlock(block) {
  const next = structuredClone(layout);
  const id = makeId();
  const offset = BLOCKS[block.type].prop ? .13 : TILE_SIZE;
  const copy = { ...block, id, x: block.x + offset };
  const parent = blockOf(block.parent);
  if (FOOD_MODELS[block.type] && parent && ['range', 'pizza', 'griddle'].includes(parent.type)) {
    const position = countertopPlacement(parent, copy, copy);
    if (!position) {
      setMessage('Choose another surface before duplicating this dish.');
      return;
    }
    Object.assign(copy, position);
  }
  next.blocks.push(copy);
  const ids = new Map([[block.id, id]]);
  for (const child of descendants(block.id, layout.blocks)) {
    const childId = makeId();
    ids.set(child.id, childId);
    next.blocks.push({ ...child, id: childId, parent: ids.get(child.parent) });
  }
  selected = id;
  tool = null;
  setLayout(next, 'Block duplicated.');
}

function burnerPosition(support, item, index) {
  const { x, z } = item.parent === support.id && item.burner === index ? item : RANGE_BURNERS[index];
  return { x, z, burner: index };
}

function burnerAvailable(support, item, index) {
  const candidate = { ...item, ...burnerPosition(support, item, index) };
  return !layout.blocks.some(block => {
    const recipe = FOOD_MODELS[block.type];
    if (block.parent !== support.id || block.id === item.id || recipe?.station === 'oven') return false;
    return Math.hypot(block.x - candidate.x, block.z - candidate.z) < .41 ||
      (recipe?.cookware && cookwareTouches(candidate, block));
  });
}

function canSupport(support, item) {
  if (!support || support.id === item.id || !BLOCKS[support.type]?.surface) return false;
  const recipe = FOOD_MODELS[item.type];
  if (support.type === 'pizza') return recipe?.station === 'pizza';
  if (item.type === 'pizza' && support.type !== 'table') return false;
  if (recipe) {
    if (support.type === 'range') return recipe.station === 'burner' || recipe.station === 'oven';
    if (support.type !== 'table' && !(support.type === 'griddle' && recipe.station === 'griddle')) return false;
  }
  const [width, depth] = surfaceDimensions(support);
  const [itemWidth, itemDepth] = countertopFootprint(item);
  return width >= itemWidth - .03 && depth >= itemDepth - .03;
}

function surfaceDimensions(support) {
  const [width, depth] = dimensions(support);
  return support.type === 'griddle' ? [width - GRIDDLE_PLATE.edgeInset, GRIDDLE_PLATE.depth] : [width, depth];
}

function placementIsClear(support, item, position) {
  const [width, depth] = countertopFootprint(item);
  return !layout.blocks.some(block => {
    if (block.parent !== support.id || block.id === item.id) return false;
    const [otherWidth, otherDepth] = countertopFootprint(block);
    return Math.abs(block.x - position.x) < (width + otherWidth) / 2 + .018 &&
      Math.abs(block.z - position.z) < (depth + otherDepth) / 2 + .018;
  });
}

function preferredPosition(item) {
  const row = FOOD_MODELS[item.type]?.preferredRow;
  return { x: 0, z: row === 'back' ? RANGE_BURNERS[1].z : row === 'front' ? RANGE_BURNERS[4].z : 0 };
}

function countertopPlacement(support, item, point) {
  const recipe = FOOD_MODELS[item.type];
  if (support.type === 'pizza' || (support.type === 'range' && recipe?.station === 'oven')) {
    const oven = support.type === 'range';
    const occupied = layout.blocks.some(block => block.parent === support.id && block.id !== item.id &&
      (!oven || FOOD_MODELS[block.type]?.station === 'oven'));
    const { x, z } = oven ? OVEN_RACK : OVEN_MOUTH;
    const position = { parent: support.id, x, z, burner: undefined };
    if (!oven) position.diameter = Math.min(item.diameter ?? recipe.diameter, OVEN_MOUTH.maxDiameter);
    return occupied ? null : position;
  }

  if (support.type === 'range' && recipe?.cookware) {
    const available = RANGE_BURNERS.map((burner, index) => ({
      index, distance: Math.hypot(point.x - burner.x, point.z - burner.z),
    })).filter(({ index }) => burnerAvailable(support, item, index));
    available.sort((a, b) => a.distance - b.distance);
    if (!available.length) return null;
    return { parent: support.id, ...burnerPosition(support, item, available[0].index) };
  }

  let position = countertopPosition(support, item, point);
  if (support.type === 'griddle' && recipe?.station === 'griddle') {
    const [width] = surfaceDimensions(support);
    const zones = [-.25, .25].map(side => countertopPosition(support, item, { x: width * side, z: GRIDDLE_PLATE.z }));
    zones.sort((a, b) => Math.abs(a.x - point.x) - Math.abs(b.x - point.x));
    position = zones.find(zone => placementIsClear(support, item, zone)) ??
      (placementIsClear(support, item, position) ? position : null);
    if (!position) return null;
  }
  return { parent: support.id, ...position, burner: undefined };
}

function countertopPosition(support, item, point) {
  const [width, depth] = surfaceDimensions(support);
  const [itemWidth, itemDepth] = countertopFootprint(item);
  const xRoom = Math.max(0, (width - itemWidth) / 2);
  const zRoom = Math.max(0, (depth - itemDepth) / 2);
  const centerZ = support.type === 'griddle' ? GRIDDLE_PLATE.z : 0;
  return { x: limit(point.x, -xRoom, xRoom), z: limit(point.z, centerZ - zRoom, centerZ + zRoom) };
}

function rotateCountertopItem(block, degrees) {
  const angle = countertopAngle({ ...block, angle: degrees });
  const rotated = { ...block, angle };
  const support = blockOf(block.parent);
  const coordinates = support && !(FOOD_MODELS[block.type] && ['range', 'pizza'].includes(support.type))
    ? countertopPosition(support, rotated, block) : {};
  changeBlock(block.id, { angle, ...coordinates }, 'Block rotated.');
}

function placement(event, quiet = false, target = viewport) {
  const { block } = tool;
  if (!BLOCKS[block.type].prop) {
    const point = target.point(event);
    if (!point) return null;
    const position = floorPlacement(block, point);
    if (equipmentFits(block, position)) return position;
    if (!quiet) setMessage('Choose a clear spot on the platform.');
    return null;
  }

  const hit = blockOf(target.pick(event));
  const support = canSupport(hit, block) ? hit : blockOf(hit?.parent);
  if (!canSupport(support, block)) {
    if (!quiet) setMessage('Choose a compatible cooking surface or a counter large enough for ' + blockName(block) + '.');
    return null;
  }
  const point = target.point(event, support.id);
  if (!point) return null;
  const position = countertopPlacement(support, block, { x: snap(point.x, .05), z: snap(point.z, .05) });
  if (!position && !quiet) setMessage('That cooking station is occupied.');
  return position;
}

const catalog = [
  ['Equipment', [
    ['short-table', { type: 'table', name: 'Short prep table', width: .85 }],
    ['serving-table', { type: 'table', name: 'Serving table', width: 1.48 }],
    ['long-table', { type: 'table', name: 'Long prep table', width: 2.25 }],
    ...['sink', 'range', 'griddle', 'fridge'].map(type => [type, { type }]),
  ]],
  ['Countertop', ['pizza', 'board', 'tray'].map(type => [type, { type }])],
  ['Decorations', ['plates', 'bottles', 'book'].map(type => [type, { type }])],
  ['Cookware', [['pan', { type: 'pan' }]]],
  ['Dishes', Object.keys(FOOD_MODELS).map(type => [type, { type }])],
];
const thumbnails = [];

if (authoring) {
  const search = $('#block-search');
  function filterAssets() {
    const current = $('.editor').dataset.activity;
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const group of library.children) {
      const cooking = ['Dishes', 'Cookware'].includes(group.dataset.category);
      const inMode = current === (cooking ? 'cook' : 'build');
      for (const button of group.querySelectorAll('button')) {
        button.hidden = !inMode || ![group.dataset.category, button.textContent].join(' ').toLowerCase().includes(query);
      }
      group.hidden = !group.querySelector('button:not([hidden])');
      if (!group.hidden) {
        matches++;
        if (query) group.open = true;
      }
    }
    $('#block-search-empty').hidden = matches > 0 || !['build', 'cook'].includes(current);
  }
  search.addEventListener('input', filterAssets);
  window.addEventListener('kitchen-local-activity', filterAssets);
  queueMicrotask(filterAssets);
}

function startPlacement(key, item) {
  showMode('scene');
  selected = null;
  viewport?.highlight(null);
  tool = { mode: 'add', key, block: { x: 0, z: 0, turn: 0, ...item } };
  renderInspector();
  updateControls();
}

for (const [title, items] of catalog) {
  const section = document.createElement('details');
  section.className = 'studio-category';
  section.dataset.category = title;
  section.open = true;
  const heading = document.createElement('summary');
  heading.textContent = title;
  const grid = document.createElement('div');
  grid.className = 'library-grid';
  for (const [key, block] of items) {
    const button = newButton(blockName(block), () => {
      startPlacement(key, block);
      authoring?.revealCanvas?.();
    });
    const thumbnail = document.createElement('canvas');
    thumbnail.width = 176;
    thumbnail.height = 120;
    thumbnail.setAttribute('aria-hidden', 'true');
    button.prepend(thumbnail);
    button.draggable = true;
    button.addEventListener('dragstart', event => {
      startPlacement(key, block);
      event.dataTransfer.setData('application/x-kitchen-asset', key);
      event.dataTransfer.effectAllowed = 'copy';
    });
    button.addEventListener('dragend', event => {
      if (event.dataTransfer.dropEffect === 'none' && tool?.key === key) selectBlock(null);
    });
    thumbnails.push({ block: { x: 0, z: 0, turn: 0, ...block }, canvas: thumbnail });
    libraryButtons.set(key, button);
    grid.append(button);
  }
  section.append(heading, grid);
  library.append(section);
}

function isAssetDrag(event) {
  return viewport && tool?.mode === 'add'
    && event.dataTransfer.types.includes('application/x-kitchen-asset');
}

function placementGuide(event) {
  if (!viewport || !tool) return;
  const item = tool.block;
  if (!BLOCKS[item.type].prop) {
    const point = viewport.point(event);
    if (point) {
      const position = floorPlacement(item, point);
      viewport.previewFootprint(position, ...footprintSize(item), equipmentFits(item, position), item, item.turn * Math.PI / 2);
    }
    return;
  }
  if (authoring) return;
  const position = placement(event, true);
  const point = position ? viewport.surfaceGuide(position.parent, position) : viewport.point(event);
  if (point) {
    if (!position) point.y = .049;
    const support = position && blockOf(position.parent);
    const yaw = ((support?.turn ?? 0) * 90 + countertopAngle(item)) * Math.PI / 180;
    viewport.previewFootprint(point, ...footprintSize(item), Boolean(position), item, yaw);
  } else viewport.previewFootprint(null);
}

canvas.addEventListener('dragover', event => {
  if (!isAssetDrag(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  placementGuide(event);
});
canvas.addEventListener('dragleave', () => viewport?.previewFootprint(null));
canvas.addEventListener('drop', event => {
  if (!isAssetDrag(event)) return;
  event.preventDefault();
  const position = placement(event);
  if (position) placeBlock(position);
});

canvas.addEventListener('pointermove', placementGuide);
canvas.addEventListener('pointerleave', () => viewport?.previewFootprint(null));

function placeOrSelect(event, target) {
  if (!target) return;
  if (!tool) {
    selectBlock(target.pick(event));
    return;
  }
  const position = placement(event, false, target);
  if (!position) return;

  if (tool.mode === 'move') {
    const id = tool.block.id;
    tool = null;
    changeBlock(id, position, 'Block moved.');
    return;
  }

  placeBlock(position);
}

canvas.addEventListener('click', event => placeOrSelect(event, viewport));
if (authoring) {
  window.addEventListener('kitchen-preview-pick', ({ detail }) => {
    if (mode !== 'scene' || $('.editor').hidden) return;
    placeOrSelect(null, {
      pick: () => detail.id,
      point: (_, supportId) => supportId ? detail.surfaces[supportId] : detail.floor,
    });
  });
}

function placeBlock(position) {
  const next = structuredClone(layout);
  const block = { ...tool.block, ...position, id: makeId() };
  if (!authoring && block.type === 'fridge') block.decorations = [];
  if (!authoring && block.type === 'range') block.ticketRail = false;
  next.blocks.push(block);
  selected = block.id;
  tool = null;
  setLayout(next, blockName(block) + ' added.');
}

for (const [value, preset] of Object.entries(FLOOR_STYLES)) {
  const button = newButton(preset.name, () => {
    finish = value;
    setFloorTool('paint');
  });
  const swatch = document.createElement('span');
  swatch.className = 'finish-swatch';
  swatch.style.setProperty('--swatch', preset.colors[0]);
  button.prepend(swatch);
  finishButtons.set(value, button);
  $('#floor-finishes').append(button);
}

for (let z = -10; z < 10; z++) {
  for (let x = -10; x < 10; x++) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    const id = floorKey(x, z);
    tile.dataset.cell = id;
    if (authoring) tile.tabIndex = x === -10 && z === -10 ? 0 : -1;
    tile.addEventListener('click', event => {
      // Pointer strokes are handled by the grid so keyboard clicks don't paint twice.
      if (event.detail !== 0) return;
      paintTile(id);
      endStroke();
    });
    floorGrid.append(tile);
    cells.set(id, { button: tile, x, z });
  }
}

if (authoring) {
  let tabbable = cells.get(floorKey(-10, -10)).button;
  floorGrid.addEventListener('focusin', event => {
    if (!event.target.matches('.tile')) return;
    tabbable.tabIndex = -1;
    tabbable = event.target;
    tabbable.tabIndex = 0;
  });
  floorGrid.addEventListener('keydown', event => {
    const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const offset = offsets[event.key];
    const cell = cells.get(event.target.dataset.cell);
    if (!offset || !cell) return;
    event.preventDefault();
    cells.get(floorKey(cell.x + offset[0], cell.z + offset[1]))?.button.focus();
  });
}

function setFloorTool(next) {
  floorTool = next;
  $('#paint').setAttribute('aria-pressed', String(next === 'paint'));
  $('#erase').setAttribute('aria-pressed', String(next === 'erase'));
  for (const [value, button] of finishButtons) {
    button.setAttribute('aria-pressed', String(next === 'paint' && finish === value));
  }
}

function paintCell(cell, tile) {
  const preset = FLOOR_STYLES[tile?.finish];
  if (preset) {
    cell.button.dataset.finish = tile.finish;
    cell.button.style.setProperty('--swatch', preset.colors[0]);
  } else {
    delete cell.button.dataset.finish;
  }
  cell.button.setAttribute('aria-label', 'Tile ' + cell.x + ', ' + cell.z + ' · ' + (preset?.name ?? 'empty'));
}

function paintFloorView() {
  const tiles = new Map(layout.tiles.map(tile => [floorKey(tile.x, tile.z), tile]));
  const equipment = layout.blocks.filter(block => !BLOCKS[block.type].prop);
  for (const [id, cell] of cells) {
    paintCell(cell, tiles.get(id));
    const x = (cell.x + .5) * TILE_SIZE;
    const z = (cell.z + .5) * TILE_SIZE;
    const occupied = equipment.some(block => {
      const [width, depth] = dimensions(block);
      const rotated = block.turn % 2 === 1;
      return Math.abs(x - block.x) < (rotated ? depth : width) / 2 &&
        Math.abs(z - block.z) < (rotated ? width : depth) / 2;
    });
    cell.button.toggleAttribute('data-occupied', occupied);
  }
}

function paintTile(id) {
  const cell = cells.get(id);
  if (!cell) return;
  const index = layout.tiles.findIndex(tile => tile.x === cell.x && tile.z === cell.z);
  const existing = layout.tiles[index];
  if (floorTool === 'erase' ? !existing : existing?.finish === finish) return;
  if (!stroke) stroke = structuredClone(layout);
  if (floorTool === 'erase') {
    layout.tiles.splice(index, 1);
    paintCell(cell, null);
  } else {
    const tile = { x: cell.x, z: cell.z, finish };
    if (existing) layout.tiles[index] = tile;
    else layout.tiles.push(tile);
    paintCell(cell, tile);
  }
}

function endStroke() {
  if (!stroke) return;
  remember(stroke);
  stroke = null;
  floorDirty = true;
  updateControls();
  setMessage(saveDraftLayout(layout) ? 'Floor updated.' : 'Floor updated. Browser storage is unavailable.');
}

floorGrid.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  const id = event.target.closest('.tile')?.dataset.cell;
  if (!id) return;
  floorGrid.setPointerCapture(event.pointerId);
  paintTile(id);
});
floorGrid.addEventListener('pointermove', event => {
  if (!floorGrid.hasPointerCapture(event.pointerId)) return;
  const target = document.elementFromPoint(event.clientX, event.clientY);
  paintTile(target?.closest('.tile')?.dataset.cell);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) floorGrid.addEventListener(event, endStroke);

$('#scene-mode').addEventListener('click', () => showMode('scene'));
$('#floor-mode').addEventListener('click', () => showMode('floor'));
$('#appearance-mode')?.addEventListener('click', () => showMode('appearance'));
function updateSnapSettings() {
  snapGrid = $('#snap-grid').checked;
  gridSpacing = Number($('#grid-spacing').value);
  $('#grid-spacing').disabled = !snapGrid;
  viewport?.showGrid(snapGrid, gridSpacing);
  viewport?.previewFootprint(null);
}
$('#snap-grid').addEventListener('change', updateSnapSettings);
$('#grid-spacing').addEventListener('change', updateSnapSettings);
$('#fit').addEventListener('click', () => viewport?.fit());
if (authoring) {
  for (const [id, yaw, zoom] of [
    ['orbit-left', -.32, 1], ['orbit-right', .32, 1], ['zoom-out', 0, 1 / 1.18], ['zoom-in', 0, 1.18],
  ]) $('#' + id).addEventListener('click', () => viewport?.orbit(yaw, 0, zoom));
}
$('#paint').addEventListener('click', () => setFloorTool('paint'));
$('#erase').addEventListener('click', () => setFloorTool('erase'));
if (!authoring) {
  undo.addEventListener('click', () => stepHistory(-1));
  redo.addEventListener('click', () => stepHistory(1));
}
$('#reset').addEventListener('click', () => {
  if (authoring && !confirm('Restore starter blocks and floor tiles? Block settings and links will reset. You can undo this.')) return;
  tool = null;
  selected = null;
  const starter = authoring ? starterLayout() : studioStarter();
  const next = authoring ? { ...layout, blocks: starter.blocks, tiles: starter.tiles } : starter;
  setLayout(next, 'Starter layout restored. You can undo this change.', true);
});
$('#apply')?.addEventListener('click', () => {
  if ($('.editor').hidden) return;
  endStroke();
  setMessage(authoring.applyLayout(layout)
    ? 'Applied in this browser. Open The Kitchen to see your changes.'
    : 'This browser could not save the layout.');
});

$('#export')?.addEventListener('click', () => {
  if (!viewport) return;
  if (mode === 'floor') showMode('scene');
  viewport.previewFootprint(null);
  viewport.showGrid(false, gridSpacing);
  viewport.highlight(null);
  canvas.toBlob(blob => {
    if (!blob) { setMessage('Could not export the kitchen.'); return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-kitchen.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Kitchen PNG exported.');
  }, 'image/png');
  viewport.showGrid(mode === 'scene' && snapGrid, gridSpacing);
  viewport.highlight(mode === 'scene' ? selected : null);
});

document.addEventListener('keydown', event => {
  if (authoring && $('.editor').hidden) return;
  if (event.key === 'Escape' && tool) {
    tool = null;
    renderInspector();
    updateControls();
    return;
  }
  if (event.target.matches?.('input, select, textarea, [contenteditable]')) return;
  if (!authoring && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    stepHistory(event.shiftKey ? 1 : -1);
  }
  if (mode === 'scene' && selected && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const block = blockOf(selected);
    if (event.key.toLowerCase() === 'g') {
      event.preventDefault();
      startMove(block);
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeBlock(block);
      return;
    }
    if (event.shiftKey && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      duplicateBlock(block);
    }
  }
  if (event.key.toLowerCase() === 'r'  && !event.metaKey && !event.ctrlKey && mode === 'scene') {
    if (tool?.mode === 'add') {
      const item = tool.block;
      if (BLOCKS[item.type].prop) {
        item.angle = countertopAngle({ ...item, angle: countertopAngle(item) + 15 });
      } else {
        item.turn = turn(item.turn + 1);
      }
      renderInspector();
      viewport?.previewFootprint(null);
      setMessage('Placement rotated.');
    } else if (selected) rotateSelection();
  }
});

if (!authoring) {
  const shell = $('.editor');
  const picker = $('#saved-layouts');
  const search = $('#asset-search');
  const modeButtons = [...document.querySelectorAll('.studio-rail button')];
  const floorToolbar = $('.floor-toolbar');
  const contextTools = $('#context-tools');
  const preview = $('#studio-preview');
  let previewing = false;

  function searchAssets() {
    const query = search.value.trim().toLowerCase();
    let found = false;
    for (const group of library.children) {
      const matchesMode = activity === 'cook'
        ? ['Dishes', 'Cookware'].includes(group.dataset.category)
        : activity === 'build' && !['Dishes', 'Cookware'].includes(group.dataset.category);
      for (const button of group.querySelectorAll('button')) {
        button.hidden = !button.textContent.toLowerCase().includes(query);
      }
      group.hidden = !matchesMode || !group.querySelector('button:not([hidden])');
      if (!group.hidden && query) group.open = true;
      found ||= !group.hidden;
    }
    $('#empty-assets').hidden = found || !['build', 'cook'].includes(activity);
  }

  function togglePreview(show) {
    if (previewing === show) return;
    if (show) {
      endStroke();
      viewport?.previewFootprint(null);
      try { sessionStorage.setItem('kitchen-studio-preview', JSON.stringify(layout)); }
      catch { setMessage('Could not open the preview. Browser storage is unavailable.'); return; }
      preview.src = './preview.html';
    } else {
      preview.removeAttribute('src');
    }
    previewing = show;
    shell.dataset.preview = String(show);
    preview.hidden = !show;
    $('#preview-mode').setAttribute('aria-pressed', String(show));
    $('#rail-preview').setAttribute('aria-pressed', String(show));
    $('#preview-mode').textContent = show ? 'Exit preview' : 'Preview';
  }

  function setActivity(next) {
    togglePreview(false);
    activity = next;
    shell.dataset.activity = next;
    tool = null;
    for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.activity === next));
    $('#library-title').textContent = { build: 'Assets', cook: 'Food & cookware', floor: 'Floor tools', style: 'Style' }[next];
    $('#asset-search-label').hidden = !['build', 'cook'].includes(next);
    contextTools.replaceChildren();
    if (next === 'floor') contextTools.append(floorToolbar);
    else $('#floor-workspace').prepend(floorToolbar);
    if (next === 'cook') contextTools.append(newButton('Preview cooking', () => togglePreview(true)));
    if (next === 'style') contextTools.append(newButton('Open style controls', () => {
      if ($('#properties-panel').hidden) $('#toggle-inspector').click();
      inspector.querySelector('select')?.focus();
    }));
    showMode(next === 'floor' ? 'floor' : 'scene');
    renderInspector();
    updateControls();
    searchAssets();
  }

  search.addEventListener('input', searchAssets);
  for (const button of modeButtons) button.addEventListener('click', () => setActivity(button.dataset.activity));
  for (const id of ['preview-mode', 'rail-preview']) $('#' + id).addEventListener('click', () => togglePreview(!previewing));
  window.addEventListener('message', event => {
    if (event.origin === location.origin && event.source === preview.contentWindow &&
        event.data === 'kitchen-studio-exit-preview') {
      togglePreview(false);
      $('#preview-mode').focus();
    }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && previewing) togglePreview(false); });
  $('#studio-help').addEventListener('click', () => $('#shortcuts-dialog').showModal());
  $('#move-selection').addEventListener('click', () => { if (selected) startMove(blockOf(selected)); });
  $('#rotate-selection').addEventListener('click', rotateSelection);
  searchAssets();

  function updateSaves() {
    picker.replaceChildren(...saves.slots.map(slot => new Option(slot.name, slot.id)));
    picker.value = saves.active;
    $('#delete-layout').disabled = saves.slots.length < 2;
  }

  function openLayout(id) {
    togglePreview(false);
    endStroke();
    saves.active = id;
    layout = readBuilder();
    selected = null;
    tool = null;
    past.length = future.length = 0;
    updateSaves();
    refresh('Opened ' + activeSlot().name + '.', true);
  }

  updateSaves();
  picker.addEventListener('change', () => openLayout(picker.value));
  const newDialog = $('#new-dialog');
  $('#new-layout').addEventListener('click', () => {
    newDialog.returnValue = '';
    newDialog.querySelector('[name=name]').value = 'Kitchen ' + (saves.slots.length + 1);
    newDialog.showModal();
  });
  newDialog.addEventListener('close', () => {
    if (newDialog.returnValue !== 'create') return;
    const name = newDialog.querySelector('[name=name]').value.trim();
    if (!name) return;
    const template = newDialog.querySelector('[name=template]').value;
    const id = makeId();
    saves.slots.push({ id, name, layout: studioStarter(template) });
    openLayout(id);
  });
  $('#duplicate-layout').addEventListener('click', () => {
    const id = makeId();
    saves.slots.push({ id, name: activeSlot().name + ' copy', layout: structuredClone(layout) });
    $('.document-actions').open = false;
    openLayout(id);
  });
  $('#delete-layout').addEventListener('click', () => {
    if (saves.slots.length < 2 || !confirm('Delete “' + activeSlot().name + '”?')) return;
    const id = saves.active;
    saves.slots = saves.slots.filter(slot => slot.id !== id);
    $('.document-actions').open = false;
    openLayout(saves.slots[0].id);
  });
  $('#rename-layout').addEventListener('click', () => {
    const name = prompt('Rename this kitchen', activeSlot().name)?.trim();
    if (!name) return;
    activeSlot().name = name;
    updateSaves();
    setMessage(saveBuilder(layout) ? 'Kitchen renamed.' : 'Browser storage is unavailable.');
  });

  const panelKey = 'kitchen-studio-panels-v1';
  let panels = {};
  try { panels = JSON.parse(localStorage.getItem(panelKey)) ?? {}; } catch { /* Use automatic defaults. */ }

  function savePanels() {
    try { localStorage.setItem(panelKey, JSON.stringify(panels)); } catch { /* Keep the session settings. */ }
  }

  for (const [side, toggleId, panelId, width] of [
    ['left', 'toggle-library', 'asset-panel', 220], ['right', 'toggle-inspector', 'properties-panel', 252],
  ]) {
    const toggle = $('#' + toggleId);
    const panel = $('#' + panelId);
    const grip = $('#' + (side === 'left' ? 'library' : 'inspector') + '-grip');
    const state = panels[side] ?? { open: matchMedia('(min-width: 776px)').matches, width };
    panels[side] = state;
    function applyPanel() {
      panel.hidden = !state.open;
      grip.hidden = !state.open;
      shell.dataset[side] = state.open ? 'open' : 'closed';
      shell.style.setProperty('--studio-' + side, limit(state.width, 160, 360) + 'px');
      toggle.setAttribute('aria-expanded', String(state.open));
      grip.setAttribute('aria-valuenow', String(state.width));
    }
    grip.setAttribute('aria-valuemin', '160');
    grip.setAttribute('aria-valuemax', '360');
    applyPanel();
    toggle.addEventListener('click', () => { state.open = !state.open; applyPanel(); savePanels(); });
    let drag;
    grip.addEventListener('pointerdown', event => {
      drag = { x: event.clientX, width: state.width };
      grip.setPointerCapture(event.pointerId);
    });
    grip.addEventListener('pointermove', event => {
      if (!drag) return;
      const direction = side === 'left' ? 1 : -1;
      state.width = limit(Math.round(drag.width + direction * (event.clientX - drag.x)), 160, 360);
      applyPanel();
    });
    grip.addEventListener('lostpointercapture', () => { drag = undefined; savePanels(); });
    grip.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === 'ArrowLeft' ? -12 : 12;
      state.width = limit(state.width + (side === 'left' ? step : -step), 160, 360);
      applyPanel();
      savePanels();
    });
  }

  for (const [id, yaw, zoom] of [
    ['orbit-left', -.32, 1], ['orbit-right', .32, 1], ['zoom-out', 0, 1 / 1.18], ['zoom-in', 0, 1.18],
  ]) $('#' + id).addEventListener('click', () => viewport?.orbit(yaw, 0, zoom));

  let orbitPointer;
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 2 && event.button !== 1) return;
    event.preventDefault();
    orbitPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, pan: event.button === 1 || event.shiftKey };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (orbitPointer?.id !== event.pointerId) return;
    if (orbitPointer.pan) viewport?.pan(event.clientX - orbitPointer.x, event.clientY - orbitPointer.y);
    else viewport?.orbit((orbitPointer.x - event.clientX) * .009, (event.clientY - orbitPointer.y) * .009);
    orbitPointer.x = event.clientX;
    orbitPointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { orbitPointer = undefined; });
  canvas.addEventListener('wheel', event => {
    if (!viewport || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    viewport.orbit(0, 0, Math.exp(-event.deltaY * units * .0018));
  }, { passive: false });
}

setFloorTool('paint');
renderInspector();
updateControls();
setMessage('Draft changes save in this browser.');
if (authoring) {
  window.addEventListener('kitchen-draft-change', event => {
    const { source, message } = event.detail;
    if (source === 'layout' || source === 'appearance') return;
    if (source === 'history-error') {
      setMessage(message);
      return;
    }
    layout = readDraftLayout();
    stroke = null;
    tool = null;
    past.length = future.length = 0;
    refresh(message ?? 'Draft updated.', false, false);
  });
} else {
  window.addEventListener('storage', event => {
    if (event.key !== savedKey) return;
    saves = loadSaves();
    $('#saved-layouts').replaceChildren(...saves.slots.map(slot => new Option(slot.name, slot.id)));
    $('#saved-layouts').value = saves.active;
    layout = readDraftLayout();
    past.length = future.length = 0;
    refresh('Draft updated from another editor.', false, false);
  });
}

import('../diorama.js?v=kitchen-studio')
  .then(({ createKitchenViewport }) => {
    viewport = createKitchenViewport(canvas, { editor: true, capture: !authoring, stableFraming: !authoring, onRender: updateObjectTools });
    if ($('#export')) $('#export').disabled = false;
    viewport.showGrid(mode !== 'appearance' && snapGrid, gridSpacing);
    if (!authoring) updateStudioAppearance();
    else if (mode === 'appearance') viewport.setAppearance(kitchenAppearance(layout.appearance));
    redrawScene(true);
    import('./thumbnails.js').then(({ paintThumbnails }) => paintThumbnails(thumbnails))
      .catch(error => console.warn('Asset thumbnails could not render', error));
  })
  .catch(error => {
    console.warn('Editor preview could not start', error);
    $('#webgl-message').hidden = false;
  });
