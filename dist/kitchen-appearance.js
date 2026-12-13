const cream = {
  base: '#eddeca', glow: '#f6ecda', edge: '#e8d8c3', direction: 0, intensity: 100,
  tiles: false, tileSize: 132, tileLine: 1, tileOpacity: 5, texture: 0,
  shadowColor: '#584332', shadowOpacity: 35, shadowSoftness: 60, shadowSpread: 100,
  clayDark: '#b08b77', clayLight: '#bb967e', gradientCenter: 50, gradientSpread: 100,
  heading: '#3b3a2f', secondary: '#715e4d', lighting: 100,
};

const previousTomato = {
  ...cream, base: '#b34c40', glow: '#c25c4d', edge: '#963e35',
  tiles: true, texture: 20, shadowColor: '#52271e', shadowOpacity: 38,
  heading: '#fff1d8', secondary: '#fff6e7',
};

const tomato = {
  ...previousTomato, base: '#bf6251', glow: '#c86c57', edge: '#ad5448', gradientCenter: 66, gradientSpread: 65,
  tileSize: 66, tileOpacity: 8, texture: 0,
  clayDark: '#a65d49', clayLight: '#b7795e',
  shadowColor: '#5b2531', shadowOpacity: 52, shadowSoftness: 72, shadowSpread: 110,
  secondary: '#fff9ed',
};

export const appearancePresets = {
  cream: { label: 'Original cream', settings: cream },
  tomato: { label: 'Retro tomato red', settings: tomato },
  'previous-tomato': { label: 'Previous tomato red', settings: previousTomato },
  burgundy: { label: 'Deep burgundy', settings: {
    ...previousTomato, base: '#71383e', glow: '#925057', edge: '#51282f',
    shadowColor: '#28141a', shadowOpacity: 43, tileOpacity: 4,
  } },
  terracotta: { label: 'Muted terracotta', settings: {
    ...previousTomato, base: '#bd816b', glow: '#d29d83', edge: '#a26b57',
    shadowColor: '#533328', shadowOpacity: 37,
    heading: '#2d2019', secondary: '#33251d',
  } },
};

const entranceDefaults = {
  entranceEnabled: true,
  entranceDuration: 1000,
  entranceScale: 0,
  entranceRotation: 360,
  entranceOvershoot: 2,
  entranceEasing: 'quint',
};

export const entranceEasings = {
  quint: ['Strong ease-out', 5],
  cubic: ['Ease-out', 3],
  sine: ['Gentle ease-out', 0],
};

export function kitchenEntrancePose(settings, progress) {
  if (progress >= 1) return { scale: 1, rotation: 0 };
  const power = entranceEasings[settings.entranceEasing][1];
  const ease = t => power ? 1 - (1 - t) ** power : Math.sin(t * Math.PI / 2);
  const peak = 1 + settings.entranceOvershoot / 100;
  const start = settings.entranceScale / 100;
  const scale = progress < .72 ? start + (peak - start) * ease(progress / .72)
    : peak + (1 - peak) * ease((progress - .72) / .28);
  return { scale, rotation: -settings.entranceRotation * Math.PI / 180 * (1 - ease(progress)) };
}

export const appearanceGroups = [
  ['Entrance animation', [
    ['entranceEnabled', 'Enable entrance', 'checkbox'],
    ['entranceDuration', 'Duration', 'range', 100, 1500, 10, ' ms'],
    ['entranceScale', 'Starting scale', 'range', 0, 100, 1, '%'],
    ['entranceRotation', 'Rotation', 'range', -720, 720, 5, '°'],
    ['entranceOvershoot', 'Overshoot', 'range', 0, 12, .5, '%'],
    ['entranceEasing', 'Easing', 'select'],
  ]],
  ['Background', [
    ['base', 'Base color', 'color'],
    ['glow', 'Gradient highlight', 'color'],
    ['edge', 'Gradient edges', 'color'],
    ['direction', 'Gradient direction', 'range', 0, 360, 1, '°'],
    ['gradientCenter', 'Vertical position', 'range', 30, 82, 1, '%'],
    ['gradientSpread', 'Highlight spread', 'range', 45, 130, 1, '%'],
    ['intensity', 'Gradient intensity', 'range', 0, 100, 1, '%'],
  ]],
  ['Tiles and texture', [
    ['tiles', 'Show tile pattern', 'checkbox'],
    ['tileSize', 'Tile size', 'range', 36, 240, 1, ' px'],
    ['tileLine', 'Line thickness', 'range', .5, 4, .5, ' px'],
    ['tileOpacity', 'Line opacity', 'range', 0, 25, 1, '%'],
    ['texture', 'Paper texture', 'range', 0, 100, 1, '%'],
  ]],
  ['Terracotta floor border', [
    ['clayDark', 'Dark tile', 'color'],
    ['clayLight', 'Light tile', 'color'],
  ]],
  ['Lighting', [['lighting', 'Exposure', 'range', 65, 140, 1, '%']]],
  ['Kitchen shadow', [
    ['shadowColor', 'Color', 'color'],
    ['shadowOpacity', 'Opacity', 'range', 0, 80, 1, '%'],
    ['shadowSoftness', 'Softness', 'range', 0, 100, 1, '%'],
    ['shadowSpread', 'Spread', 'range', 80, 135, 1, '%'],
  ]],
  ['Typography', [
    ['heading', 'Heading', 'color'],
    ['secondary', 'Secondary text', 'color'],
  ]],
];

export function kitchenAppearance(saved) {
  const settings = { ...(saved ? previousTomato : tomato), ...entranceDefaults };
  for (const [, fields] of appearanceGroups) {
    for (const [key, , type, min, max] of fields) {
      const value = saved?.[key];
      if (type === 'color' && typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)) {
        settings[key] = value.toLowerCase();
      } else if (type === 'range' && Number.isFinite(value)) {
        settings[key] = Math.min(max, Math.max(min, value));
      } else if (type === 'select' && Object.hasOwn(entranceEasings, value)) {
        settings[key] = value;
      } else if (type === 'checkbox' && typeof value === 'boolean') {
        settings[key] = value;
      }
    }
  }
  return settings;
}

export function paintKitchenAppearance(element, settings) {
  const angle = settings.direction * Math.PI / 180;
  const x = 50 + 18 * Math.sin(angle);
  const position = `${x}% ${settings.gradientCenter - 18 * Math.cos(angle)}%`;
  const mobileCenter = 60 + (settings.gradientCenter - 50) * .25 - 10 * Math.cos(angle);
  const spread = settings.gradientSpread / 100;
  const creamPalette = settings.base === cream.base && settings.glow === cream.glow && settings.edge === cream.edge;
  const originalCreamSpread = creamPalette && spread === 1;
  const values = {
    base: settings.base,
    glow: settings.glow,
    edge: settings.edge,
    position,
    'mobile-position': creamPalette ? position : `${x}% ${mobileCenter}%`,
    'mobile-ellipse': originalCreamSpread ? 'ellipse' : `ellipse 72% ${26 * spread}%`,
    // Keep the lightest part of the colored palettes behind the stage, below the sign.
    ellipse: originalCreamSpread ? 'ellipse' : `ellipse 64% ${43 * spread}%`,
    intensity: `${settings.intensity}%`,
    'tile-size': `${settings.tileSize}px`,
    'tile-line': `${settings.tileLine}px`,
    'tile-opacity': `${settings.tiles ? settings.tileOpacity : 0}%`,
    texture: settings.texture / 100,
    heading: settings.heading,
    secondary: settings.secondary,
    signature: creamPalette && settings.secondary === cream.secondary ? '#8c4739' : settings.secondary,
  };
  for (const [name, value] of Object.entries(values)) element.style.setProperty(`--appearance-${name}`, value);
}
