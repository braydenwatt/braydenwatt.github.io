import * as THREE from './vendor/three/three.module.min.js';
import { box, material } from './furniture.js?v=food-polish';
import { FLOOR_STYLES, TILE_SIZE } from './kitchen-layout.js?v=food-polish';

const key = (x, z) => x + ',' + z;

function outlineLoops(tiles) {
  const filled = new Set(tiles.map(tile => key(tile.x, tile.z)));
  const outgoing = new Map();
  const edges = [];
  const directions = [
    [0, -1, 0, 0, 1, 0],
    [1, 0, 1, 0, 1, 1],
    [0, 1, 1, 1, 0, 1],
    [-1, 0, 0, 1, 0, 0],
  ];
  for (const { x, z } of tiles) {
    directions.forEach(([dx, dz, x1, z1, x2, z2], direction) => {
      if (filled.has(key(x + dx, z + dz))) return;
      const edge = { x: x + x1, z: z + z1, end: key(x + x2, z + z2), direction };
      const start = key(edge.x, edge.z);
      if (!outgoing.has(start)) outgoing.set(start, []);
      outgoing.get(start).push(edge);
      edges.push(edge);
    });
  }

  const seen = new Set();
  const loops = [];
  for (const origin of edges) {
    if (seen.has(origin)) continue;
    const trace = [];
    let edge = origin;
    do {
      seen.add(edge);
      trace.push(edge);
      const candidates = outgoing.get(edge.end) ?? [];
      const priorities = [1, 0, 3, 2];
      edge = priorities.map(turn =>
        candidates.find(next => next.direction === (edge.direction + turn) % 4 &&
          (!seen.has(next) || next === origin)),
      ).find(Boolean);
    } while (edge && edge !== origin);
    if (edge !== origin || trace.length < 4) continue;

    const points = trace.filter((item, i) => item.direction !== trace[(i + trace.length - 1) % trace.length].direction);
    const area = points.reduce((sum, point, i) => {
      const next = points[(i + 1) % points.length];
      return sum + point.x * next.z - point.z * next.x;
    }, 0);
    loops.push({ points, area });
  }
  return loops;
}

function inside(point, polygon) {
  let intersects = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if ((a.z > point.z) !== (b.z > point.z) &&
        point.x < (b.x - a.x) * (point.z - a.z) / (b.z - a.z) + a.x) {
      intersects = !intersects;
    }
  }
  return intersects;
}

function pathFrom(loop, path) {
  loop.points.forEach(({ x, z }, i) => {
    if (i === 0) path.moveTo(x * TILE_SIZE, -z * TILE_SIZE);
    else path.lineTo(x * TILE_SIZE, -z * TILE_SIZE);
  });
  path.closePath();
  return path;
}

function layer(room, contours, color, height, base, bevel) {
  if (!contours.length) return;
  const geometry = new THREE.ExtrudeGeometry(contours, {
    depth: height, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 2, steps: 1,
  });
  const platform = new THREE.Mesh(geometry, material(color));
  platform.userData.useVerticesForFraming = true;
  platform.rotation.x = -Math.PI / 2;
  platform.position.y = base;
  platform.receiveShadow = true;
  room.add(platform);
}

export function buildFloor(room, tiles, edge = {}) {
  const loops = outlineLoops(tiles);
  const interiors = loops.filter(loop => loop.area < 0);
  const contours = loops.filter(loop => loop.area > 0).map(loop => {
    const shape = pathFrom(loop, new THREE.Shape());
    for (const hole of interiors) {
      if (inside(hole.points[0], loop.points)) shape.holes.push(pathFrom(hole, new THREE.Path()));
    }
    return shape;
  });

  const thickness = Number.isFinite(edge.thickness) ? Math.max(.08, Math.min(.5, edge.thickness)) : .252;
  const color = /^#[0-9a-f]{6}$/i.test(edge.color) ? edge.color : '#4c4843';
  layer(room, contours, color, thickness, -.051 - thickness, .026);
  layer(room, contours, '#8b8376', .043, -.042, .010);
  const clayMaterials = new Map();
  for (const tile of tiles) {
    const { colors } = FLOOR_STYLES[tile.finish] ?? FLOOR_STYLES.stone;
    const shade = Math.abs(tile.x * 7 + tile.z * 4 + Math.floor(tile.x / 4)) % colors.length;
    const piece = box(room, (tile.x + .5) * TILE_SIZE, .02, (tile.z + .5) * TILE_SIZE,
      TILE_SIZE - .013, .032, TILE_SIZE - .013, colors[shade], .006);
    if (tile.finish === 'clay') {
      if (!clayMaterials.has(shade)) {
        clayMaterials.set(shade, piece.material.clone());
        piece.userData.ownedMaterial = true;
      }
      piece.material = clayMaterials.get(shade);
    }
  }

  const dark = new THREE.Color();
  const light = new THREE.Color();
  // Keep the quieter alternating variation of the original hand-laid tiles.
  const shadeMix = [.3, 1, .8, 0];
  return function setClayPalette(settings) {
    const { clayDark = '#b08b77', clayLight = '#bb967e' } = settings ?? {};
    const original = clayDark === '#b08b77' && clayLight === '#bb967e';
    dark.set(clayDark);
    light.set(clayLight);
    for (const [shade, surface] of clayMaterials) {
      if (original) surface.color.set(FLOOR_STYLES.clay.colors[shade]);
      // Limit the clay's diffuse reflectance under the bright kitchen lights.
      else surface.color.lerpColors(dark, light, shadeMix[shade]).multiplyScalar(.58);
    }
  };
}
