import { PROJECTS } from './projects.js';
import { DEFAULT_DECORATIONS, imageSource, portfolioContent, webLink } from './portfolio-content.js';
import { decorationCanvas, DECORATION_STYLES } from './decoration-art.js';

const text = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const numericDate = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const date = value => /^\d{4}-\d{2}$/.test(value) ? numericDate.format(new Date(value + '-01T00:00:00Z')) : value;

export const projectURL = id => Object.hasOwn(PROJECTS, id)
  ? '/projects/' + encodeURIComponent(id) + '/' : '/?project=' + encodeURIComponent(id);
export const experienceURL = id => '/experience/' + encodeURIComponent(id) + '/';
export const magnetURL = id => '/?magnet=' + encodeURIComponent(id);
export const resumeURL = '/resume/';

export function experienceTitle(record) {
  return record.organization ?? record.title ?? record.kind;
}

export function paperRoute(pathname, search = '', content = portfolioContent()) {
  const path = pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '');
  const query = new URLSearchParams(search);
  const project = !path && query.get('project');
  if (project && Object.hasOwn(content.projects, project)) {
    const record = content.projects[project];
    return { kind: 'project', title: record.title, id: project, record };
  }
  const profile = !path && query.get('magnet');
  if (profile && Object.hasOwn(content.profiles, profile)) {
    const record = content.profiles[profile];
    return { kind: 'magnet', title: record.title, id: profile, record };
  }
  if (path === '/projects') return { kind: 'cookbook', title: content.cookbook.title };
  if (path === '/resume') return { kind: 'resume', title: 'Résumé' };
  if (path === '/experience') return { kind: 'experience-index', title: 'Experience' };
  const match = /^\/(projects|experience)\/([a-z0-9-]+)$/.exec(path);
  if (!match) return null;
  const [, group, id] = match;
  const isProject = group === 'projects';
  if (!isProject && Object.hasOwn(content.categories, id)) {
    const record = content.categories[id];
    return { kind: 'ticket-collection', title: record.title, id, record };
  }
  const records = isProject ? content.projects : content.experiences;
  if (!Object.hasOwn(records, id)) return null;
  const record = records[id];
  return { kind: isProject ? 'project' : 'ticket', title: isProject ? record.title : experienceTitle(record), id, record };
}

function imageMarkup(image, caption = true) {
  const src = imageSource(image.src);
  if (!src) return '';
  return `<figure class="paper-photo"><img src="${text(src)}" alt="${text(image.alt)}" decoding="async">
    ${caption && image.caption ? '<figcaption>' + text(image.caption) + '</figcaption>' : ''}</figure>`;
}

function sourceLinks(links) {
  if (!links) return '';
  const items = [
    ...(links.repository ? [{ title: 'GitHub', href: links.repository }] : []),
    ...(links.demo ? [links.demo] : []), ...(links.external ?? []),
  ].filter(({ href }) => webLink(href));
  return items.length ? `<ul class="paper-links">${items.map(({ title, href }) =>
    `<li><a href="${text(href)}" target="_blank" rel="noopener">${text(title)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>` : '';
}

function projectFacts(record) {
  const dates = record.dates;
  const start = dates?.start ? date(dates.start) : '';
  const end = dates?.end ? date(dates.end) : dates?.ongoing ? 'Present' : '';
  const when = [start, end].filter(Boolean).join(' – ');
  const facts = [['Dates', when], ['Technologies', record.technologies?.join(', ')]]
    .filter(([, value]) => value);
  return facts.length ? `<dl class="paper-facts">${facts.map(([label, value]) =>
    `<div><dt>${text(label)}</dt><dd>${text(value)}</dd></div>`).join('')}</dl>` : '';
}

function projectDetails(record, member = false) {
  const heading = member ? `<h3>${text(record.title)}</h3>`
    : `<h2 id="paper-title" tabindex="-1">${text(record.title)}</h2>`;
  const cover = record.cover ? imageMarkup(record.cover) : '';
  return `<div class="recipe-summary${cover ? ' has-photo' : ''}">
    <header class="recipe-heading">
      ${record.categories?.length ? `<p class="paper-kicker">${text(record.categories.join(' / '))}</p>` : ''}
      ${heading}
    </header>
    ${cover}
    <div class="recipe-copy">
      ${record.summary ? `<p>${text(record.summary)}</p>` : ''}
      ${projectFacts(record)}
      ${sourceLinks(record.links)}
    </div>
  </div>`;
}

function stationLinks(ids, projects) {
  if (!ids.length) return '';
  return `<section class="station-projects">
    <h3>Also at this station</h3>
    <ul>${ids.map(id => `<li><a href="${projectURL(id)}">${text(projects[id].title)}</a></li>`).join('')}</ul>
  </section>`;
}

function projectIndex({ cookbook, projects }) {
  return `<header class="recipe-heading directory-heading"><h2 id="paper-title" tabindex="-1">${text(cookbook.title)}</h2></header>
    <ul class="cookbook-index">${cookbook.entries.filter(({ projectId }) => Object.hasOwn(projects, projectId))
      .map(({ name, projectId }) => `<li><a href="${projectURL(projectId)}">${text(projects[projectId].title)}
        ${name ? `<span>${text(name)}</span>` : ''}</a></li>`).join('')}</ul>`;
}

function projectCollection(record, projects, relatedProjects) {
  const entries = record.collection.filter(id => Object.hasOwn(projects, id));
  return `${projectDetails(record)}
    <div class="project-collection">${entries.map(id =>
      `<section class="collection-entry">${projectDetails(projects[id], true)}</section>`).join('')}</div>
    ${stationLinks(relatedProjects.filter(id => !entries.includes(id)), projects)}`;
}

function resumeCard(resume) {
  return `<header class="recipe-heading resume-heading">
    <h2 id="paper-title" tabindex="-1">Résumé</h2>
    ${resume ? `<div class="resume-actions">
      <button type="button" class="resume-zoom" aria-controls="resume-viewer" aria-pressed="false">Zoom</button>
      <a href="${text(resume)}" target="_blank" rel="noopener">Open PDF <span aria-hidden="true">↗</span></a>
    </div>` : ''}
  </header>${resume ? '<div class="resume-viewer" id="resume-viewer" role="region" aria-label="Résumé PDF"><p role="status">Loading résumé…</p></div>' : '<p>The résumé is unavailable.</p>'}`;
}

function experienceIndex(content) {
  return `<header class="recipe-heading directory-heading"><h2 id="paper-title" tabindex="-1">Experience</h2></header>
    <ul class="ticket-index">${Object.entries(content.categories).map(([id, record]) =>
      `<li><a href="${experienceURL(id)}">${text(record.title)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul>`;
}

function experienceCard(record) {
  return `<header class="recipe-heading directory-heading">
      <p class="paper-kicker">${text(record.organization ? record.kind : 'Order ticket')}</p>
      <h2 id="paper-title" tabindex="-1">${text(experienceTitle(record))}</h2>
      ${record.role ? `<p class="ticket-role">${text(record.role)}</p>` : ''}
    </header><p class="ticket-description">${text(record.description ?? 'Experience details are pending.')}</p>
    ${projectFacts(record)}
    ${record.cover ? imageMarkup(record.cover) : ''}
    ${record.contributions?.length ? `<ul>${record.contributions.map(item => '<li>' + text(item) + '</li>').join('')}</ul>` : ''}
    ${projectNotes(record)}${sourceLinks(record.links)}
    <a class="paper-back" href="/experience/">All experience</a>`;
}

function experienceCollection(record, content) {
  const entries = record.entries.map(id => content.experiences[id]).filter(Boolean);
  return `<header class="receipt-heading"><p class="paper-kicker">Kitchen order</p>
    <h2 id="paper-title" tabindex="-1">${text(record.title)}</h2></header>
    ${entries.map(entry => {
      const { dates } = entry;
      const range = [date(dates?.start), dates?.ongoing ? 'Present' : date(dates?.end)].filter(Boolean).join(' – ');
      return `<section class="receipt-entry${entry.cover?.src ? ' has-image' : ''}">
        <div class="receipt-copy"><h3>${text(experienceTitle(entry))}</h3>
        ${entry.role ? `<p class="receipt-role">${text(entry.role)}</p>` : ''}
        ${range ? `<p class="receipt-date">${text(range)}</p>` : ''}
        ${entry.description ? `<p>${text(entry.description)}</p>` : ''}
        ${entry.contributions?.length ? `<ul>${entry.contributions.map(item => `<li>${text(item)}</li>`).join('')}</ul>` : ''}
        ${sourceLinks(entry.links)}</div>
        ${entry.cover ? imageMarkup(entry.cover) : ''}</section>`;
    }).join('') || '<p class="receipt-empty">No entries yet.</p>'}`;
}

function magnetCard(id, record, decoration) {
  const mark = decoration?.type ?? DEFAULT_DECORATIONS.find(item => item.action === id)?.type;
  const art = imageSource(decoration?.image) || (Object.hasOwn(DECORATION_STYLES, mark)
    ? decorationCanvas(mark, { raisedParts: true }).toDataURL() : '');
  const href = webLink(record.link?.href);
  const inKitchen = /^\/(?:projects|experience|resume)(?:\/|$)|^\/\?(?:magnet|project)=/.test(href);
  return `<header class="magnet-heading">
    ${art ? `<img class="magnet-imprint" src="${text(art)}" alt="">` : ''}
    <div><h2 id="paper-title" tabindex="-1">${text(record.title)}</h2>
    ${record.subtitle ? `<p class="magnet-subtitle">${text(record.subtitle)}</p>` : ''}</div></header>
    ${record.description ? `<p class="magnet-description">${text(record.description)}</p>` : ''}
    ${record.cover ? imageMarkup(record.cover) : ''}
    ${href ? `<a class="magnet-link" href="${text(href)}"${inKitchen ? '' : ' target="_blank" rel="noopener noreferrer"'}>${text(record.link.title)} <span aria-hidden="true">${inKitchen ? '→' : '↗'}</span></a>` : ''}`;
}

export function renderPaper(route, { fromCookbook = false, content = portfolioContent(), decoration, relatedProjects = [], resume } = {}) {
  const body = route.kind === 'project' ? (route.record.collection ? projectCollection(route.record, content.projects, relatedProjects)
    : projectDetails(route.record) + stationLinks(relatedProjects, content.projects))
    : route.kind === 'cookbook' ? projectIndex(content) : route.kind === 'resume' ? resumeCard(resume)
    : route.kind === 'ticket-collection' ? experienceCollection(route.record, content)
      : route.kind === 'ticket' ? experienceCard(route.record)
        : route.kind === 'magnet' ? magnetCard(route.id, route.record, decoration) : experienceIndex(content);
  const back = fromCookbook && route.kind === 'project'
    ? `<button class="paper-previous" type="button" data-paper-back="cookbook">← Back to ${text(content.cookbook.title)}</button>` : '';
  return `<button class="paper-close" type="button" aria-label="Return to kitchen" title="Return to kitchen">×</button>
    <article class="paper-content">${back}${body}</article>`;
}
