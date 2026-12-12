import * as THREE from './vendor/three/three.module.min.js';
import { group } from './furniture.js?v=food-polish';
import { foodMaterial, foodMesh } from './cookware-models.js?v=food-polish';

function outline(points, smooth) {
  const shape = new THREE.Shape();
  if (!smooth) {
    points.forEach(([x, z], index) => index ? shape.lineTo(x, -z) : shape.moveTo(x, -z));
  } else {
    const last = points.at(-1);
    shape.moveTo((last[0] + points[0][0]) / 2, -(last[1] + points[0][1]) / 2);
    points.forEach(([x, z], i) => {
      const next = points[(i + 1) % points.length];
      shape.quadraticCurveTo(x, -z, (x + next[0]) / 2, -(z + next[1]) / 2);
    });
  }
  shape.closePath();
  return shape;
}

export function solid(parent, points, height, bevel, color, x, y, z, turn = 0, smooth = true) {
  const geometry = new THREE.ExtrudeGeometry(outline(points, smooth), {
    depth: Math.max(.0004, height - bevel * 2), bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: smooth ? 8 : 1, steps: 1,
  });
  const surface = Array.isArray(color) || color.isMaterial ? color : foodMaterial(color);
  const solid = foodMesh(parent, geometry, surface, x, y + bevel, z);
  solid.rotation.set(-Math.PI / 2, 0, turn, 'YXZ');
  return solid;
}

export function radialPoints(radius, bumps) {
  return bumps.map((amount, i) => {
    const angle = i / bumps.length * Math.PI * 2;
    return [Math.cos(angle) * radius * amount, Math.sin(angle) * radius * amount];
  });
}

export function vein(parent, points, width, color) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return foodMesh(parent, new THREE.TubeGeometry(curve, 10, width, 5, false), foodMaterial(color));
}

export function herbLeaf(parent, x, y, z, width, length, angle, color, raised = .006) {
  const leaf = group(parent, x, y, z, angle);
  const geometry = new THREE.BufferGeometry();
  const columns = 8;
  const vertices = [];
  const index = [];
  for (let row = 0; row <= columns; row++) {
    const t = row / columns;
    const shape = Math.sin(Math.PI * t) ** .79;
    const half = width * shape * .5;
    const nz = length * (t - .5);
    const mid = raised * (shape * .34 + t * .45);
    vertices.push(-half * (1 + t * .12), mid + raised * .1, nz,
      width * .095 * shape, mid + raised * shape, nz,
      half, mid - raised * .20, nz);
    if (row > 0) {
      const base = row * 3;
      index.push(base - 3, base, base - 2, base, base + 1, base - 2,
        base - 2, base + 1, base - 1, base + 1, base + 2, base - 1);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const surface = foodMaterial(color, { roughness: .63 });
  surface.side = THREE.DoubleSide;
  foodMesh(leaf, geometry, surface);
  if (width >= .023) {
    vein(leaf, [[0, .001, -length * .44], [width * .06, raised * 1.31, 0],
      [0, raised * .55, length * .45]], .00085, '#9ca85c');
  }
  return leaf;
}

export function sculptedSurface(parent, points, profile, tint, roughness, clearcoat = 0) {
  const contour = outline(points, true).getSpacedPoints(64).slice(0, -1);
  const position = [];
  const colors = [];
  const indices = [];
  const base = foodMaterial('#ffffff', { roughness, clearcoat });
  base.vertexColors = true;
  for (const [layerIndex, layer] of profile.entries()) {
    contour.forEach((point, column) => {
      const x = point.x * layer.radius;
      const z = -point.y * layer.radius;
      const y = layer.height(x, z);
      position.push(x, y, z);
      const color = tint(x, y, z, layer.radius);
      colors.push(color.r, color.g, color.b);
      if (layerIndex) {
        const current = layerIndex * contour.length + column;
        const next = layerIndex * contour.length + (column + 1) % contour.length;
        const below = current - contour.length;
        const belowNext = next - contour.length;
        indices.push(below, current, belowNext, current, next, belowNext);
      }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return foodMesh(parent, geometry, base);
}

