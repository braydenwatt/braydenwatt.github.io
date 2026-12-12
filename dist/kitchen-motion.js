import * as THREE from './vendor/three/three.module.min.js';
import { group, oval, torus } from './furniture.js?v=food-polish';
import { RANGE_BURNERS } from './kitchen-layout.js?v=food-polish';
import { FOOD_MODELS } from './food-specs.js?v=food-polish';
import { cookingAction, ease } from './cooking-actions.js';

const { clamp, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;
const motionKey = 'kitchen-reduce-motion';
const vaporGeometry = new THREE.SphereGeometry(1, 9, 6);
const flameGeometry = new THREE.ConeGeometry(1, 1, 6);
const vaporMaterial = new THREE.MeshBasicMaterial({ color: '#f7f1e4', transparent: true, opacity: .23, depthWrite: false });
const bubbleMaterial = new THREE.MeshPhysicalMaterial({
  color: '#ffe5ba', roughness: .22, transparent: true, opacity: .42, depthWrite: false,
});
const flameMaterial = new THREE.MeshBasicMaterial({ color: '#63a9fe', transparent: true, opacity: .78, depthWrite: false });

export function motionPreference(control) {
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  let stored;
  try { stored = localStorage.getItem(motionKey); } catch { /* The system setting is available without storage. */ }
  let explicit = stored === 'on' || stored === 'off';
  const changes = new Set();
  control.checked = explicit ? stored === 'on' : system.matches;
  document.documentElement.dataset.reduceMotion = String(control.checked);
  function notify() {
    document.documentElement.dataset.reduceMotion = String(control.checked);
    for (const change of changes) change(control.checked);
  }
  control.addEventListener('change', () => {
    explicit = true;
    try { localStorage.setItem(motionKey, control.checked ? 'on' : 'off'); } catch { /* Keep the preference for this page. */ }
    notify();
  });
  system.addEventListener('change', event => {
    if (explicit) return;
    control.checked = event.matches;
    notify();
  });
  return { get reduced() { return control.checked; }, listen(fn) { changes.add(fn); } };
}

function track(action, repeatTurns = false) {
  let progress = 0;
  let turns = 0;
  let velocity = 0;
  let playing = false;
  let entered = false;
  action.sample(0);
  return {
    get progress() { return progress; },
    get entered() { return entered; },
    get duration() { return action.duration; },
    enter(reduced = false) {
      entered = true;
      if (!reduced && !action.hold && !playing) playing = true;
    },
    leave() { entered = false; },
    seek(t) {
      progress = t;
      turns = 0;
      velocity = 0;
      playing = false;
      action.sample(t);
    },
    reset() { this.seek(0); },
    step(dt) {
      if (action.hold) {
        const destination = action.destination ? action.destination(entered) : Number(entered);
        if (progress === destination) return;
        const direction = Math.sign(destination - progress);
        velocity = lerp(velocity, direction / action.duration, 1 - Math.exp(-dt * 18));
        const next = progress + velocity * dt;
        progress = (next - destination) * direction >= 0 ? destination : clamp(next, 0, 1);
        if (progress === destination) velocity = 0;
      } else {
        if (!playing) return;
        progress = Math.min(1, progress + dt / action.duration);
      }
      action.sample(progress, turns);
      if (!action.hold && progress === 1) {
        if (repeatTurns) turns++;
        progress = 0;
        playing = false;
      }
      return true;
    },
  };
}

function batch(parent, geometry, material, count) {
  const instances = new THREE.InstancedMesh(geometry, material, count);
  instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instances.frustumCulled = false;
  instances.visible = false;
  instances.userData.skipFraming = true;
  parent.add(instances);
  return instances;
}

const transform = new THREE.Object3D();
function put(instances, index, x, y, z, sx, sy, sz) {
  transform.position.set(x, y, z);
  transform.scale.set(sx, sy, sz);
  transform.updateMatrix();
  instances.setMatrixAt(index, transform.matrix);
}

function cookingEffects(parent, surface, radius, bubbles, seed) {
  const vapor = batch(parent, vaporGeometry, vaporMaterial, 3);
  const simmer = bubbles ? batch(parent, vaporGeometry, bubbleMaterial, 5) : null;
  let engagement = 0;
  return (time, active, hover, burst = 0) => {
    vapor.visible = active;
    if (simmer) simmer.visible = active;
    if (!active) return;
    engagement = lerp(engagement, Number(Boolean(hover)), .15);
    for (let i = 0; i < vapor.count; i++) {
      const p = (time / 4.1 + i * .37 + seed) % 1;
      const fade = p < .58 ? Math.sin(Math.PI * p / .58) : 0;
      const strength = fade * lerp(.016, .039, engagement) + burst * .022 * (i + 1) / 3;
      put(vapor, i, (i - 1) * radius * .48 + p * .09, surface + .024 + p * .40,
        Math.sin(seed * 5 + i * 3 + p * 5) * radius * .47, strength, strength * 1.83, strength * .72);
    }
    vapor.instanceMatrix.needsUpdate = true;
    if (!simmer) return;
    for (let i = 0; i < simmer.count; i++) {
      const p = (time * 1.03 + i * .31 + seed) % 1;
      const a = i * 2.4 + Math.floor(time / 3.1) * .61;
      const r = radius * (.56 + i * .072);
      const size = p < .20 ? Math.sin(p * Math.PI / .20) * lerp(.009, .017, engagement) : 0;
      put(simmer, i, Math.cos(a) * r, surface + size * .32, Math.sin(a) * r, size, size * .63, size);
    }
    simmer.instanceMatrix.needsUpdate = true;
  };
}

function burnerEffect(burner) {
  const flames = batch(burner, flameGeometry, flameMaterial, 12);
  return (time, on, animate) => {
    flames.visible = on;
    if (!on) return;
    for (let i = 0; i < flames.count; i++) {
      const a = i / flames.count * TAU;
      const flicker = animate ? Math.sin(time * 20 + i * 2.31) * .012 : 0;
      const height = .049 + flicker;
      put(flames, i, Math.cos(a) * .170, 1.31 + height * .48, Math.sin(a) * .170,
        .017, height, .017);
    }
    flames.instanceMatrix.needsUpdate = true;
  };
}

function faucetEffect(faucet) {
  const stream = batch(faucet, vaporGeometry, new THREE.MeshBasicMaterial({
    color: '#bcd9d7', transparent: true, opacity: .60, depthWrite: false,
  }), 7);
  const splash = batch(faucet, vaporGeometry, stream.material, 7);
  const ripple = torus(faucet, 0, 1.014, .312, .047, .0025, '#c7dbd5');
  ripple.rotation.x = -Math.PI / 2;
  ripple.castShadow = false;
  let on = false;
  return {
    toggle() { on = !on; return on; },
    step(time, reduced) {
      stream.visible = on;
      splash.visible = on && !reduced;
      ripple.visible = on;
      if (!on) return;
      for (let i = 0; i < stream.count; i++) {
        const p = i / stream.count;
        const wave = reduced ? 0 : Math.sin(time * 23 - p * 12);
        put(stream, i, wave * .003, 1.514 - p * .517, .312 + wave * .003,
          .014 - p * .006, .057, .012 - p * .005);
        const fly = (time * 1.8 + i / stream.count) % 1;
        const a = i * 2.399;
        const r = .023 + fly * .098;
        const size = .008 * (1 - fly);
        put(splash, i, Math.cos(a) * r, 1.012 + .063 * 4 * fly * (1 - fly), .312 + Math.sin(a) * r,
          size, size * 1.4, size);
      }
      ripple.scale.setScalar(reduced ? 1 : .78 + .32 * Math.sin(time * 11));
      stream.instanceMatrix.needsUpdate = splash.instanceMatrix.needsUpdate = true;
    },
  };
}

function swinging(nodes) {
  const angles = nodes.map(() => ({ angle: 0, speed: 0 }));
  return {
    push(at = .5, direction = -1, strength = 1) {
      angles.forEach((state, i) => {
        const point = (i + .5) / angles.length;
        const falloff = Math.exp(-((at - point) ** 2) * 21);
        state.speed = clamp(state.speed + direction * strength * (falloff + .13), -3.7, 3.7);
      });
    },
    step(dt, reduced) {
      const slices = Math.max(1, Math.ceil(dt / .014));
      let moved = false;
      for (const [i, state] of angles.entries()) {
        const previous = state.angle;
        if (reduced || (Math.abs(state.angle) < .00015 && Math.abs(state.speed) < .0008)) {
          state.angle = state.speed = 0;
        }
        for (let j = 0; j < slices; j++) {
          const step = dt / slices;
          state.speed += (-42 * state.angle - 5.6 * state.speed) * step;
          state.angle = clamp(state.angle + state.speed * step, -.46, .46);
        }
        nodes[i].rotation.x = state.angle;
        moved ||= previous !== state.angle;
      }
      return moved;
    },
  };
}

function fridgePresentation(fridge) {
  const { door, light, interiorLight } = fridge;
  const dim = new THREE.Color('#92958a');
  const warm = new THREE.Color('#fff0cf');
  let expanded = false;
  const playback = track({
    duration: .8,
    hold: true,
    sample(time) {
      door.rotation.y = 1.84 * ease(time, 0, 1);
      const glow = ease(time, .04, .38);
      light.intensity = 2.65 * glow;
      interiorLight.material.color.copy(dim).lerp(warm, glow);
    },
  });
  return {
    ...fridge,
    get expanded() { return expanded; },
    toggle() {
      expanded = !expanded;
      if (expanded) playback.enter();
      else playback.leave();
    },
    step(dt, reduced) {
      if (!reduced) return playback.step(dt);
      const target = expanded ? 1 : 0;
      if (playback.progress === target) return false;
      playback.seek(target);
      return true;
    },
  };
}

export function makeKitchenMotion(kitchen, layout) {
  const dishes = new Map();
  const books = new Map();
  const ranges = new Map();
  const faucets = [];
  const pans = [];
  const rails = [];
  const fridges = kitchen.fridges.map(fridgePresentation);
  const spoons = new Set();
  const defined = new Map(layout.blocks.map(block => [block.id, block]));
  for (const [id, range] of kitchen.ranges) {
    const used = new Set(layout.blocks.filter(block => block.parent === id).map(block => block.burner));
    const order = [0, 3, 1, 4, 2, 5];
    const burners = range.burners.map((node, index) => ({
      on: used.has(index), label: RANGE_BURNERS[index].label, update: burnerEffect(node),
      dial: range.dials[order.indexOf(index)], angle: 0,
    }));
    ranges.set(id, burners);
    if (range.rail) {
      const tickets = range.rail.children.filter(node => node.userData.category);
      rails.push({ tickets, swing: swinging(tickets) });
    }
  }
  kitchen.room.traverse(node => {
    if (node.name === 'Faucet') faucets.push({ node, water: faucetEffect(node) });
    if (node.name === 'Hanging pan hinge') pans.push({ node, swing: swinging([node]) });
    if (node.name === 'Wooden stirring spoon') spoons.add(node);
  });

  for (const [id, entry] of kitchen.entries) {
    const block = defined.get(id);
    const parent = defined.get(block.parent);
    const { node } = entry;
    if (block.type === 'book') {
      const cover = node.getObjectByName('Recipe book cover');
      const pages = node.getObjectByName('Recipe book page block');
      const spine = node.getObjectByName('Recipe book spine');
      let open = false;
      const clip = track({
        duration: .63,
        hold: true,
        destination: entered => open ? 1 : entered ? .265 : 0,
        sample(t) {
          const spread = ease(t, .35, 1);
          cover.rotation.z = Math.PI * ease(t, 0, 1);
          cover.position.y = lerp(.084, .014, spread);
          pages.position.y = -.020 * spread;
          spine.position.y = lerp(.048, .027, spread);
          spine.scale.y = lerp(1, .55, spread);
        },
      });
      books.set(id, Object.assign(clip, {
        setOpen(value, reduced) {
          open = value;
          if (reduced) clip.seek(Number(open));
        },
        reset() { clip.seek(Number(open)); },
      }));
    }
    if (block.type === 'pizza') {
      const glow = new THREE.PointLight('#ff8943', .57, .81, 1.85);
      glow.position.set(.05, .28, -.27);
      node.add(glow);
    }
    const recipe = FOOD_MODELS[block.type];
    if (!recipe) continue;
    const oven = kitchen.ranges.get(block.parent)?.tray;
    let spoon;
    if (block.type === 'spaghetti' && spoons.size) {
      const point = node.getWorldPosition(new THREE.Vector3());
      const sample = new THREE.Vector3();
      let nearest = Infinity;
      for (const utensil of spoons) {
        const distance = utensil.getWorldPosition(sample).distanceToSquared(point);
        if (distance < nearest) {
          nearest = distance;
          spoon = utensil;
        }
      }
      spoons.delete(spoon);
    }
    const clip = cookingAction(block.type, node, { oven, pizza: parent?.type === 'pizza', spoon });
    const playback = clip && track(clip, block.type === 'pancakes');
    const burner = ranges.get(block.parent)?.[block.burner];
    const ingredients = node.getObjectByName(recipe.name + ' ingredients');
    const foodSurface = {
      'beef-stew': .003, spaghetti: .064, 'steak-skillet': .035, 'stir-fry': .065, shakshuka: .033,
    };
    const surface = ingredients ? ingredients.position.y + ingredients.scale.y * foodSurface[block.type] : .014;
    const liquid = ['beef-stew', 'steak-skillet', 'shakshuka', 'spaghetti'].includes(block.type);
    const hot = recipe.station !== 'oven' && recipe.station !== 'pizza';
    const effect = hot ? cookingEffects(node, surface, (block.diameter ?? recipe.diameter) * .35,
      liquid || recipe.station === 'griddle', (dishes.size + 1) * .153) : null;
    dishes.set(id, { playback, effect, burner, block, entry, spoon });
  }

  function step(time, dt, reduced, { manual = false } = {}) {
    let moved = false;
    for (const burners of ranges.values()) {
      for (const burner of burners) {
        const angle = burner.on ? -.69 : 0;
        const previous = burner.angle;
        burner.angle = reduced || manual || Math.abs(previous - angle) < .001
          ? angle : lerp(previous, angle, 1 - Math.exp(-dt * 19));
        moved ||= burner.angle !== previous;
        burner.dial.rotation.z = burner.angle;
        burner.update(time, burner.on, !reduced);
      }
    }
    for (const { playback, effect, burner, block } of dishes.values()) {
      if (!manual && !reduced && playback?.step(dt)) moved = true;
      const burst = block.type === 'stir-fry' || block.type === 'smash-burgers'
        ? Math.max(0, 1 - Math.abs((playback?.progress ?? 0) - .62) * 9) : 0;
      effect?.(time, !reduced && (burner?.on ?? true), playback?.entered, burst);
    }
    for (const clip of books.values()) if (!manual && !reduced && clip.step(dt)) moved = true;
    for (const fridge of fridges) if (fridge.step(dt, reduced)) moved = true;
    for (const { water } of faucets) water.step(time, reduced);
    for (const { swing } of [...pans, ...rails]) if (swing.step(dt, reduced)) moved = true;
    return moved;
  }

  function reset() {
    for (const { playback } of dishes.values()) playback?.reset();
    for (const clip of books.values()) clip.reset();
  }
  return { step, reset, dishes, books, ranges, faucets, pans, rails, fridges };
}

export function runVisibleAnimation(canvas, update) {
  let visible = false;
  let enabled = true;
  let frame = 0;
  let last;
  let elapsed = 0;

  function request() {
    if (!visible || !enabled || document.hidden || frame) return;
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (!visible || !enabled || document.hidden) { last = undefined; return; }
    const seconds = now / 1000;
    if (last === undefined) last = seconds - .034;
    const dt = seconds - last;
    if (dt >= 1 / 40) {
      last = seconds;
      elapsed += Math.min(dt, .05);
      update(elapsed, Math.min(dt, .05));
    }
    request();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = undefined;
    request();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => { last = undefined; request(); });
  return {
    setEnabled(value) {
      enabled = value;
      last = undefined;
      if (!value && frame) { cancelAnimationFrame(frame); frame = 0; }
      request();
    },
  };
}
