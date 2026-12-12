import * as THREE from './vendor/three/three.module.min.js';
import { box, group, oval, palette, torus } from './furniture.js?v=food-polish';
import { turned, foodMaterial } from './cookware-models.js?v=food-polish';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
export const ease = (t, from, to) => smoothstep(t, from, to);
const arc = t => 4 * t * (1 - t);

function spatula(parent, press = false) {
  const tool = group(parent);
  tool.name = press ? 'Burger spatula' : 'Pancake spatula';
  box(tool, 0, press ? .006 : .003, 0, press ? .172 : .155, press ? .010 : .005, .155, '#b9c3bd', .016, .5);
  if (press) {
    // A raised shank keeps the grip above the brioche while the blade presses flat.
    const shank = group(tool, 0, .013, .053);
    shank.rotation.x = -.52;
    box(shank, 0, .002, .056, .033, .020, .112, palette.steelDark, .008);
    box(shank, 0, .006, .181, .042, .040, .161, '#41443b', .013);
  } else {
    box(tool, 0, .014, .079, .033, .020, .083, palette.steelDark, .008);
    box(tool, 0, .030, .190, .042, .040, .161, palette.endgrain, .013);
  }
  return tool;
}

function pancakeFlip(node) {
  const cake = node.getObjectByName('Blueberry pancake 3');
  const pivot = group(cake.parent, cake.position.x, .017, cake.position.z);
  pivot.add(cake);
  cake.position.set(0, -.017, 0);
  const tool = spatula(pivot.parent);
  const home = pivot.position.clone();
  return {
    duration: 1.72,
    sample(t, turns = 0) {
      const slide = ease(t, .06, .34) - ease(t, .56, .90);
      const toss = clamp((t - .39) / .37, 0, 1);
      const lift = .038 * (ease(t, .28, .39) - ease(t, .39, .76)) +
        .007 * (ease(t, .18, .30) - ease(t, .37, .48));
      const landing = .014 * Math.sin(Math.PI * ease(t, .76, .89));
      const turn = (turns % 2) * Math.PI + Math.PI * ease(t, .39, .755);
      const berryClearance = .006 * (1 - Math.cos(turn)) / 2;
      pivot.position.set(home.x, home.y + lift + .255 * arc(toss) + landing + berryClearance,
        home.z - .026 * Math.sin(Math.PI * toss));
      pivot.rotation.x = turn;
      const flick = ease(t, .29, .43) - ease(t, .43, .61);
      tool.position.set(home.x + .035 * (1 - slide), .002 + .045 * flick, home.z + lerp(.205, .012, slide));
      tool.rotation.x = -.22 * flick;
      tool.rotation.y = .18 * (1 - slide);
    },
  };
}

function wokToss(node) {
  const ingredients = node.getObjectByName('Chicken stir-fry ingredients');
  const bites = ingredients.children.filter(item => item.userData.toss).filter((_, i) => i % 3 !== 2)
    .map((item, i) => ({ item, i, start: item.position.clone(), turn: item.rotation.clone() }));
  const rest = node.position.clone();
  return {
    duration: 1.65,
    sample(t) {
      const cock = ease(t, .03, .21) - ease(t, .23, .39);
      const scoop = ease(t, .12, .43) - ease(t, .63, .92);
      const drive = ease(t, .20, .39) - ease(t, .43, .66);
      const catchFood = ease(t, .51, .68) - ease(t, .70, .91);
      node.position.y = rest.y + .119 * scoop + .028 * cock;
      node.position.z = rest.z + .051 * cock - .081 * drive + .035 * catchFood;
      // The handle-side lip rises before the quick forward stroke levels the wok.
      node.rotation.x = -.29 * cock + .096 * drive - .088 * catchFood;
      for (const { item, i, start, turn } of bites) {
        const stagger = (i % 6) * .009;
        const flight = clamp((t - .33 - stagger) / (.32 + (i % 4) * .021), 0, 1);
        const air = arc(flight);
        item.position.set(start.x + air * (i % 3 - 1) * .033,
          start.y + air * (.23 + (i % 5) * .043),
          start.z - air * (.050 + (i % 4) * .013));
        item.rotation.set(turn.x + air * (i % 2 ? .9 : -.8), turn.y + air * .42, turn.z + air * .35);
      }
    },
  };
}

function pizzaService(node) {
  const oven = node.parent;
  const rest = node.position.clone();
  const blade = group(oven, rest.x, rest.y, rest.z);
  blade.name = 'Wooden pizza peel';
  const radius = Math.min(.334, node.children[0].scale.x * .326);
  const timber = foodMaterial('#b98959', { roughness: .79 });
  turned(blade, [[0, 0], [radius * .93, 0], [radius, .003], [radius * .99, .009], [0, .010]], timber);
  box(blade, 0, .010, radius + .10, .069, .028, .233, palette.wood, .012);
  for (const x of [-.019, .017]) box(blade, x, .024, radius + .118, .003, .0017, .099, palette.honey, .001);
  return {
    duration: .9,
    hold: true,
    sample(t) {
      const reach = ease(t, .10, 1);
      const lift = ease(t, .0, .31) * .022;
      blade.position.set(rest.x, rest.y + lift * .7, rest.z + .505 * reach);
      node.position.set(rest.x, rest.y + .011 + lift * .7, blade.position.z);
    },
  };
}

function cookieService(node, oven) {
  const rest = node.position.clone();
  return {
    duration: 1.12,
    hold: true,
    sample(t) {
      const door = ease(t, 0, .56);
      oven.door.rotation.x = 1.49 * door;
      oven.light.intensity = 1.4 + 4.8 * ease(t, .05, .46);
      node.position.z = rest.z + .53 * ease(t, .49, 1);
    },
  };
}

function pressBurger(node) {
  const burger = node.getObjectByName('Burger assembly');
  const cheese = burger.getObjectByName('Melted American cheese').children[0].geometry;
  cheese.computeBoundingBox();
  const tool = spatula(burger.parent, true);
  const rest = burger.position;
  return {
    duration: 1.55,
    sample(t) {
      const approach = ease(t, .17, .35) - ease(t, .74, .91);
      const press = ease(t, .48, .54) - ease(t, .58, .64);
      burger.scale.y = 1 - .18 * press;
      const fly = ease(t, .04, .17) - ease(t, .91, 1);
      const contact = ease(t, .35, .48) - ease(t, .64, .74);
      const cheeseTop = cheese.boundingBox.max.y * burger.scale.y;
      tool.position.set(rest.x, lerp(.002 + .128 * fly, cheeseTop - .0005, contact),
        lerp(.31, rest.z, approach));
    },
  };
}

function sizzleSteak(node) {
  const pat = node.getObjectByName('Butter pat');
  const pool = node.getObjectByName('Butter pool');
  const height = pat.position.y;
  const bubbles = [[-.041, -.018], [.047, -.006], [.016, .034]].map(([x, z]) =>
    oval(pool.parent, pool.position.x + x, pool.position.y + .006, pool.position.z + z,
      .008, .0045, .008, '#edc774', .24));
  const bubbleScale = bubbles[0].scale.clone();
  return {
    duration: 2.4,
    sample(t) {
      const melt = ease(t, .08, .72) - ease(t, .76, 1);
      pat.scale.set(1 + melt * .16, 1 - melt * .58, 1 + melt * .13);
      pat.position.y = height - melt * .006;
      pool.scale.set(1 + melt * .48, 1, 1 + melt * .40);
      for (const [i, bubble] of bubbles.entries()) {
        const p = (t * 3 + i * .32) % 1;
        const size = p < .48 ? Math.sin(p / .48 * Math.PI) * melt : 0;
        bubble.visible = size > .012;
        bubble.scale.copy(bubbleScale).multiplyScalar(size);
      }
    },
  };
}

function simmer(node, surfaceName, ingredients, amp) {
  const surface = node.getObjectByName(surfaceName);
  const parts = ingredients ? surface.parent.children.filter(item => item !== surface)
    .map((item, i) => ({ item, i, rest: item.position.clone() })) : [];
  const y = surface.position.y;
  return {
    duration: 2.3,
    sample(t) {
      const grow = Math.sin(Math.PI * t);
      surface.position.y = y + Math.sin(t * 5 * Math.PI) * grow * .0027;
      for (const { item, i, rest } of parts) {
        item.position.y = rest.y + grow * Math.sin(t * 4 * Math.PI + i * 1.9) * amp;
        item.position.x = rest.x + grow * Math.cos(t * 4 * Math.PI + i) * amp * .32;
      }
    },
  };
}

function stirSpaghetti(node, spoon) {
  const pasta = node.getObjectByName('Spaghetti in sauce');
  const sauce = node.getObjectByName('Tomato sauce');
  const balls = node.getObjectByName('Meatballs');
  const ingredients = pasta.parent;
  const sauceLevel = ingredients.position.y + .064 * ingredients.scale.y;
  const cup = spoon?.parent;
  const rest = spoon?.position.clone();
  const parked = spoon?.quaternion.clone();
  const potToCup = new THREE.Matrix4();
  const potFacing = new THREE.Quaternion();
  if (cup) {
    cup.updateWorldMatrix(true, false);
    node.updateWorldMatrix(true, false);
    potToCup.copy(cup.matrixWorld).invert().multiply(node.matrixWorld);
    potFacing.setFromRotationMatrix(potToCup);
  }
  const raised = rest?.clone().add(new THREE.Vector3(0, .365, 0));
  const overPot = new THREE.Vector3();
  const cookingTurn = new THREE.Quaternion();
  const pose = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    duration: 3.55,
    sample(t) {
      const stir = ease(t, .37, .65) * Math.PI * 2;
      const immersion = ease(t, .29, .39) - ease(t, .65, .74);
      if (spoon) {
        const lift = ease(t, .01, .15) - ease(t, .86, 1);
        const travel = ease(t, .14, .31) - ease(t, .73, .89);
        overPot.set(.097 * Math.sin(stir), sauceLevel + .23 - .227 * immersion,
          .113 * Math.cos(stir)).applyMatrix4(potToCup);
        spoon.position.copy(rest).lerp(raised, lift).lerp(overPot, travel);
        // The bowl clears the cup rim before it turns, and the handle stays above
        // the sauce as the spoon circles the pot.
        pose.set(lerp(-1.16, -.78, immersion), stir + .57, .07 * immersion);
        cookingTurn.setFromEuler(pose).premultiply(potFacing);
        spoon.quaternion.slerpQuaternions(parked, cookingTurn, travel);
      }
      const swirl = immersion * Math.sin(stir) * .065;
      pasta.rotation.y = swirl;
      sauce.rotation.y = swirl * .57;
      balls.rotation.y = swirl * .84;
    },
  };
}

export function cookingAction(type, node, { oven, pizza, spoon } = {}) {
  switch (type) {
    case 'pancakes': return pancakeFlip(node);
    case 'stir-fry': return wokToss(node);
    case 'margherita': return pizza ? pizzaService(node) : null;
    case 'chocolate-chip-cookies': return oven ? cookieService(node, oven) : null;
    case 'smash-burgers': return pressBurger(node);
    case 'steak-skillet': return sizzleSteak(node);
    case 'beef-stew': return simmer(node, 'Stew broth', true, .007);
    case 'shakshuka': return simmer(node, 'Shakshuka sauce', false, 0);
    case 'spaghetti': return stirSpaghetti(node, spoon);
    default: return null;
  }
}
