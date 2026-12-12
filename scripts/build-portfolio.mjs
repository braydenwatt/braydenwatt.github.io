import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { EXPERIENCES, PROJECTS } from '../dist/projects.js';
import { experienceURL, paperRoute, projectURL, resumeURL } from '../dist/portfolio-page.js';
import { portfolioContent } from '../dist/portfolio-content.js';

const kitchen = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const paths = ['/projects/', '/experience/', resumeURL,
  ...Object.keys(PROJECTS).map(projectURL), ...Object.keys(EXPERIENCES).map(experienceURL),
  ...Object.keys(portfolioContent().categories).map(experienceURL)];

for (const path of paths) {
  const title = paperRoute(path).title.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const folder = new URL('../dist' + path, import.meta.url);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder),
    kitchen.replace(/<title>.*?<\/title>/, '<title>' + title + ' — The Kitchen</title>'));
}
