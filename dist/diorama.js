import * as THREE from './vendor/three/three.module.min.js';
import { buildKitchen } from './kitchen-room.js?v=kitchen-studio';
import { disposeRoom } from './furniture.js?v=food-polish';
import { dishProjectIds } from './projects.js';
import { experienceURL, magnetURL, projectURL, resumeURL } from './portfolio-page.js';
import { BLOCKS, TILE_SIZE } from './kitchen-layout.js?v=food-polish';
import { FOOD_MODELS } from './food-specs.js?v=food-polish';
import { makeKitchenMotion, motionPreference, runVisibleAnimation } from './kitchen-motion.js?v=cookbook-page-depth';
import { kitchenAppearance, kitchenEntrancePose } from './kitchen-appearance.js';

function shadowTexture(color = '#584332', softness = 60) {
  const texture = document.createElement('canvas');
  texture.width = 128;
  texture.height = 128;
  const paint = texture.getContext('2d');
  const edge = color === '#584332' ? '#7f6041' : color;
  const radius = 47 - softness * .4;
  const gradient = paint.createRadialGradient(64, 64, radius, 64, 64, 63);
  gradient.addColorStop(0, color + '58');
  gradient.addColorStop(.58, edge + '27');
  gradient.addColorStop(1, edge + '00');
  paint.fillStyle = gradient;
  paint.fillRect(0, 0, 128, 128);
  const surface = new THREE.CanvasTexture(texture);
  surface.colorSpace = THREE.SRGBColorSpace;
  return surface;
}

function shadowPlane(scene, surface, x, y, z, width, depth, opacity = 1) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: surface, transparent: true, depthWrite: false, opacity }),
  );
  shadow.userData.ownedMaterial = true;
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(x, y, z);
  scene.add(shadow);
  return shadow;
}

function softenContacts(room, contacts, tiles, surface, platform) {
  let ground;
  if (tiles.length) {
    const xs = tiles.map(tile => (tile.x + .5) * TILE_SIZE);
    const zs = tiles.map(tile => (tile.z + .5) * TILE_SIZE);
    const left = Math.min(...xs), right = Math.max(...xs);
    const rear = Math.min(...zs), front = Math.max(...zs);
    const thickness = platform && Number.isFinite(platform.thickness)
      ? THREE.MathUtils.clamp(platform.thickness, .08, .5) : .252;
    ground = shadowPlane(room, surface, (left + right) / 2, -.100 - thickness, (front + rear) / 2,
      right - left + 2.25, front - rear + 2.15);
  }
  for (const [x, z, width, depth] of contacts) {
    shadowPlane(room, surface, x, .039, z, width, depth, .75);
  }
  return ground;
}

export function lightKitchen(scene) {
  scene.add(new THREE.HemisphereLight('#f7f7f3', '#9e9d95', 1.62));
  const sunlight = new THREE.DirectionalLight('#fff3e4', 2.36);
  sunlight.position.set(-3, 9, 5);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.camera.left = -7;
  sunlight.shadow.camera.right = 7;
  sunlight.shadow.camera.top = 7;
  sunlight.shadow.camera.bottom = -7;
  sunlight.shadow.camera.far = 24;
  sunlight.shadow.normalBias = .025;
  sunlight.shadow.bias = -.00035;
  sunlight.shadow.radius = 3;
  scene.add(sunlight);
  const fill = new THREE.DirectionalLight('#d9e7ec', .98);
  fill.position.set(7, 4, -2);
  scene.add(fill);

  // Broad studio highlights keep the brushed metal legible from the fixed camera.
  const studio = document.createElement('canvas');
  studio.width = 256;
  studio.height = 128;
  const paint = studio.getContext('2d');
  paint.fillStyle = '#a6a5a0';
  paint.fillRect(0, 0, 256, 128);
  paint.fillStyle = '#e0eaf0';
  paint.fillRect(12, 20, 41, 47);
  paint.fillStyle = '#fff5e8';
  paint.fillRect(118, 10, 67, 34);
  paint.fillStyle = '#6b7878';
  paint.fillRect(197, 43, 44, 43);
  const reflection = new THREE.CanvasTexture(studio);
  reflection.colorSpace = THREE.SRGBColorSpace;
  reflection.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = reflection;
  scene.environmentIntensity = .75;
}

function roomCorners(room, exactFloor = false) {
  room.updateWorldMatrix(true, true);
  const corners = [];
  room.traverse(mesh => {
    if (!mesh.isMesh || mesh.userData.skipFraming) return;
    const geometry = mesh.geometry;
    if (exactFloor && mesh.userData.useVerticesForFraming) {
      // The platform's bounding box includes the empty corner of an L-shaped floor.
      const positions = geometry.attributes.position;
      for (let index = 0; index < positions.count; index++) {
        corners.push(new THREE.Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld));
      }
      return;
    }
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          corners.push(new THREE.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld));
        }
      }
    }
  });
  return corners;
}

function fitCamera(camera, corners, aspect, compact, inspection, orbit) {
  if (inspection) {
    camera.position.copy(inspection.center).add(inspection.direction);
    camera.lookAt(inspection.center);
    corners = inspection.corners;
  } else {
    camera.position.set(12, 10.3, 5.7);
    if (orbit) {
      const position = new THREE.Spherical().setFromVector3(camera.position.clone().sub(new THREE.Vector3(0, 1.4, 0)));
      position.theta += orbit.yaw;
      position.phi = THREE.MathUtils.clamp(position.phi + orbit.pitch, .12, 1.46);
      camera.position.setFromSpherical(position);
      camera.position.y += 1.4;
    }
    camera.lookAt(0, 1.4, 0);
  }
  camera.updateMatrixWorld();
  const view = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const corner of corners) {
    view.expandByPoint(point.copy(corner).applyMatrix4(camera.matrixWorldInverse));
  }
  const center = view.getCenter(new THREE.Vector3());
  const size = view.getSize(new THREE.Vector3());
  const height = Math.max(size.y * (compact ? 1.135 : 1.015), size.x / aspect * (compact ? 1.025 : 1.075)) / (orbit?.zoom ?? 1);
  const width = height * aspect;
  if (compact) center.y -= size.y * .035;
  camera.left = center.x - width / 2;
  camera.right = center.x + width / 2;
  camera.top = center.y + height / 2;
  camera.bottom = center.y - height / 2;
  camera.updateProjectionMatrix();
  return { width, height, view };
}

function snapGridGeometry(tiles, spacing) {
  const positions = [];
  const edges = new Set();
  const quarters = 4;
  const lineSpacing = spacing * quarters;
  const unit = TILE_SIZE / quarters;

  function edge(x1, z1, x2, z2) {
    const key = [x1, z1, x2, z2].join(',');
    if (edges.has(key)) return;
    edges.add(key);
    positions.push(x1 * unit, .047, z1 * unit, x2 * unit, .047, z2 * unit);
  }

  for (const tile of tiles) {
    const x = tile.x * quarters;
    const z = tile.z * quarters;
    for (let offset = 0; offset <= quarters; offset++) {
      if ((x + offset) % lineSpacing === 0) edge(x + offset, z, x + offset, z + quarters);
      if ((z + offset) % lineSpacing === 0) edge(x, z + offset, x + quarters, z + offset);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function buildSnapGrid(tiles, spacing) {
  const grid = new THREE.LineSegments(snapGridGeometry(tiles, spacing), new THREE.LineBasicMaterial({
    color: '#47594f', transparent: true, opacity: spacing < .5 ? .25 : .46,
  }));
  grid.userData.ownedMaterial = true;
  return grid;
}

function makeFootprint() {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-.5, 0, -.5), new THREE.Vector3(.5, 0, -.5),
    new THREE.Vector3(.5, 0, .5), new THREE.Vector3(-.5, 0, .5),
  ]);
  const outline = new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({
    color: '#914727', transparent: true, opacity: .87, depthTest: false,
  }));
  outline.renderOrder = 4;
  outline.visible = false;
  outline.userData.ownedMaterial = true;
  return outline;
}

export function createKitchenViewport(canvas, { onRender, editor = false, capture = false, compact = false, appearance, stableFraming = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: capture,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
  lightKitchen(scene);
  const shadow = shadowTexture();
  let groundShadow;
  let groundTexture = shadow;
  let groundColor = '#584332';
  let groundSoftness = 60;
  const ray = new THREE.Raycaster();
  let kitchen;
  let corners;
  let selection;
  let pixelsPerUnit = 1;
  let grid;
  let footprint;
  let ghost;
  let ghostKey;
  const ghostMaterial = stableFraming
    ? new THREE.MeshBasicMaterial({ color: '#99bfae', transparent: true, opacity: .34, depthWrite: false })
    : null;
  let gridVisible = true;
  let gridSpacing = .5;
  let gridTiles = [];
  let inspection;
  let orbit;
  let guidePoint;
  const guideOffset = new THREE.Vector3();
  const guideDestination = new THREE.Vector3();
  const cameraCenter = new THREE.Vector2();
  let framedWidth = 0;
  let framedHeight = 0;

  function measureGuide() {
    if (!guidePoint) { guideDestination.set(0, 0, 0); return; }
    guideDestination.copy(guidePoint).applyMatrix4(camera.matrixWorldInverse);
    guideDestination.set((guideDestination.x - cameraCenter.x) * .22,
      (guideDestination.y - cameraCenter.y) * .24, .095);
  }

  function render(reposition = true, updateShadows = reposition, snapGuide = false) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!kitchen || !width || !height) return;
    const resized = width !== framedWidth || height !== framedHeight;
    if (stableFraming && framedWidth && resized && !reposition) {
      camera.left = cameraCenter.x - width / (2 * pixelsPerUnit);
      camera.right = cameraCenter.x + width / (2 * pixelsPerUnit);
      camera.top = cameraCenter.y + height / (2 * pixelsPerUnit);
      camera.bottom = cameraCenter.y - height / (2 * pixelsPerUnit);
      camera.updateProjectionMatrix();
    } else if (reposition || resized) {
      const fit = fitCamera(camera, corners, width / height, compact, inspection, orbit);
      cameraCenter.set((camera.left + camera.right) / 2, (camera.top + camera.bottom) / 2);
      if (snapGuide) {
        measureGuide();
        guideOffset.copy(guideDestination);
      }
      let zoom = 1;
      if (guideOffset.lengthSq()) {
        // Keep the whole diorama in frame when the tour pans, even in narrower viewports.
        const { view } = fit;
        const spanX = view.max.x - view.min.x;
        const spanY = view.max.y - view.min.y;
        const padX = Math.min(.015 * spanX, .24 * (fit.width - spanX));
        const padY = Math.min(.025 * spanY, .24 * (fit.height - spanY));
        zoom = Math.min(1 + guideOffset.z, fit.width / (spanX + padX * 2), fit.height / (spanY + padY * 2));
        const halfWidth = fit.width / (2 * zoom);
        const halfHeight = fit.height / (2 * zoom);
        const centerX = THREE.MathUtils.clamp(cameraCenter.x + guideOffset.x, view.max.x - halfWidth + padX, view.min.x + halfWidth - padX);
        const centerY = THREE.MathUtils.clamp(cameraCenter.y + guideOffset.y, view.max.y - halfHeight + padY, view.min.y + halfHeight - padY);
        camera.left = centerX - halfWidth;
        camera.right = centerX + halfWidth;
        camera.top = centerY + halfHeight;
        camera.bottom = centerY - halfHeight;
        camera.updateProjectionMatrix();
      }
      pixelsPerUnit = width * zoom / fit.width;
    }
    if (resized) {
      renderer.setSize(width, height, false);
      framedWidth = width;
      framedHeight = height;
    }
    if (updateShadows || resized) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (reposition || resized || stableFraming) onRender?.();
  }

  function frameKitchen() {
    corners = roomCorners(kitchen.room, compact);
    for (const { door } of kitchen.fridges) {
      const angle = door.rotation.y;
      door.rotation.y = 1.84;
      corners.push(...roomCorners(door));
      door.rotation.y = angle;
    }
    for (const { tray } of kitchen.ranges.values()) {
      if (!tray) continue;
      const angle = tray.door.rotation.x;
      tray.door.rotation.x = 1.49;
      corners.push(...roomCorners(tray.door));
      tray.door.rotation.x = angle;
    }
    if (!corners.length) corners = [new THREE.Vector3(-3, 0, -2), new THREE.Vector3(3, 1, 2)];
  }

  function highlight(id, redraw = true) {
    if (selection) {
      selection.removeFromParent();
      selection.geometry.dispose();
      selection.material.dispose();
      selection = null;
    }
    const entry = kitchen.entries.get(id);
    if (entry) {
      entry.node.updateWorldMatrix(true, true);
      selection = new THREE.BoxHelper(entry.node, '#bc744f');
      selection.material.transparent = true;
      selection.material.opacity = .76;
      scene.add(selection);
    }
    if (redraw) render(!stableFraming);
  }

  function setAppearance(settings, redraw = true) {
    appearance = settings;
    renderer.toneMappingExposure = (settings?.lighting ?? 100) * .0115;
    kitchen?.setClayPalette(settings);
    if (!groundShadow) return;
    const { shadowColor = '#584332', shadowSoftness = 60, shadowOpacity = 35, shadowSpread = 100 } = settings ?? {};
    if (shadowColor !== groundColor || shadowSoftness !== groundSoftness) {
      if (groundTexture !== shadow) groundTexture.dispose();
      groundTexture = shadowColor === '#584332' && shadowSoftness === 60
        ? shadow : shadowTexture(shadowColor, shadowSoftness);
      groundColor = shadowColor;
      groundSoftness = shadowSoftness;
    }
    groundShadow.material.map = groundTexture;
    groundShadow.material.opacity = shadowOpacity / 35;
    groundShadow.scale.setScalar(shadowSpread / 100);
    if (redraw) render(false, false);
  }

  let entranceFrame;
  let entranceRoom;
  let entranceScale;
  let entranceHeading;

  function finishEntrance() {
    if (!entranceRoom) return;
    cancelAnimationFrame(entranceFrame);
    entranceRoom.scale.copy(entranceScale);
    entranceRoom.rotation.y = entranceHeading;
    entranceRoom = undefined;
    render(false, true);
    onRender?.();
  }

  function playEntrance(settings, redraw = true) {
    finishEntrance();
    if (!kitchen || !settings.entranceEnabled) return;
    entranceRoom = kitchen.room;
    entranceScale = entranceRoom.scale.clone();
    entranceHeading = entranceRoom.rotation.y;
    let start;
    function pose(progress) {
      const { scale, rotation } = kitchenEntrancePose(settings, progress);
      entranceRoom.scale.copy(entranceScale).multiplyScalar(scale);
      entranceRoom.rotation.y = entranceHeading + rotation;
    }
    function step(now) {
      start ??= now;
      const progress = Math.max(0, (now - start) / settings.entranceDuration);
      if (progress >= 1) {
        finishEntrance();
        return;
      }
      pose(progress);
      render(false, true);
      onRender?.();
      entranceFrame = requestAnimationFrame(step);
    }
    pose(0);
    if (redraw) {
      render(false, true);
      onRender?.();
    }
    entranceFrame = requestAnimationFrame(step);
  }

  function update(layout, { fit = true, selected = null, entrance } = {}) {
    finishEntrance();
    if (kitchen) {
      clearGhost();
      highlight(null, false);
      kitchen.room.removeFromParent();
      disposeRoom(kitchen.room);
    }
    kitchen = buildKitchen(scene, layout, { editor, onAssetLoad: () => render(false, true) });
    if (fit || !corners) frameKitchen();
    groundShadow = softenContacts(kitchen.room, kitchen.contacts, layout.tiles, shadow, layout.platform);
    setAppearance(appearance, false);
    if (editor) {
      gridTiles = layout.tiles;
      grid = buildSnapGrid(gridTiles, gridSpacing);
      grid.visible = gridVisible;
      footprint = makeFootprint();
      kitchen.room.add(grid, footprint);
    }
    highlight(selected, false);
    if (entrance) playEntrance(entrance, false);
    render(!stableFraming || fit || !framedWidth, true);
    return kitchen;
  }

  function setRay(event) {
    const frame = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(
      (event.clientX - frame.left) / frame.width * 2 - 1,
      1 - (event.clientY - frame.top) / frame.height * 2,
    ), camera);
  }

  function pick(event) {
    setRay(event);
    const results = ray.intersectObject(kitchen.room, true).filter(result => result.object.isMesh);
    for (const result of results) {
      let node = result.object;
      while (node && !node.userData.blockId) node = node.parent;
      if (node?.userData.blockId) return node.userData.blockId;
      // A floor tile can occlude equipment only if it is below the platform.
      if (result.point.y < .04) return null;
    }
    return null;
  }

  function point(event, supportId) {
    const entry = supportId ? kitchen.entries.get(supportId) : null;
    setRay(event);
    const height = entry ? entry.node.getWorldPosition(new THREE.Vector3()).y + entry.surface : .035;
    const hit = ray.ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -height),
      new THREE.Vector3(),
    );
    return hit && (entry?.node ?? kitchen.room).worldToLocal(hit);
  }

  function surfaceGuide(id, point) {
    const entry = kitchen.entries.get(id);
    if (!entry) return null;
    return kitchen.room.worldToLocal(entry.node.localToWorld(new THREE.Vector3(point.x, entry.surface + .011, point.z)));
  }

  function project(node, localPoint) {
    const position = node.localToWorld(localPoint.clone()).project(camera);
    return { x: (position.x + 1) * 50, y: (1 - position.y) * 50, pixelsPerUnit };
  }

  function facing(node) {
    node.updateWorldMatrix(true, false);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(node.matrixWorld);
    return normal.dot(camera.getWorldDirection(new THREE.Vector3())) < -.12;
  }

  function showGrid(visible, spacing = gridSpacing) {
    gridVisible = visible;
    if (grid && spacing !== gridSpacing) {
      grid.geometry.dispose();
      grid.geometry = snapGridGeometry(gridTiles, spacing);
      grid.material.opacity = spacing < .5 ? .25 : .46;
    }
    gridSpacing = spacing;
    if (grid) {
      grid.visible = visible;
      render(!stableFraming);
    }
  }

  function footprintBounds(id) {
    const entry = kitchen?.entries.get(id);
    if (!entry) return null;
    const bounds = new THREE.Box3();
    for (const point of roomCorners(entry.node)) {
      bounds.expandByPoint(kitchen.room.worldToLocal(point));
    }
    return bounds;
  }

  function clearGhost() {
    if (!ghost) return;
    ghost.removeFromParent();
    disposeRoom(ghost);
    ghost = undefined;
    ghostKey = undefined;
  }

  function previewFootprint(position, width, depth, valid = true, block, angle = 0) {
    if (!footprint) return;
    if (position) {
      footprint.material.color.set(valid ? '#548b75' : '#be664a');
      footprint.position.set(position.x, position.y ?? .049, position.z);
      footprint.scale.set(width, 1, depth);
      footprint.visible = true;
    } else {
      if (!footprint.visible && !ghost) return;
      footprint.visible = false;
    }
    if (position && block && valid && ghostMaterial) {
      const key = JSON.stringify(block);
      if (key !== ghostKey) {
        clearGhost();
        const item = { ...block, id: 'placement-ghost', x: 0, z: 0, turn: 0, angle: 0,
          decorations: [], ticketRail: false };
        const base = { id: 'ghost-support', type: 'table', x: 0, z: 0, turn: 0 };
        if (BLOCKS[item.type].prop) item.parent = base.id;
        const temporary = buildKitchen(scene, { tiles: [], blocks: [base, item] }, { editor: true });
        const model = temporary.entries.get(item.id).node;
        model.removeFromParent();
        temporary.room.removeFromParent();
        disposeRoom(temporary.room);
        model.traverse(mesh => {
          if (!mesh.isMesh) return;
          if (mesh.userData.ownedMaterial) mesh.material.dispose();
          mesh.userData.ownedTexture?.dispose();
          delete mesh.userData.ownedMaterial;
          delete mesh.userData.ownedTexture;
          mesh.material = ghostMaterial;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
        });
        ghost = new THREE.Group();
        ghost.rotation.copy(kitchen.room.rotation);
        ghost.add(model);
        scene.add(ghost);
        ghostKey = key;
      }
      ghost.children[0].position.set(position.x, position.y ?? 0, position.z);
      ghost.children[0].rotation.y = angle;
    } else clearGhost();
    render(!stableFraming, false);
  }

  new ResizeObserver(() => render(!stableFraming)).observe(canvas);
  return {
    update, pick, point, highlight, project, facing, render, showGrid, previewFootprint, footprintBounds, setAppearance, surfaceGuide, playEntrance, finishEntrance,
    selectionAnchor(id) {
      const entry = kitchen?.entries.get(id);
      if (!entry) return null;
      const y = entry.surface ?? (entry.height || (entry.node.getObjectByName('Fridge door') ? 2.3 : .35));
      return project(entry.node, new THREE.Vector3(0, y + .16, 0));
    },
    fit() { orbit = undefined; frameKitchen(); render(); },
    orbit(yaw, pitch, zoom = 1) {
      if (stableFraming && framedWidth) {
        const distance = camera.position.distanceTo(new THREE.Vector3(0, 1.4, 0));
        const target = camera.localToWorld(new THREE.Vector3(cameraCenter.x, cameraCenter.y, -distance));
        orbit ??= { yaw: 0, pitch: 0, zoom: 1 };
        orbit.yaw += yaw;
        orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + pitch, -.84, .43);
        const nextZoom = THREE.MathUtils.clamp(orbit.zoom * zoom, .55, 3);
        pixelsPerUnit *= nextZoom / orbit.zoom;
        orbit.zoom = nextZoom;
        fitCamera(camera, corners, framedWidth / framedHeight, compact, inspection, orbit);
        camera.worldToLocal(target);
        cameraCenter.set(target.x, target.y);
        camera.left = target.x - framedWidth / (2 * pixelsPerUnit);
        camera.right = target.x + framedWidth / (2 * pixelsPerUnit);
        camera.bottom = target.y - framedHeight / (2 * pixelsPerUnit);
        camera.top = target.y + framedHeight / (2 * pixelsPerUnit);
        camera.updateProjectionMatrix();
        render(false, false);
        return;
      }
      orbit ??= { yaw: 0, pitch: 0, zoom: 1 };
      orbit.yaw += yaw;
      orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + pitch, -.84, .43);
      orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * zoom, .55, 3);
      render(true, false);
    },
    pan(x, y) {
      const dx = -x / pixelsPerUnit;
      const dy = y / pixelsPerUnit;
      camera.left += dx;
      camera.right += dx;
      camera.top += dy;
      camera.bottom += dy;
      cameraCenter.x += dx;
      cameraCenter.y += dy;
      camera.updateProjectionMatrix();
      render(false, false);
    },
    guide(point, immediate = false) {
      guidePoint = point;
      if (immediate) render(true, false, true);
    },
    stepGuide(dt) {
      measureGuide();
      if (guideOffset.equals(guideDestination)) return false;
      guideOffset.lerp(guideDestination, 1 - Math.exp(-dt * 9));
      if (guideOffset.distanceToSquared(guideDestination) < .000001) guideOffset.copy(guideDestination);
      return true;
    },
    inspect(node, direction, padding = .25) {
      inspection = undefined;
      if (node) {
        const subjects = Array.isArray(node) ? node : [node];
        const bounds = new THREE.Box3().setFromPoints(subjects.flatMap(subject => roomCorners(subject)))
          .expandByScalar(padding);
        const { min, max } = bounds;
        const framing = [];
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
          framing.push(new THREE.Vector3(x, y, z));
        }
        inspection = { center: bounds.getCenter(new THREE.Vector3()), direction, corners: framing };
      }
      render();
    },
  };
}

function outlineMaterial(dial = false) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      width: { value: dial ? .014 : .015 },
      tint: { value: new THREE.Color('#b95c32') },
      opacity: { value: .94 },
    },
    vertexShader: `
      uniform float width;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.0);
        point.xyz += normalize(normalMatrix * normal) * width;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float opacity;
      void main() {
        gl_FragColor = vec4(tint, opacity);
        #include <colorspace_fragment>
      }
    `,
  });
}

function interactionOutlines(node, material, exclude) {
  const meshes = [];
  function collect(object) {
    if (exclude?.has(object)) return;
    if (object.isMesh && object.userData.outline) meshes.push(object);
    object.children.forEach(collect);
  }
  for (const root of Array.isArray(node) ? node : [node]) collect(root);
  return meshes.map(mesh => {
    const outline = new THREE.Mesh(mesh.geometry, material);
    mesh.add(outline);
    return outline;
  });
}

function clipTarget(points, otherX, otherY) {
  // Split overlapping targets halfway between their projected object centers.
  const half = (otherX * otherX + otherY * otherY) / 2;
  const distance = ([x, y]) => x * otherX + y * otherY - half;
  const clipped = [];
  for (const [index, point] of points.entries()) {
    const next = points[(index + 1) % points.length];
    const start = distance(point);
    const end = distance(next);
    if (start <= 0) clipped.push(point);
    if ((start <= 0) !== (end <= 0)) {
      const t = start / (start - end);
      clipped.push([THREE.MathUtils.lerp(point[0], next[0], t), THREE.MathUtils.lerp(point[1], next[1], t)]);
    }
  }
  return clipped;
}

function positionControls(viewport, stage, controls) {
  const stageWidth = stage.clientWidth;
  const stageHeight = stage.clientHeight;
  const boxes = controls.flatMap(({ button, node, anchor, size, followsDoor, frontOnly, enabled }) => {
    button.hidden = !enabled() || (frontOnly && !viewport.facing(node));
    if (button.hidden) return [];
    const { x, y, pixelsPerUnit } = viewport.project(node, anchor);
    const extra = button.classList.contains('scene-portfolio') ? 5 : 0;
    const width = Math.max(44, size[0] * pixelsPerUnit + 12 + extra);
    const height = Math.max(44, size[1] * pixelsPerUnit + 10 + extra);
    const left = x * stageWidth / 100;
    const top = y * stageHeight / 100;
    button.style.left = left + 'px';
    button.style.top = top + 'px';
    button.style.width = width + 'px';
    button.style.height = height + 'px';
    return [{ button, left, top, width, height, followsDoor }];
  });
  for (const box of boxes) {
    const w = box.width / 2;
    const h = box.height / 2;
    let polygon = [[-w, -h], [w, -h], [w, h], [-w, h]];
    for (const other of boxes) {
      if (other === box || other.followsDoor !== box.followsDoor) continue;
      const dx = other.left - box.left;
      const dy = other.top - box.top;
      if (Math.abs(dx) >= w + other.width / 2 || Math.abs(dy) >= h + other.height / 2) continue;
      polygon = clipTarget(polygon, dx, dy);
    }
    const clip = polygon.map(([x, y]) => (x + w) + 'px ' + (y + h) + 'px').join(', ');
    box.button.style.setProperty('--object-target', 'polygon(' + clip + ')');
  }
}

export function mountKitchen(stage, motionControl, { layout, content, resume, appearance, sandbox = false, entrance = false }) {
  const canvas = stage.querySelector('canvas');
  const controls = [];
  const presentations = [];
  const bookControls = new Map();
  let openBook;
  const tourTargets = new Map();
  let guided;
  const active = outlineMaterial();
  const dialActive = outlineMaterial(true);
  const viewport = createKitchenViewport(canvas, {
    compact: true, appearance,
    onRender() { positionControls(viewport, stage, controls); },
  });
  const preference = motionPreference(motionControl);
  const kitchen = viewport.update(layout, {
    entrance: entrance && !preference.reduced ? kitchenAppearance(appearance) : undefined,
  });
  const motion = makeKitchenMotion(kitchen, layout);
  const doorAngles = motion.fridges.map(({ door }) => door.rotation.y);
  function positionMovingControls() {
    if (!motion.fridges.some(({ door }, i) => doorAngles[i] !== door.rotation.y)) return;
    motion.fridges.forEach(({ door }, i) => { doorAngles[i] = door.rotation.y; });
    positionControls(viewport, stage, controls);
  }
  let clock = 0;
  const loop = runVisibleAnimation(canvas, (time, dt) => {
    clock = time;
    viewport.render(viewport.stepGuide(dt), motion.step(time, dt, false));
    positionMovingControls();
  });
  function updateMotion() {
    loop.setEnabled(!preference.reduced);
    if (preference.reduced) {
      viewport.finishEntrance();
      viewport.guide(undefined, true);
      motion.reset();
      for (const presentation of presentations) presentation.setStaticPose();
    }
    motion.step(clock, 0, preference.reduced);
    viewport.render(false, true);
    positionMovingControls();
  }
  preference.listen(updateMotion);
  const pizzaOvens = new Set(layout.blocks.filter(block => block.type === 'pizza').map(block => block.id));

  function addControl(node, anchor, size, label, onClick, {
    href, playback, move, outline = node, tooltip = true, hover = true, dial = false,
    followsDoor = false, frontOnly = followsDoor, enabled = () => true, lift, decoration, excludeOutline, presentationProjects,
  } = {}) {
    const button = document.createElement(href ? 'a' : onClick ? 'button' : 'span');
    if (href) button.href = href;
    else if (onClick) button.type = 'button';
    else button.setAttribute('aria-hidden', 'true');
    button.className = 'scene-object';
    if (href) button.classList.add('scene-portfolio');
    if (followsDoor) button.classList.add('scene-door-control');
    if (decoration) button.classList.add('scene-magnet');
    if (lift) {
      button.dataset.lift = '';
      button.kitchenDecoration = decoration;
      button.addEventListener('kitchen-lift', event => {
        lift.visible = !event.detail;
        viewport.render(false, true);
      });
    }
    const caption = tooltip ? document.createElement('span') : null;
    if (caption) {
      caption.className = 'object-tooltip';
      caption.setAttribute('aria-hidden', 'true');
      button.append(caption);
    }
    const setLabel = text => {
      if (caption) caption.textContent = text;
      button.setAttribute('aria-label', text);
    };
    if (label) setLabel(label);
    if (onClick) button.addEventListener('click', onClick);
    const outlines = outline ? interactionOutlines(outline, dial ? dialActive : active, excludeOutline) : [];
    for (const edge of outlines) edge.visible = false;
    let hovering = false;
    let demonstrating = false;
    let playing = false;
    let heldOpen = false;
    let waitForInput = false;
    function highlight() {
      const focused = button.matches(':focus-visible');
      const engaged = enabled() && (hovering || focused || demonstrating);
      const animate = heldOpen || (engaged && !waitForInput);
      if (animate !== playing) {
        playing = animate;
        if (animate) playback?.enter(preference.reduced);
        else playback?.leave();
      }
      for (const edge of outlines) edge.visible = engaged;
      if (caption && engaged) {
        const stageBounds = stage.getBoundingClientRect();
        const bounds = button.getBoundingClientRect();
        const center = bounds.left + bounds.width / 2;
        // Keep the caption over its object while allowing room near either screen edge.
        const half = caption.offsetWidth / 2 + 4;
        const x = Math.max(stageBounds.left + half, Math.min(center, stageBounds.right - half));
        caption.style.setProperty('--tooltip-shift', x - center + 'px');
      }
      viewport.render(false);
    }
    if (hover) {
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        hovering = true;
        highlight();
      });
      button.addEventListener('pointerleave', () => {
        if (!hovering) return;
        hovering = false;
        highlight();
      });
    }
    button.addEventListener('focus', highlight);
    button.addEventListener('blur', () => {
      if (!hovering) waitForInput = false;
      highlight();
    });
    if (move || presentationProjects || playback?.setOpen) button.addEventListener('pointermove', event => {
      if (preference.reduced || event.pointerType === 'touch') return;
      if (waitForInput && (event.movementX || event.movementY)) {
        waitForInput = false;
        highlight();
      }
      move?.(event);
    });

    stage.append(button);
    const fixed = followsDoor ? node : node.parent;
    const point = fixed.worldToLocal(node.localToWorld(anchor.clone()));
    controls.push({ button, node: fixed, anchor: point, size, followsDoor, frontOnly, enabled });
    function setHeldOpen(hold) {
      if (hold === heldOpen) return;
      heldOpen = hold;
      waitForInput = !hold;
      highlight();
    }

    if (presentationProjects) presentations.push({
      update(projectId) {
        setHeldOpen(Boolean(projectId) && (heldOpen || presentationProjects.includes(projectId)
          || (!preference.reduced && playback.entered)));
      },
      setStaticPose() { playback.seek(heldOpen ? 1 : 0); },
    });
    return { button, setLabel, setHeldOpen, point: () => fixed.localToWorld(point.clone()),
      cue(enabled, tooltip = false) {
        demonstrating = enabled;
        button.classList.toggle('is-demonstrated', enabled && tooltip);
        highlight();
      },
    };
  }

  for (const fridge of motion.fridges) {
    function reflect() {
      control.setLabel(fridge.expanded ? 'Close fridge' : 'Open fridge');
      control.button.setAttribute('aria-expanded', String(fridge.expanded));
    }
    const control = addControl(fridge.handle, new THREE.Vector3(), [.34, .78], 'Open fridge', () => {
      fridge.toggle();
      reflect();
      if (preference.reduced) updateMotion();
      positionControls(viewport, stage, controls);
    }, { outline: fridge.door, tooltip: false, followsDoor: true, frontOnly: false,
      excludeOutline: new Set(fridge.decorations.map(({ node }) => node)) });
    reflect();
    for (const { item, node, width, height } of fridge.decorations) {
      const isResume = item.action === 'resume';
      const profile = !isResume && Object.hasOwn(content.profiles, item.action) && content.profiles[item.action];
      const href = isResume ? (resume ? resumeURL : '') : profile ? magnetURL(item.action) : '';
      if (!href) continue;
      const magnet = addControl(node, new THREE.Vector3(), [width, height], isResume ? 'Open résumé PDF' : profile.title, null, {
        href, followsDoor: true, lift: node,
        enabled: () => !fridge.expanded && fridge.door.rotation.y === 0,
        decoration: item,
      });
      if (!isResume && !tourTargets.has('fridge')) tourTargets.set('fridge', magnet);
    }
  }

  for (const block of layout.blocks) {
    const entry = kitchen.entries.get(block.id);
    if (!entry) continue;
    const { node } = entry;
    if (block.type === 'book') {
      const label = content.cookbook.title === 'Cookbook' ? 'Project Cookbook' : content.cookbook.title;
      const playback = motion.books.get(block.id);
      const book = addControl(node, new THREE.Vector3(0, .097, 0), [.49, .36], label, null,
        { href: sandbox ? undefined : '/projects/', playback });
      bookControls.set(book.button, { book, playback });
      if (!tourTargets.has('book')) tourTargets.set('book', book);
      continue;
    }
    const recipe = FOOD_MODELS[block.type];
    if (!recipe) continue;
    const scale = (block.diameter ?? recipe.diameter) / recipe.diameter;
    const diameter = block.diameter ?? recipe.diameter;
    const projectIds = sandbox ? [] : dishProjectIds(block, content.projects);
    const [projectId] = projectIds;
    const playback = motion.dishes.get(block.id)?.playback;
    const presentationProjects = playback && ['pizza', 'oven'].includes(recipe.station) ? projectIds : undefined;
    let target = node;
    let outline = node;
    let excludeOutline;
    let anchor = new THREE.Vector3(0, entry.height * .67, 0);
    // Discs use their full width, while tall cookware extends upward into the target.
    let size = recipe.cookware
      ? [diameter * 1.04, diameter * .55 + entry.height * .54]
      : [recipe.width * scale, recipe.depth * scale * .59];
    if (recipe.station === 'pizza' && pizzaOvens.has(block.parent)) {
      target = node.parent;
      outline = target;
      excludeOutline = new Set([node]);
      anchor = new THREE.Vector3(0, .41, .06);
      size = [1.15, .88];
    }
    const tray = kitchen.ranges.get(block.parent)?.tray;
    if (tray && recipe.station === 'oven') {
      target = node.parent;
      outline = [tray.frame, tray.door];
      anchor = new THREE.Vector3(block.x, .58, .80);
      size = [1.23, .65];
    }
    if (projectId || playback) {
      const control = addControl(target, anchor, size, projectId ? content.projects[projectId].title : null, null, {
        href: projectId ? projectURL(projectId) : undefined, playback, presentationProjects,
        outline: projectId ? outline : null, excludeOutline, tooltip: Boolean(projectId),
      });
      control.button.dataset.dish = block.id;
      if (projectId && recipe.station === 'burner' && (block.type === 'steak-skillet' || !tourTargets.has('stove'))) {
        tourTargets.set('stove', control);
      }
    }
  }

  for (const { node, water } of motion.faucets) {
    const control = addControl(node, new THREE.Vector3(.065, 1.49, .13), [.45, .53], 'Run faucet', () => {
      const on = water.toggle();
      control.button.setAttribute('aria-pressed', String(on));
      updateMotion();
    }, { tooltip: false });
    control.button.setAttribute('aria-pressed', 'false');
  }
  for (const burners of motion.ranges.values()) for (const burner of burners) {
    const control = addControl(burner.dial, new THREE.Vector3(), [.18, .15], burner.label + ' burner', () => {
      burner.on = !burner.on;
      control.button.setAttribute('aria-pressed', String(burner.on));
      if (preference.reduced) updateMotion();
    }, { dial: true, tooltip: false });
    control.button.setAttribute('aria-pressed', String(burner.on));
  }
  for (const { node, swing } of motion.pans) {
    addControl(node, new THREE.Vector3(0, -.32, -.055), [.29, .38], null, null, {
      outline: null, tooltip: false, hover: false,
      move(event) {
        const movement = event.movementX + event.movementY * .5;
        if (movement) swing.push(.5, Math.sign(movement), Math.min(.85, Math.abs(movement) * .085));
      },
    });
  }
  for (const { tickets, swing } of motion.rails) {
    tickets.forEach((ticket, index) => {
      const { category: id, ticketSize, paper } = ticket.userData;
      const at = (index + .5) / tickets.length;
      const control = addControl(ticket, new THREE.Vector3(0, -.035 - ticketSize[1] / 2, .02), ticketSize, content.categories[id].title, null, {
        href: experienceURL(id), outline: paper, lift: paper,
        playback: { enter(reduced) { if (!reduced) swing.push(at, -1, 1.25); }, leave() {} },
        move(event) {
          const movement = event.movementX + event.movementY * .5;
          if (movement) swing.push(at, Math.sign(movement), Math.min(.60, Math.abs(movement) * .048));
        },
      });
      if (!tourTargets.has('tickets')) tourTargets.set('tickets', control);
    });
  }
  updateMotion();
  viewport.render();
  return {
    setAppearance: viewport.setAppearance,
    replayEntrance(settings) {
      if (!preference.reduced) viewport.playEntrance(kitchenAppearance(settings));
    },
    highlightBlock: viewport.highlight,
    editorHit(event) {
      const id = viewport.pick(event);
      const block = layout.blocks.find(block => block.id === id);
      const floor = viewport.point(event);
      const surfaces = Object.fromEntries([id, block?.parent].filter(Boolean)
        .map(supportId => [supportId, viewport.point(event, supportId)]));
      return { id, floor, surfaces };
    },
    target(name) { return tourTargets.get(name)?.button; },
    focusTourStop(name) {
      viewport.guide(preference.reduced ? undefined : tourTargets.get(name)?.point(), true);
    },
    framing(refresh = false) {
      if (refresh) viewport.render(true, false);
      const { x, y, pixelsPerUnit } = viewport.project(kitchen.room, new THREE.Vector3());
      return { x: x * stage.clientWidth / 100, y: y * stage.clientHeight / 100, pixelsPerUnit };
    },
    cue(name, { tooltip = false, focus = false, immediate = false } = {}) {
      guided?.cue(false);
      guided = tourTargets.get(name);
      guided?.cue(true, tooltip);
      viewport.guide(focus && !preference.reduced ? guided?.point() : undefined, immediate || preference.reduced);
    },
    presentCookbook(visible, source) {
      const next = visible ? bookControls.get(source) ?? openBook ?? bookControls.values().next().value : undefined;
      if (next === openBook) return;
      if (openBook) {
        openBook.playback.setOpen(false, preference.reduced);
        openBook.book.setHeldOpen(false);
      }
      openBook = next;
      if (openBook) {
        openBook.playback.setOpen(true, preference.reduced);
        openBook.book.setHeldOpen(true);
      }
      if (preference.reduced) viewport.render(false, true);
    },
    presentProject(projectId) {
      for (const presentation of presentations) presentation.update(projectId);
      if (preference.reduced) updateMotion();
    },
  };
}
