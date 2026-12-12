import { EXPERIENCES, PROJECT_MENU, PROJECTS } from './projects.js';

export const DEFAULT_COOKBOOK_COLOR = '#263f60';

export function cookbookCoverColor(value) {
  return typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)
    ? value.toLowerCase() : DEFAULT_COOKBOOK_COLOR;
}

const DEFAULT_PORTFOLIO = {
  projects: PROJECTS,
  cookbook: { title: 'Cookbook', entries: PROJECT_MENU, coverColor: DEFAULT_COOKBOOK_COLOR },
  links: {
    resume: '/assets/portfolio/brayden-watt-resume.pdf',
    github: 'https://github.com/braydenwatt',
    linkedin: 'https://www.linkedin.com/in/brayden-watt-5bb223273',
    email: 'braydenwatt2030@u.northwestern.edu',
  },
  categories: {
    internships: { title: 'Internships', entries: ['novelis', 'trailcast'] },
    'student-organizations': { title: 'Student Organizations', entries: ['formula-racing', 'nurc', 'cooked'] },
    'community-leadership': { title: 'Community & Leadership', entries: ['rise-stem'] },
  },
  experiences: EXPERIENCES,
  profiles: {
    northwestern: {
      "title": "Northwestern University",
      "subtitle": "McCormick School of Engineering · Class of 2030",
      "description": "I study engineering at Northwestern. My interests on campus include biking, prototyping, and cooking.",
      "link": {
        "title": "Student organizations",
        "href": "/experience/student-organizations/"
      }
    },
    atlanta: {
      title: 'Atlanta, Georgia',
      subtitle: 'Hometown',
      description: 'I’m from Atlanta and graduated from The Westminster Schools in 2026.',
    },
    chicago: {
      "title": "Chicago 'L'",
      "subtitle": "Public transportation",
      "description": "I'm a big fan of public transit, particularly rail systems. One of my favorite things about living near Chicago is getting to explore the city by train.",
      "link": {
        "title": "Try the transit prototype",
        "href": "/transit/"
      }
    },
    engineering: {
      title: 'Engineering & making',
      description: 'I like projects where I can design the hardware, write the code, and test what I built. My Micromouse robot brought all three together on a custom circuit board.',
      cover: { src: '/assets/portfolio/micromouse-sensors.jpg', alt: 'Micromouse circuit board and sensors on a workbench' },
      link: { title: 'See Micromouse', href: '/projects/micromouse/' },
    },
  },
};

export const DECORATION_TYPES = {
  northwestern: 'Northwestern magnet', peach: 'Atlanta peach', train: 'Chicago train magnet',
  pcb: 'Circuit board magnet', polaroid: 'Polaroid', resume: 'Résumé note', artwork: 'Custom sticker',
};

const polaroidPhoto = '/assets/portfolio/fridge-polaroid.jpg';

export const DEFAULT_DECORATIONS = [
  { id: 'northwestern', type: 'northwestern', x: -.214, y: 2.16, angle: 7, scale: 1, action: 'northwestern' },
  { id: 'peach', type: 'peach', x: .234, y: 2.10, angle: -10, scale: 1, action: 'atlanta' },
  { id: 'train', type: 'train', x: .108, y: 1.778, angle: 5, scale: 1, action: 'chicago' },
  { id: 'pcb', type: 'pcb', x: .186, y: 1.20, angle: -9, scale: 1, action: 'engineering' },
  { id: 'polaroid', type: 'polaroid', x: -.228, y: 1.55, angle: -7, scale: 1, action: '', image: polaroidPhoto },
  { id: 'resume', type: 'resume', x: -.143, y: 1.025, angle: 8, scale: 1, action: 'resume' },
];

const previousDecorationPoses = {
  northwestern: [-.25, 2.15, 8], peach: [.23, 2.04, -9], train: [-.206, 1.777, -5],
  pcb: [-.272, 1.394, 9], polaroid: [.235, 1.60, 10], resume: [.198, 1.107, -8],
};

export function refreshStarterDecorationPoses(block) {
  if (!Array.isArray(block.decorations)) return block;
  return { ...block, decorations: block.decorations.map(item => {
    const preset = DEFAULT_DECORATIONS.find(({ id, type }) => id === item.id && type === item.type);
    const [x, y, angle] = previousDecorationPoses[item.id] ?? [];
    if (!preset || item.x !== x || item.y !== y || item.angle !== angle || item.scale !== 1) return item;
    return { ...item, x: preset.x, y: preset.y, angle: preset.angle };
  }) };
}

export function updateStarterPolaroid(block) {
  if (!Array.isArray(block.decorations)) return block;
  return { ...block, decorations: block.decorations.map(item => item.id === 'polaroid' && item.type === 'polaroid'
    ? { ...item, image: polaroidPhoto, action: '' } : item) };
}

export function portfolioContent(layout) {
  const saved = layout?.portfolio;
  return saved ? {
    projects: { ...DEFAULT_PORTFOLIO.projects, ...saved.projects },
    cookbook: { ...DEFAULT_PORTFOLIO.cookbook, ...saved.cookbook },
    links: { ...DEFAULT_PORTFOLIO.links, ...saved.links },
    categories: { ...DEFAULT_PORTFOLIO.categories, ...saved.categories },
    experiences: { ...DEFAULT_PORTFOLIO.experiences, ...saved.experiences },
    profiles: { ...DEFAULT_PORTFOLIO.profiles, ...saved.profiles },
  } : DEFAULT_PORTFOLIO;
}

export function fridgeDecorations(block) {
  return Array.isArray(block.decorations) ? block.decorations : DEFAULT_DECORATIONS;
}

export function webLink(value) {
  const url = String(value ?? '').trim();
  return /^(?:https?:\/\/|\/(?![\/\\]))[^\s]+$/i.test(url) && !url.includes('\\') ? url : '';
}

export function imageSource(value) {
  return webLink(value) || (/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value) ? value : '');
}

export function resumeDestination(value) {
  if (!/^data:application\/pdf;base64,[a-z0-9+/=]+$/i.test(value)) return webLink(value);
  try {
    const bytes = Uint8Array.from(atob(value.slice(value.indexOf(',') + 1)), letter => letter.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  } catch {
    return '';
  }
}
