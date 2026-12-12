import { starterLayout } from '../kitchen-layout.js?v=food-polish';
import { appearancePresets } from '../kitchen-appearance.js';

export function sandboxLayout(source) {
  const { portfolio, ...layout } = source;
  return {
    ...layout,
    appearance: layout.appearance ?? { ...appearancePresets.cream.settings },
    blocks: layout.blocks.map(({ decorations, projectId, relatedProjectIds, ...block }) => {
      if (block.type === 'fridge') return { ...block, decorations: [] };
      if (block.type === 'range') return { ...block, ticketRail: false };
      return block;
    }),
  };
}

export function studioStarter(template = 'professional') {
  const layout = sandboxLayout(starterLayout());
  if (template === 'professional') return layout;
  const width = template === 'empty' ? 8 : 11;
  layout.tiles = Array.from({ length: width * 5 }, (_, i) => {
    const x = i % width;
    const z = Math.floor(i / width);
    return { x: x - Math.floor(width / 2), z: z - 3,
      finish: x === 0 || x === width - 1 || z === 0 || z === 4 ? 'clay' : 'stone' };
  });
  const positions = { range: -.25, sink: 1.95 };
  layout.blocks = template === 'empty' ? [] : layout.blocks.flatMap(block => {
    if (Object.hasOwn(positions, block.id)) return [{ ...block, x: positions[block.id], z: -.56 }];
    if (block.parent === 'range' && block.type !== 'chocolate-chip-cookies') return [block];
    return [];
  });
  return layout;
}
