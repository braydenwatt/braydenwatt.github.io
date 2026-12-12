const image = (file, alt, caption) => ({ src: '/assets/portfolio/' + file, alt, caption });

export const PROJECTS = {
  micromouse: {
    title: 'Micromouse',
    summary: 'A palm-sized robot designed to navigate a competition maze, with a custom PCB and closed-loop motion control.',
    dates: { start: '2026-07', ongoing: true },
    categories: ['Hardware', 'Robotics'],
    technologies: ['STM32', 'EasyEDA', 'Onshape', 'C++'],
    cover: image('micromouse.jpg', 'Assembled Micromouse robot with its wheels, battery, and custom PCB', 'The assembled robot with its 2S LiPo and both drive wheels installed.'),
    gallery: [
      image('micromouse-sensors.jpg', 'Micromouse PCB, time-of-flight sensors, and motor wiring on the bench', 'The custom PCB and the four time-of-flight sensors on the bench.'),
      image('micromouse-motors.jpg', 'The two drive motors mounted to the Micromouse PCB', 'Encoder-equipped motors in brackets bolted to the PCB.'),
      image('micromouse-maze.jpg', 'Onshape model of a four-by-four maze with removable walls', 'The modular 4 × 4 practice maze, drawn at competition scale.'),
    ],
    sections: [
      {
        title: 'Build a robot that can turn reliably',
        paragraphs: [
          'A Micromouse competition maze has 16 × 16 cells. I started with a smaller problem: getting the robot to move straight and make repeatable right-angle turns. Precise movement gives the maze solver a reliable way to execute its decisions.',
          'I designed a custom PCB around an STM32G491 with four VL53L1X time-of-flight sensors, an MPU-6500 IMU, and two encoder-equipped motors driven by a DRV8833C. I chose the leaded motor driver package so I could assemble it by hand.',
        ],
        media: [0, 1],
      },
      {
        title: 'Measure the turn after the robot stops',
        paragraphs: [
          'The firmware uses quadrature encoder counts to synchronize the motors. For turns, it calibrates gyro bias before a run and integrates the Z-axis angular rate. The V2.5 controller combines angular-rate PI control, feedforward, predictive braking, and a PWM slew limit.',
          'The build log records a 90° turn in about 400 ms with about 0.5° measured error. Two autonomous square runs finished 0.5° and 1.5° off their starting headings. Those tests measure heading repeatability. Maze navigation is still in development.',
        ],
      },
      {
        title: 'Give the next test a repeatable setup',
        paragraphs: [
          'I designed a 4 × 4 practice maze in Onshape with interchangeable walls and posts on a 180 mm grid. The next steps are to fit-test the maze, calibrate the wall sensors, and move from motion tests to wall centering and maze mapping.',
        ],
        media: [2],
      },
    ],
    links: {
      repository: 'https://github.com/braydenwatt/micromouse',
      external: [{ title: 'Build log', href: 'https://github.com/braydenwatt/micromouse/blob/main/docs/build-log.md' }],
    },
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
    title: 'MacBook server',
    summary: 'A custom split enclosure for a MacBook Pro A1990 home server conversion.',
    dates: { start: '2026-12', ongoing: true },
    categories: ['Hardware', 'CAD'],
    technologies: ['CAD', '3D printing'],
    cover: image('a1990-enclosure.jpg', 'CAD rendering of the split enclosure for the MacBook logic board', 'CAD view of the split enclosure with vents in both lid halves.'),
    links: { repository: 'https://github.com/braydenwatt/a1990-enclosure' },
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
    title: 'NUSO website', categories: ['Web development'],
    summary: 'The website for Northwestern University Science Olympiad gives teams one place to find invitational dates, event information, and campus maps. It also features past tournaments and ways to volunteer.',
    cover: image('nuso-website.jpg', 'Northwestern University Science Olympiad homepage'),
    links: { demo: { title: 'Visit the NUSO website', href: 'https://nuscioly.com/' } },
  },
  'kitchen-portfolio': {
    title: 'Kitchen portfolio and editor', categories: ['Web development'],
    summary: 'An interactive 3D kitchen that doubles as my portfolio. I built a local editor that uses the same renderer as the published site, so I can place equipment in the live scene and preview changes to projects, tickets, and profile cards at desktop and phone sizes.',
    cover: image('kitchen-editor.jpg', 'The Kitchen editor with the rendered 3D kitchen beside its layout controls'),
    links: { external: [{ title: 'Try the public kitchen builder', href: '/build/' }] },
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
    title: 'RAD! Random Art Dispenser', categories: ['Design and engineering'],
    summary: 'Our Northwestern Design Thinking and Communication team built a tabletop activity for grades 2–4. Children spin to choose art supplies, print a drawing prompt, and use both to make up a story of their own.',
    dates: { end: '2026-12' },
    technologies: ['SolidWorks', '3D printing', 'ESP32', 'Thermal printer'],
    cover: image('rad-prototype.jpg', 'Random Art Dispenser prototype with a colorful ring of art supplies, a central crank, and a front-mounted thermal printer'),
    sections: [
      {
        title: 'Choose supplies and print a prompt',
        paragraphs: [
          'Turning the crank sends two balls around the covered tray. Each ball points to a group of supplies, and the student picks one of the two groups. A push button triggers the ESP32-controlled thermal printer, which draws from 100 built-in prompts. Teachers can customize the prompts through a webpage on the dispenser’s local Wi-Fi network.',
        ],
      },
      {
        title: 'Refine the design after classroom testing',
        paragraphs: [
          'Students made 14 drawings during a classroom trial with an early mockup. Their requests for more colors led us to broaden the supply choices. We also added a transparent cover after vigorous spins occasionally sent balls out of the tray.',
        ],
      },
    ],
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
    title: 'Statlas', categories: ['Minecraft development'],
    summary: 'Turns a Minecraft server’s vanilla world statistics into a shareable season recap with leaderboards, awards, and animated stories for each player. The generator processes the world files in your browser and exports a standalone site.',
    links: {
      repository: 'https://github.com/statlas-mc/statlas',
      demo: { title: 'Try the Statlas generator', href: 'https://statlas-mc.github.io/statlas/' },
      external: [{ title: 'See the Max SMP recap', href: 'https://statlas-mc.github.io/max-smp/' }],
    },
  },
  optics: { title: 'Optics', categories: ['Side projects'] },
  'minecraft-mods': {
    title: 'Mods and datapacks', categories: ['Minecraft development'], technologies: ['Minecraft'],
    links: { external: [{ title: 'aMAZEing datapack', href: 'https://github.com/braydenwatt/aMAZEing' }] },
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
    organization: 'RISE STEM',
    kind: 'Community & Leadership',
    dates: { start: '2023-10', ongoing: true },
    description: 'Worked with a student-led organization that provides STEM education to underserved youth in partnership with Agape Community Center and LaAmistad.',
    contributions: [
      'Built and maintained the organization’s website.',
      'Managed grant funding and purchased supplies for projects.',
    ],
    links: { external: [{ title: 'RISE STEM website', href: 'https://risestem.org/home' }] },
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
    organization: 'Northwestern Formula Racing',
    kind: 'Student organization',
    description: 'A student team that designs and builds a race car for the Formula SAE competition.',
    links: { external: [{ title: 'Northwestern Formula Racing', href: 'https://design.northwestern.edu/about/student-groups.html' }] },
  },
  nurc: {
    organization: 'Northwestern University Robotics Club (NURC)',
    kind: 'Student organization',
    description: 'An interdisciplinary club where undergraduates work together on robotics research and design projects.',
    links: { external: [{ title: 'Northwestern Robotics Club', href: 'https://planitpurple.northwestern.edu/calendar/3894' }] },
  },
  cooked: {
    organization: 'Cooked at Northwestern',
    kind: 'Student organization',
    description: 'A student organization focused on hands-on cooking and exploring food together.',
    links: { external: [{ title: 'Cooked at Northwestern', href: 'https://catsoncampus.northwestern.edu/club_signup?group_type=25437&view=all' }] },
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

