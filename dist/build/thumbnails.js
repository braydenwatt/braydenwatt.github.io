import * as THREE from '../vendor/three/three.module.min.js';
import { lightKitchen } from '../diorama.js?v=kitchen-studio';
import { buildKitchen } from '../kitchen-room.js?v=kitchen-studio';
import { disposeRoom } from '../furniture.js?v=food-polish';
import { BLOCKS } from '../kitchen-layout.js?v=food-polish';

export async function paintThumbnails(items) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(176, 120);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  lightKitchen(scene);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
  try {
    for (const { block, canvas } of items) {
      const asset = { ...block, id: 'asset', decorations: [], ticketRail: false };
      const support = { id: 'support', type: 'table', x: 0, z: 0, turn: 0 };
      if (BLOCKS[asset.type].prop) asset.parent = support.id;
      const { room, entries } = buildKitchen(scene, { tiles: [], blocks: [support, asset] }, { editor: true });
      const model = entries.get('asset').node;
      model.removeFromParent();
      model.position.set(0, 0, 0);
      room.removeFromParent();
      disposeRoom(room);
      scene.add(model);
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const radius = bounds.getSize(new THREE.Vector3()).length() * .455;
      camera.position.copy(center).add(new THREE.Vector3(3.4, 2.8, 4.6));
      camera.lookAt(center);
      camera.top = radius;
      camera.bottom = -radius;
      camera.left = -radius * 176 / 120;
      camera.right = -camera.left;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
      model.removeFromParent();
      disposeRoom(model);
      await new Promise(requestAnimationFrame);
    }
  } finally {
    scene.environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
