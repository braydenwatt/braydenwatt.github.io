const image = (file, alt, caption) => ({ src: '/assets/portfolio/' + file, alt, caption });

export const PROJECTS = {
  micromouse: {
    "title": "Micromouse",
    "summary": "A palm-sized robot designed to navigate a competition maze, with a custom PCB and closed-loop motion control.",
    "dates": {
      "start": "2026-07",
      "ongoing": true
    },
    "categories": [
      "Hardware",
      "Robotics"
    ],
    "technologies": [
      "STM32",
      "EasyEDA",
      "Onshape",
      "C++"
    ],
    "cover": {
      "src": "/assets/portfolio/micromouse.jpg",
      "alt": "Assembled Micromouse robot with its wheels, battery, and custom PCB",
      "caption": ""
    },
    "links": {
      "repository": "https://github.com/braydenwatt/micromouse",
      "external": [
        {
          "title": "Build log",
          "href": "https://github.com/braydenwatt/micromouse/blob/main/docs/build-log.md"
        }
      ]
    }
  },
  arbolito: {
    title: 'Arbolito',
    summary: 'A two-camera test rig for photographing falling green coffee beans.',
    dates: { start: '2026-10' },
    categories: ['Hardware', 'Imaging'],
    technologies: ['Raspberry Pi', 'Global shutter cameras', '3D printing'],
    cover: image('arbolito.jpg', 'Two-camera coffee bean imaging rig inside a light box', 'The imaging rig set up inside the light box for drop tests.'),
    gallery: [image('arbolito-mount.jpg', 'A printed camera mount attached to the aluminum frame', 'A printed camera mount with extension rings for close focus.')],
    sections: [
      {
        title: 'Get a sharp image during a drop',
        paragraphs: [
          'The rig uses two global shutter cameras on sliding mounts, a Raspberry Pi 5, and a printed guide for the bean drop path. Extension rings move the lenses into their close-focus range.',
          'Stationary tests showed the crease and surface detail. During drops, beans sometimes missed the focus plane or blurred. A light box improved exposure, and the next iteration calls for a shorter guide and a beam trigger.',
        ],
        media: [0],
      },
    ],
  },
  'repurposed-macbook': {
    "title": "MacBook server",
    "summary": "A custom split enclosure for a MacBook Pro A1990 home server conversion.",
    "dates": {
      "start": "2026-12",
      "ongoing": true
    },
    "categories": [
      "Hardware",
      "CAD"
    ],
    "technologies": [
      "Onshape",
      "3D printing"
    ],
    "cover": {
      "src": "/assets/portfolio/a1990-enclosure.jpg",
      "alt": "CAD rendering of the split enclosure for the MacBook logic board",
      "caption": ""
    },
    "links": {
      "repository": "https://github.com/braydenwatt/a1990-enclosure"
    }
  },
  amazeing: {
    title: 'aMAZEing',
    summary: 'A procedural maze generator explored in a Minecraft datapack, Pygame, and Unity.',
    categories: ['Software'],
    technologies: ['Minecraft', 'Pygame', 'Unity'],
    links: { repository: 'https://github.com/braydenwatt/aMAZEing' },
  },
  parrot: { title: 'Parrot', categories: ['Software'] },
  rise: {
    title: 'RISE STEM website', categories: ['Web development'],
    summary: 'I built and maintained the website for RISE STEM, a student-led organization that provides free STEM education.',
    cover: image('rise-website.jpg', 'RISE STEM homepage with its mission statement and program information'),
    links: { repository: 'https://github.com/braydenwatt/rise', demo: { title: 'Visit the website', href: 'https://risestem.org/home' } },
  },
  nuso: {
    "title": "NUSO website",
    "categories": [
      "Web development"
    ],
    "summary": "I was tasked with redesigning the Northwestern Science Olympiad website, modernizing its visual identity, incorporating interactive elements, and improving how the organization communicates its mission.",
    "cover": {
      "src": "/assets/portfolio/nuso-website.jpg",
      "alt": "Northwestern University Science Olympiad homepage"
    },
    "links": {
      "demo": {
        "title": "Visit the NUSO website",
        "href": "https://nuscioly.com/"
      }
    },
    "technologies": []
  },
  'kitchen-portfolio': {
    "title": "Kitchen portfolio and editor",
    "categories": [
      "Web development"
    ],
    "summary": "An interactive 3D kitchen that doubles as my portfolio. I had so much fun laying out the kitchen, I decided to release the kitchen editor by itself!",
    "cover": {
      "src": "/assets/portfolio/kitchen-editor-saved.webp",
      "alt": "The Kitchen editor with the rendered 3D kitchen beside its layout controls",
      "caption": ""
    },
    "links": {
      "external": [
        {
          "title": "Build your own kitchen",
          "href": "/build/"
        }
      ]
    },
    "technologies": []
  },
  'web-development': {
    title: 'Web development',
    collection: ['rise', 'nuso', 'kitchen-portfolio'],
  },
  'project-lattice': {
    title: 'Project Lattice', categories: ['Minecraft development'],
    summary: 'A Minecraft Java Edition launcher for macOS with a live 3D world preview built in Rust and wgpu.',
    links: { repository: 'https://github.com/braydenwatt/project-lattice' },
  },
  'max-smp': {
    title: 'Max SMP Season Recap', categories: ['Minecraft development'],
    summary: 'A live example of Statlas using Max SMP world statistics, with server-wide leaderboards and animated player recaps.',
    links: {
      repository: 'https://github.com/statlas-mc/max-smp',
      demo: { title: 'View the Max SMP recap', href: 'https://statlas-mc.github.io/max-smp/' },
    },
  },
  'minecraft-development': {
    title: 'Minecraft development',
    collection: ['project-lattice', 'statlas', 'minecraft-mods'],
  },
  rad: {
    "title": "RAD!",
    "categories": [
      "Design and engineering"
    ],
    "summary": "Our Northwestern DTC team designed a tabletop activity for grades 2–4 with the goal to bring the spark back into students. Children spin to choose art supplies, print a drawing prompt, and use both to make up a story of their own.",
    "dates": {
      "start": "2026-09",
      "end": "2026-12",
      "ongoing": false
    },
    "technologies": [
      "SolidWorks",
      "3D printing",
      "ESP32"
    ],
    "cover": {
      "src": "/assets/portfolio/rad-prototype.jpg",
      "alt": "Random Art Dispenser prototype with a colorful ring of art supplies, a central crank, and a front-mounted thermal printer"
    },
    "links": {
      "demo": {
        "href": "https://docs.google.com/document/d/1yrqklHsZowNlvVKQ7YZ7fhwJLrodBD_wUUZeSI2Cook/edit?usp=sharing",
        "title": "Final Report"
      },
      "external": []
    }
  },
  ecoquest: {
    title: 'EcoQuest',
    summary: 'An iOS app that uses image recognition to verify completion of eco-friendly challenges.',
    dates: { start: '2024-10', end: '2025-10' },
    categories: ['Software'],
    technologies: ['Swift', 'Moondream', 'OpenAI API'],
    sections: [{
      title: 'Verify challenges from photos',
      paragraphs: ['I co-developed the iOS app in Swift and worked on image recognition with Moondream and the OpenAI API to verify completion of eco-friendly challenges.'],
    }],
    links: { repository: 'https://github.com/braydenwatt/EcoQuest' },
  },
  nfr: { title: 'NFR', categories: ['Hardware'] },
  novelis: { title: 'Novelis', categories: ['Hardware'] },
  statlas: {
    "title": "Statlas",
    "categories": [
      "Minecraft development"
    ],
    "summary": "Turns a Minecraft server’s vanilla world statistics into a shareable season recap with leaderboards, awards, and animated stories for each player. The generator processes the world files in your browser and exports a standalone site.",
    "links": {
      "repository": "https://github.com/statlas-mc/statlas",
      "demo": {
        "href": "https://statlas-mc.github.io/statlas/",
        "title": "Try the Statlas generator"
      },
      "external": [
        {
          "title": "See an example",
          "href": "https://statlas-mc.github.io/max-smp/"
        }
      ]
    },
    "technologies": []
  },
  optics: { title: 'Optics', categories: ['Side projects'] },
  'minecraft-mods': {
    "title": "Mods and datapacks",
    "categories": [
      "Minecraft development"
    ],
    "technologies": [],
    "links": {
      "external": [
        {
          "title": "The Ore Exchange",
          "href": "https://github.com/braydenwatt/the-ore-exchange"
        }
      ],
      "external": [
        {
          "title": "Item Track",
          "href": "https://github.com/braydenwatt/item-track"
        }
      ],
      "external": [
        {
          "title": "Team Colors",
          "href": "https://github.com/braydenwatt/team-colors"
        }
      ],
      "external": [
        {
          "title": "aMAZEing datapack",
          "href": "https://github.com/braydenwatt/aMAZEing"
        }
      ]
    }
  },
  'custom-computer-hardware': {
    title: 'Custom computer hardware',
    collection: ['repurposed-macbook', 'custom-gpu-shroud'],
  },
  'custom-gpu-shroud': { title: 'Custom GPU shroud', categories: ['Side projects'] },
  'dtc-project': { title: 'DTC project', categories: ['Side projects'] },
};

export const EXPERIENCES = {
  novelis: {
    organization: 'Novelis',
    kind: 'Internship',
    role: 'Global Research & Development Intern',
    dates: { start: '2025-05', end: '2025-07' },
    description: 'Worked with a team in the Applications Technology Lab to automate spot rivet welding and lanolin dispensing.',
    contributions: [
      'Automated previously manual steps to improve ergonomics, precision, and repeatability.',
      'The automation reduced manufacturing costs by more than $20,000.',
    ],
  },
  trailcast: {
    organization: 'Trailcast',
    kind: 'Internship',
    role: 'Summer Intern',
    dates: { start: '2026-06', end: '2026-08' },
    description: 'Built a voice system with Twilio and ElevenLabs to call businesses for prices they typically share over the phone.',
    contributions: [
      'Iterated a dental-pricing prototype into a consumer tool that requests prices on users’ behalf.',
      'Evaluated other voice platforms and maintained the supporting backend and data tools using Python, SQL, and Git.',
    ],
  },
  'rise-stem': {
    "organization": "RISE STEM",
    "kind": "Community & Leadership",
    "dates": {
      "start": "2023-10",
      "ongoing": true
    },
    "description": "Student-led organization that provides STEM education to underserved youth in partnership with Atlanta schools and organizations. Currently working to expand programming to the Evanston area.",
    "contributions": [
      "Built and maintained the organization’s website.",
      "Organized and taught lessons for summer camps, lessons, and workshops.",
      "Managed grant funding and purchased supplies for projects."
    ],
    "links": {
      "external": [
        {
          "title": "RISE STEM website",
          "href": "https://risestem.org/home"
        }
      ]
    },
    "role": "Co-Founder"
  },
  'science-olympiad': {
    organization: 'Science Olympiad',
    kind: 'Extracurricular',
    role: 'Build Event Lead',
    dates: { start: '2024-01', end: '2026-03' },
    description: 'Led build events and managed the team’s budget, timelines, and teammates.',
    contributions: ['Taught build practices and led team-building exercises.'],
  },
  'formula-racing': {
    "organization": "Northwestern Formula Racing",
    "kind": "Student organization",
    "description": "A student team that designs and builds a race car for the Formula SAE competition.",
    "links": {
      "external": [
        {
          "href": "https://www.northwesternformularacing.com/",
          "title": "Northwestern Formula Racing"
        }
      ]
    },
    "role": "Low Voltage Subteam",
    "dates": {
      "start": "2026-09",
      "end": "",
      "ongoing": false
    },
    "contributions": [
      "Wire Harness",
      "Wire Harness Validation Board"
    ]
  },
  nurc: {
    "organization": "Northwestern University Robotics Club (NURC)",
    "kind": "Student organization",
    "description": "An interdisciplinary club where undergraduates work together on robotics research and design projects.",
    "links": {
      "external": [
        {
          "href": "https://sites.google.com/u.northwestern.edu/nurc/?pli=1&authuser=0",
          "title": "Northwestern Robotics Club"
        }
      ]
    },
    "role": "Maker's Division",
    "dates": {
      "start": "2026-09",
      "end": "",
      "ongoing": true
    },
    "contributions": []
  },
  cooked: {
    "organization": "Cooked at Northwestern",
    "kind": "Student organization",
    "description": "A student organization focused on hands-on cooking and exploring food together.",
    "links": {
      "external": [
        {
          "href": "https://www.instagram.com/cookedatnorthwestern/",
          "title": "Cooked at Northwestern"
        }
      ]
    },
    "role": "Chef Team Exec",
    "dates": {
      "start": "2026-09",
      "end": "",
      "ongoing": true
    },
    "contributions": [
      "Plan and teach cooking lessons for Northwestern students to make cooking more approachable, share new skills, and bring people together over food."
    ]
  },
};

export const PROJECT_MENU = [
  { dish: 'steak-skillet', name: 'Steak', projectId: 'micromouse' },
  { dish: 'margherita', name: 'Pizza', projectId: 'minecraft-development' },
  { dish: 'spaghetti', name: 'Spaghetti', projectId: 'web-development' },
  { dish: 'beef-stew', name: 'Beef stew', projectId: 'custom-computer-hardware' },
  { dish: 'stir-fry', name: 'Stir-fry', projectId: 'rad' },
  { dish: 'shakshuka', name: 'Shakshuka', projectId: 'ecoquest' },
];

export function dishProjectIds(block, projects = PROJECTS) {
  if (!block || !Object.hasOwn(projects, block.projectId)) return [];
  const related = Array.isArray(block.relatedProjectIds) ? block.relatedProjectIds : [];
  return [...new Set([block.projectId, ...related.filter(id => Object.hasOwn(projects, id))])];
}

