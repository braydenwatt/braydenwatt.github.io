import * as THREE from './vendor/three/three.module.min.js';
import { box, cylinder, group, material, oval, palette } from './furniture.js?v=food-polish';
import { CIRCUIT_PARTS, decorationCanvas, DECORATION_STYLES, peachOutline } from './decoration-art.js';
import { fridgeDecorations, imageSource } from './portfolio-content.js';

function printedMesh(node, geometry, surface, { image, onLoad } = {}) {
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    map: texture, roughness: .81, alphaTest: .5,
  }));
  mesh.userData.ownedMaterial = true;
  mesh.userData.ownedTexture = texture;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  node.add(mesh);
  if (image) {
    const frame = surface.getContext('2d');
    const photo = new Image();
    if (image.startsWith('http')) photo.crossOrigin = 'anonymous';
    photo.onload = () => {
      const padding = mesh.userData.photoFrame;
      const width = surface.width - 2 * (padding ? 17 : 4);
      const height = surface.height - (padding ? 72 : 8);
      const ratio = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
      const cropW = width / ratio;
      const cropH = height / ratio;
      frame.drawImage(photo, (photo.naturalWidth - cropW) / 2, (photo.naturalHeight - cropH) / 2,
        cropW, cropH, padding ? 17 : 4, padding ? 20 : 4, width, height);
      texture.needsUpdate = true;
      onLoad?.();
    };
    photo.src = image;
  }
  return mesh;
}

export function addTicketRail(rangeNode, categories) {
  const rail = group(rangeNode, 0, 0, -.665);
  rail.name = 'Order ticket rail';
  for (const x of [-1.245, 1.245]) {
    cylinder(rail, x, 1.527, 0, .048, .048, .055, palette.seam);
    cylinder(rail, x, 1.973, 0, .027, .027, .878, palette.steelDark);
  }
  box(rail, 0, 2.419, 0, 2.563, .065, .075, palette.steel, .024);
  box(rail, 0, 2.425, .041, 2.507, .024, .014, palette.edge, .006);
  const slips = [
    [-.695, .294, .332, -.055, '#eee1c4', '#824838'],
    [-.136, .310, .306, .038, '#f3ead2', '#4b6053'],
    [.535, .311, .341, -.031, '#e9d8b8', '#745978'],
  ];
  Object.entries(categories).slice(0, slips.length).forEach(([id, record], index) => {
    const [x, width, height, tilt, color, ink] = slips[index];
    const hinge = group(rail, x, 2.419, .037);
    const ticket = group(hinge, 0, -.044, .011);
    const clip = group(hinge, 0, -.044, .011);
    hinge.name = 'Order ticket hinge';
    hinge.userData.category = id;
    hinge.userData.ticketSize = [width, height];
    hinge.userData.paper = ticket;
    ticket.rotation.z = clip.rotation.z = tilt;
    const paper = box(ticket, 0, -height / 2 + .009, .004, width, height, .010, color, .009);
    paper.userData.outline = true;
    box(clip, 0, .018, .018, width * .51, .047, .021, palette.seam, .007);
    const print = printedMesh(ticket, new THREE.PlaneGeometry(width - .013, height - .013),
      ticketPrint(record.printHeading || record.title, color, ink));
    print.position.set(0, -height / 2 + .009, .010);
    print.castShadow = false;
  });
  return rail;
}

function ticketPrint(title, paper, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 276;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 256, 276);
  ctx.fillStyle = ink;
  ctx.fillRect(20, 45, 216, 4);
  ctx.font = 'bold 31px monospace';
  const lines = [];
  for (const word of title.toUpperCase().split(/\s+/)) {
    const joined = lines.length ? lines.at(-1) + ' ' + word : word;
    if (lines.length && ctx.measureText(joined).width <= 216) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  lines.slice(0, 4).forEach((line, index) => ctx.fillText(line, 20, 85 + 32 * index, 216));
  ctx.fillStyle = '#806c54';
  const start = 96 + Math.min(lines.length, 4) * 32;
  for (let i = 0; i < 3; i++) ctx.fillRect(20, start + i * 16, 170 - i * 22, 2);
  return canvas;
}

function peach(node, spec) {
  const shape = new THREE.Shape();
  peachOutline(shape);
  const magnet = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
    depth: spec.thick / spec.height, bevelEnabled: true, bevelSize: .026, bevelThickness: .02, bevelSegments: 2,
  }), material(spec.edge, .07));
  magnet.scale.set(spec.width * .99, spec.height * .99, spec.height);
  magnet.castShadow = magnet.receiveShadow = true;
  magnet.userData.outline = true;
  node.add(magnet);
}

function circuitParts(node, z) {
  for (const { x, y, z: offset, width, height, depth, color, radius, round } of CIRCUIT_PARTS) {
    if (round) oval(node, x, y, z + offset, width / 2, height / 2, depth / 2, color);
    else box(node, x, y, z + offset, width, height, depth, color, radius);
  }
}

export function addFridgeDecorations(fridge, block, onLoad) {
  const handedness = fridge.cabinet.scale.x;
  const decorations = [];
  for (const item of fridgeDecorations(block)) {
    const spec = DECORATION_STYLES[item.type];
    if (!spec) continue;
    const { width, height, thick, radius, edge } = spec;
    const scale = Math.max(.45, Math.min(1.8, Number(item.scale) || 1));
    const node = group(fridge.door, -.565 + handedness * item.x, item.y, .113);
    node.scale.set(scale * handedness, scale, scale);
    node.rotation.z = THREE.MathUtils.degToRad(item.angle) * handedness;
    if (item.type === 'peach') peach(node, spec);
    else box(node, 0, 0, thick / 2, width, height, thick, edge, radius).userData.outline = Boolean(item.action);
    const face = printedMesh(node, new THREE.PlaneGeometry(width, height), decorationCanvas(item.type), {
      image: imageSource(item.image), onLoad,
    });
    face.position.z = thick + (item.type === 'peach' ? .009 : .002);
    face.castShadow = false;
    face.userData.photoFrame = item.type === 'polaroid';
    if (item.type === 'pcb') circuitParts(node, face.position.z);
    if (item.type === 'resume' || item.type === 'polaroid') {
      const pin = item.type === 'resume' ? '#b26d49' : '#437e88';
      oval(node, item.type === 'resume' ? -.016 : .064, height / 2 - .015, face.position.z,
        .028, .028, .017, pin);
    }
    decorations.push({ item, node, width: width * scale, height: height * scale });
  }
  return decorations;
}
