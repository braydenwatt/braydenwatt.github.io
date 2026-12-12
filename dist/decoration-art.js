export const DECORATION_STYLES = {
  northwestern: { width: .268, height: .269, thick: .034, edge: '#412761', radius: .028 },
  peach: { width: .302, height: .288, thick: .045, edge: '#c96d47' },
  train: { width: .329, height: .214, thick: .034, edge: '#a9a8a1', radius: .027 },
  pcb: { width: .286, height: .231, thick: .023, edge: '#264d32', radius: .013 },
  polaroid: { width: .302, height: .257, thick: .008, edge: '#e5d8bd', radius: .007 },
  resume: { width: .255, height: .329, thick: .008, edge: '#f0e3c6', radius: .007 },
  artwork: { width: .265, height: .265, thick: .009, edge: '#f5e6cd', radius: .012 },
};

export const CIRCUIT_PARTS = [
  ...Array.from({ length: 5 }, (_, pin) => [-.05, .05].map(x => ({
    x, y: -.016 + pin * .014, width: .021, height: .007, depth: .006, z: .004, color: '#d7bf81', radius: .002,
  }))).flat(),
  { x: 0, y: .011, width: .083, height: .073, depth: .019, z: .010, color: '#273837', radius: .005 },
  { x: .096, y: -.018, width: .047, height: .034, depth: .022, z: .010, color: '#a7aaa0', radius: .004 },
  ...[-.099, .084].map(x => ({
    x, y: .055, width: .027, height: .016, depth: .012, z: .005, color: '#e2c395', radius: .004,
  })),
  { x: -.094, y: -.064, width: .024, height: .022, depth: .020, z: .009, color: '#c17c56', round: true },
];

export function peachOutline(path) {
  path.moveTo(0, .276);
  path.bezierCurveTo(-.44, .552, -.567, .16, -.455, -.133);
  path.bezierCurveTo(-.319, -.483, -.064, -.47, .013, -.439);
  path.bezierCurveTo(.283, -.477, .488, -.205, .476, .075);
  path.bezierCurveTo(.48, .354, .235, .449, .02, .276);
  path.bezierCurveTo(.146, .459, .30, .493, .435, .472);
  path.bezierCurveTo(.341, .301, .171, .261, 0, .276);
  path.closePath();
}

function canvas(width, height) {
  const result = document.createElement('canvas');
  result.width = width;
  result.height = height;
  return result;
}

function rounded(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

export function decorationCanvas(type, { raisedParts = false } = {}) {
  const spec = DECORATION_STYLES[type];
  const surface = canvas(256, Math.round(256 * spec.height / spec.width));
  const ctx = surface.getContext('2d');
  const { width: w, height: h } = surface;
  const label = (value, x, y, font, color) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(value, x, y);
  };

  if (type !== 'peach') rounded(ctx, 0, 0, w, h, (spec.radius || .005) * w / spec.width, spec.edge);
  switch (type) {
    case 'northwestern':
      rounded(ctx, 6, 6, w - 12, h - 12, 22, '#614285');
      rounded(ctx, 14, 14, w - 28, h - 28, 16, '#e8dce8');
      rounded(ctx, 18, 18, w - 36, h - 36, 13, '#614285');
      label('N', w / 2, h * .78, '900 202px Georgia', '#fff7e7');
      break;
    case 'peach': {
      ctx.translate(w / 2, h / 2);
      ctx.scale(w, -h);
      const shade = ctx.createLinearGradient(-.43, .23, .38, -.36);
      shade.addColorStop(0, '#ffd082');
      shade.addColorStop(.46, '#f19a62');
      shade.addColorStop(1, '#d8664e');
      ctx.beginPath();
      peachOutline(ctx);
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(-.006, .274);
      ctx.bezierCurveTo(.133, .491, .289, .522, .44, .476);
      ctx.bezierCurveTo(.356, .298, .183, .271, -.006, .274);
      ctx.fillStyle = '#68804d';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(.024, .245);
      ctx.bezierCurveTo(.126, .143, .16, -.101, .052, -.302);
      ctx.strokeStyle = '#9c4f3c77';
      ctx.lineWidth = .018;
      ctx.stroke();
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      label('GEORGIA', 122, h * .66, '800 27px Georgia', '#703e2d');
      break;
    }
    case 'train':
      rounded(ctx, 5, 5, w - 10, h - 10, 17, '#f0ecdb');
      rounded(ctx, 13, 15, 230, 64, 13, '#43565b');
      for (const x of [21, 77, 134, 190]) rounded(ctx, x, 25, 43, 42, 7, '#adc3bd');
      ctx.fillStyle = '#36829c';
      ctx.fillRect(9, 85, 238, 19);
      ctx.fillStyle = '#cc6756';
      ctx.fillRect(9, 105, 238, 6);
      label("CHICAGO 'L'", 128, 139, '800 22px monospace', '#31494b');
      for (const x of [21, 235]) rounded(ctx, x - 7, 123, 14, 13, 5, '#e0a850');
      break;
    case 'pcb':
      rounded(ctx, 4, 4, w - 8, h - 8, 12, '#507458');
      ctx.strokeStyle = '#a9bf83';
      ctx.lineWidth = 4;
      for (let line = 0; line < 6; line++) {
        const y = 22 + line * 30;
        ctx.beginPath();
        ctx.moveTo(25, y);
        ctx.lineTo(56 + (line % 3) * 8, y);
        ctx.lineTo(84 + (line % 3) * 8, y + 16);
        ctx.lineTo(169, y + 16);
        ctx.lineTo(196, y);
        ctx.lineTo(228, y);
        ctx.stroke();
      }
      for (const x of [22, 234]) for (const y of [22, h - 22]) rounded(ctx, x - 8, y - 8, 16, 16, 8, '#ddc492');
      for (let index = 0; index < 6; index++) rounded(ctx, 62 + index * 20, 171, 11, 19, 2, '#ddc492');
      if (raisedParts) {
        const scale = w / spec.width;
        for (const part of CIRCUIT_PARTS) {
          const x = w / 2 + (part.x - part.width / 2) * scale;
          const y = h / 2 - (part.y + part.height / 2) * scale;
          const width = part.width * scale;
          const height = part.height * scale;
          const radius = (part.round ? part.height / 2 : part.radius) * scale;
          rounded(ctx, x + 1.5, y + 2.5, width, height, radius, '#18322778');
          rounded(ctx, x, y, width, height, radius, part.color);
        }
      }
      break;
    case 'polaroid':
      rounded(ctx, 0, 0, w, h, 5, '#f7ecd9');
      rounded(ctx, 17, 20, 222, h - 72, 3, '#d8c7a9');
      ctx.strokeStyle = '#9a876ab0';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(25, 28, 206, h - 88);
      ctx.setLineDash([]);
      label('PHOTO', 128, h * .51, '17px monospace', '#827557');
      break;
    case 'resume':
      rounded(ctx, 0, 0, w, h, 4, '#fcf4df');
      label('Résumé', 128, 90, 'bold 38px Georgia', '#56483a');
      ctx.fillStyle = '#9e8a70';
      for (let row = 0; row < 8; row++) {
        ctx.fillRect(28, 121 + row * 19, row % 3 === 2 ? 118 : 197 - (row % 2) * 23, row % 4 === 0 ? 5 : 2);
      }
      break;
    case 'artwork':
      label('ARTWORK', 128, 138, '16px monospace', '#77644d');
      break;
  }
  return surface;
}
