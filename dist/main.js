import { paperRoute, renderPaper, resumeURL } from './portfolio-page.js';
import { readAppliedLayout, readDraftLayout } from './kitchen-layout.js?v=food-polish';
import { fridgeDecorations, imageSource, portfolioContent, resumeDestination, webLink } from './portfolio-content.js';
import { dishProjectIds } from './projects.js';
import { kitchenAppearance, paintKitchenAppearance } from './kitchen-appearance.js';
import { kitchenOnboarding } from './onboarding.js?v=fridge-magnet-guard';

const stage = document.querySelector('.workstation');
const paper = document.querySelector('#kitchen-paper');
const title = document.querySelector('#kitchen-title');
const motionControl = document.querySelector('#reduce-motion');
const params = new URLSearchParams(location.search);
const editorPreview = params.get('editorPreview') === '1' && window.parent !== window
  && document.referrer && new URL(document.referrer).origin === location.origin
  && new URL(document.referrer).pathname === '/editor/';
const preview = editorPreview ? window.parent.kitchenEditorPreview?.() : null;
const onboarding = preview ? { openingCard() {}, connect() {} } : kitchenOnboarding(stage, reducedMotion, motionControl);
const kitchenURL = preview ? '/?layout=draft&editorPreview=1'
  : params.get('layout') === 'draft' ? '/?layout=draft' : '/';
let layout = preview?.layout ?? (params.get('layout') === 'draft' ? readDraftLayout() : readAppliedLayout());
let appearance = kitchenAppearance(layout.appearance);
if (!appearance.entranceEnabled || reducedMotion()) document.documentElement.classList.remove('sign-entrance-pending');
paintKitchenAppearance(document.body, appearance);
let content = portfolioContent(layout);
if (params.get('layout') !== 'draft') {
  window.addEventListener('storage', event => {
    if (event.key === 'kitchen-layout-applied-v1' && event.newValue !== event.oldValue) location.reload();
  });
}
let resume = resumeDestination(content.links.resume);
const launchers = new Map();
let opener;
let lifted;
let flight;
let revision = 0;
let resumeLoad;
let projectId;
let kitchen;
let pendingEntrance;
let signEntrance;
const sign = document.querySelector('.kitchen-sign');

function animateSign(settings) {
  signEntrance?.cancel();
  if (!settings.entranceEnabled || reducedMotion() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  signEntrance = sign.animate([
    { opacity: 0, transform: 'translateY(10px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], { duration: settings.entranceDuration, easing: 'cubic-bezier(.2,.75,.25,1)' });
}

function replayEntrance(settings) {
  kitchen.replayEntrance(settings);
  animateSign(settings);
}

motionControl.addEventListener('change', () => {
  if (reducedMotion()) signEntrance?.cancel();
});
let previewEditing = false;
let previewSelection;
function setPreviewSceneMode({ editing, selected }) {
  previewEditing = editing;
  previewSelection = selected;
  stage.style.cursor = editing ? 'crosshair' : '';
  kitchen?.highlightBlock(editing ? selected : null);
}

function renderContacts() {
  const email = /^[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(content.links.email) ? 'mailto:' + content.links.email : '';
  const contacts = [
    ['Résumé', resume && resumeURL, 'M5 2h7l3 3v11H5z M12 2v4h3 M7.5 9h5 M7.5 12h5'],
    ['GitHub', webLink(content.links.github), 'M5 15v-3.2a4.5 4.5 0 0 1-1.3-3.3c0-.8.3-1.5.7-2.1L4 3.5l3.1 1A8 8 0 0 1 9 4.3c.7 0 1.3.1 1.9.2l3.1-1-.4 2.9c.4.6.7 1.3.7 2.1 0 1.3-.4 2.5-1.3 3.3V15 M5 13.4c-1.7.5-2.7-.4-3.1-1.5'],
    ['LinkedIn', webLink(content.links.linkedin), 'M3 3h12v12H3z M6 8v4.6 M6 5.8v.2 M8.8 12.6V8m0 1.7c0-2 3.2-2.5 3.2 0v2.9'],
    ['Email', email, 'M2.5 4.5h13v9h-13z M3 5l6 4.6L15 5'],
  ];
  const links = document.querySelector('.contact-links');
  links.replaceChildren();
  for (const [name, href, icon] of contacts) {
    if (!href) continue;
    const link = document.createElement('a');
    link.href = href;
    if (name === 'GitHub' || name === 'LinkedIn') { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    link.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true"><path d="${icon}"/></svg>${name}`;
    links.append(link);
  }
}

renderContacts();

function reducedMotion() {
  if (document.documentElement.dataset.reduceMotion !== undefined) return motionControl.checked;
  try {
    const saved = localStorage.getItem('kitchen-reduce-motion');
    if (saved === 'on' || saved === 'off') return saved === 'on';
  } catch { /* The operating system setting is still available. */ }
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function startPose(anchor, lift = false) {
  const destination = paper.getBoundingClientRect();
  if (!anchor) return 'translateY(.9rem) scale(.97) rotate(-1deg)';
  const origin = anchor.getBoundingClientRect();
  const x = origin.left + origin.width / 2 - (destination.left + destination.width / 2);
  const y = origin.top + origin.height / 2 - (destination.top + destination.height / 2);
  return lift ? `perspective(760px) translate(${x}px, ${y}px) rotate(-10deg) rotateX(19deg) scale(.1)`
    : `translate(${x}px, ${y}px) rotate(-7deg) scale(.19)`;
}

function setLifted(button) {
  if (button === lifted) return;
  lifted?.dispatchEvent(new CustomEvent('kitchen-lift', { detail: false }));
  lifted = button;
  lifted?.dispatchEvent(new CustomEvent('kitchen-lift', { detail: true }));
}

function magnetPose(anchor) {
  const mark = paper.querySelector('.magnet-imprint');
  if (paper.dataset.kind !== 'magnet' || !anchor || !mark) return null;
  const origin = anchor.getBoundingClientRect();
  const icon = mark.getBoundingClientRect();
  const dialog = paper.getBoundingClientRect();
  const x = origin.left + origin.width / 2 - icon.left - icon.width / 2;
  const y = origin.top + origin.height / 2 - icon.top - icon.height / 2;
  const scale = Math.min(.65, origin.width * .58 / icon.width);
  paper.style.transformOrigin = `${icon.left + icon.width / 2 - dialog.left}px ${icon.top + icon.height / 2 - dialog.top}px`;
  return {
    opacity: .97,
    transform: `translate(${x}px, ${y}px) rotate(-10deg) scale(${scale})`,
    clipPath: `inset(${Math.max(0, icon.top - dialog.top - 3)}px ${Math.max(0, dialog.right - icon.right - 3)}px ${Math.max(0, dialog.bottom - icon.bottom - 3)}px ${Math.max(0, icon.left - dialog.left - 3)}px round 3px)`,
  };
}

const routeKey = route => route.kind + '/' + (route.id ?? '');

function stationProjects(id, dishId) {
  const projects = block => dishProjectIds(block, content.projects);
  const station = layout.blocks.find(block => block.id === dishId && projects(block).includes(id))
    ?? layout.blocks.find(block => projects(block).includes(id));
  return projects(station).filter(projectId => projectId !== id);
}

function openPaper(route, anchor, { refresh = false, editing = false } = {}) {
  onboarding.openingCard();
  revision++;
  flight?.cancel();
  resumeLoad?.abort();
  const wasOpen = paper.open;
  const scroll = refresh ? paper.querySelector('.paper-content')?.scrollTop : undefined;
  const source = anchor ?? launchers.get(routeKey(route));
  if (!wasOpen) opener = source;
  const physical = source?.hasAttribute('data-lift') ? source : undefined;
  setLifted(physical);
  projectId = route.kind === 'project' ? route.id : undefined;
  kitchen?.presentProject(projectId);
  kitchen?.presentCookbook(route.kind === 'cookbook' || history.state?.fromCookbook === true, source);
  paper.dataset.kind = route.kind;
  paper.classList.toggle('is-collection', Boolean(route.record?.collection));
  paper.style.transformOrigin = '';
  paper.innerHTML = renderPaper(route, { fromCookbook: history.state?.fromCookbook, content,
    decoration: physical?.kitchenDecoration, resume,
    relatedProjects: route.kind === 'project' ? stationProjects(route.id, source?.dataset.dish ?? (preview ? new URLSearchParams(location.search).get('dish') : undefined)) : [],
  });
  if (!wasOpen) paper.showModal();
  const viewer = paper.querySelector('.resume-viewer');
  if (viewer) {
    resumeLoad = new AbortController();
    const { signal } = resumeLoad;
    import('./resume-viewer.js')
      .then(({ renderResumePdf }) => renderResumePdf(viewer, resume, signal))
      .catch(() => {
        if (!signal.aborted) viewer.querySelector('[role="status"]').textContent = 'Use Open PDF to view the résumé.';
      });
  }
  paper.querySelector('.paper-content').scrollTop = scroll ?? history.state?.paperScroll ?? 0;
  if (!editing) paper.querySelector('#paper-title').focus({ preventScroll: true });
  document.title = route.title + ' — The Kitchen';
  if (!editing && !reducedMotion()) {
    const start = magnetPose(physical) ?? {
      opacity: physical ? .75 : 0,
      transform: physical || !wasOpen ? startPose(source, Boolean(physical)) : 'translateY(.38rem)',
    };
    flight = paper.animate([
      start,
      { opacity: 1, transform: 'none', ...(start.clipPath ? { clipPath: 'inset(0 0 0 0 round 3px)' } : {}) },
    ], { duration: physical ? 405 : wasOpen ? 155 : 345, easing: 'cubic-bezier(.18,.72,.24,1)' });
  }
}

function closePaper() {
  if (!paper.open) return;
  const current = ++revision;
  const visual = getComputedStyle(paper);
  const departure = { opacity: visual.opacity, transform: visual.transform, clipPath: visual.clipPath };
  flight?.cancel();
  function finish() {
    if (revision !== current) return;
    resumeLoad?.abort();
    projectId = undefined;
    kitchen?.presentProject();
    kitchen?.presentCookbook(false);
    paper.close();
    paper.replaceChildren();
    setLifted(undefined);
    document.title = 'Brayden Watt — The Kitchen';
    (opener?.isConnected ? opener : title).focus({ preventScroll: true });
    opener = null;
  }
  if (reducedMotion()) { finish(); return; }
  const destination = magnetPose(lifted);
  if (destination && departure.clipPath === 'none') departure.clipPath = 'inset(0 0 0 0 round 3px)';
  flight = paper.animate([departure, { ...destination,
    opacity: 0, transform: destination?.transform ?? startPose(lifted ?? opener, Boolean(lifted)),
  }], { duration: 175, easing: 'ease-in' });
  flight.finished.then(finish, () => {});
}

function reportPreviewRoute(route) {
  if (!preview) return;
  const target = route ? { kind: route.kind, id: route.id } : { kind: 'kitchen' };
  parent.postMessage({ type: 'kitchen-preview-route', route: target }, location.origin);
}

function sync(anchor) {
  const route = paperRoute(location.pathname, location.search, content);
  reportPreviewRoute(route);
  if (route) openPaper(route, anchor);
  else closePaper();
}

function returnToKitchen() {
  const depth = history.state?.paperDepth;
  if (depth > 0) history.go(-depth);
  else {
    history.replaceState(null, '', kitchenURL);
    sync();
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin) return;
  const route = paperRoute(url.pathname, url.search, content);
  if (!route) return;

  event.preventDefault();
  if (params.get('layout') === 'draft') url.searchParams.set('layout', 'draft');
  if (preview) url.searchParams.set('editorPreview', '1');
  const path = url.pathname + url.search;
  if (path === location.pathname + location.search) return;
  if (paper.open) history.replaceState({ ...history.state, paperScroll: paper.querySelector('.paper-content').scrollTop }, '');
  else launchers.set(routeKey(route), link);
  const fromCookbook = paper.open && paper.dataset.kind === 'cookbook' && route.kind === 'project';
  history.pushState({ paperDepth: (history.state?.paperDepth ?? 0) + 1, fromCookbook }, '', path);
  sync(link);
});

paper.addEventListener('click', event => {
  if (event.target.closest('[data-paper-back="cookbook"]')) {
    history.back();
    return;
  }
  if (event.target === paper || event.target.closest('.paper-close')) {
    returnToKitchen();
    return;
  }
  const zoom = event.target.closest('.resume-zoom');
  if (zoom) {
    const viewer = paper.querySelector('.resume-viewer');
    const zoomed = viewer.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(zoomed));
    viewer.tabIndex = zoomed ? 0 : -1;
    if (!zoomed) viewer.scrollLeft = 0;
    return;
  }

});
paper.addEventListener('cancel', event => { event.preventDefault(); returnToKitchen(); });
window.addEventListener('popstate', () => sync());

function showEditorPreview({ href, links, layout: next, editing, selected }) {
  setPreviewSceneMode({ editing, selected });
  if (next !== layout) {
    const nextAppearance = kitchenAppearance(next.appearance);
    if (JSON.stringify(nextAppearance) !== JSON.stringify(appearance)) {
      appearance = nextAppearance;
      paintKitchenAppearance(document.body, appearance);
      kitchen?.setAppearance(appearance);
    }
    layout = next;
    content = portfolioContent(layout);
    resume = resumeDestination(content.links.resume);
    renderContacts();
  }
  const url = new URL(href, location.origin);
  if (url.origin !== location.origin) return;
  const route = paperRoute(url.pathname, url.search, content);
  url.searchParams.set('layout', 'draft');
  url.searchParams.set('editorPreview', '1');
  const refresh = paper.open && location.pathname + location.search === url.pathname + url.search;
  history.replaceState(null, '', url);
  document.querySelector('.kitchen-tools').open = links;
  reportPreviewRoute(route);
  if (route) openPaper(route, undefined, { refresh, editing: true });
  else closePaper();
}

if (preview) {
  showEditorPreview(preview);
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent) return;
    if (event.data?.type === 'kitchen-editor-preview') showEditorPreview(event.data);
    else if (event.data?.type === 'kitchen-editor-entrance') {
      if (kitchen) replayEntrance(event.data.settings);
      else pendingEntrance = event.data.settings;
    }
    else if (event.data?.type === 'kitchen-editor-scene-mode') setPreviewSceneMode(event.data);
  });
  function sendSceneHit(event) {
    const hit = kitchen.editorHit(event);
    parent.postMessage({ type: 'kitchen-preview-pick', hit }, location.origin);
  }

  stage.addEventListener('click', event => {
    if (!previewEditing || !kitchen) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    sendSceneHit(event);
  }, true);
  stage.addEventListener('dragover', event => {
    if (!previewEditing || !kitchen || !event.dataTransfer.types.includes('application/x-kitchen-asset')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  stage.addEventListener('drop', event => {
    if (!previewEditing || !kitchen || !event.dataTransfer.getData('application/x-kitchen-asset')) return;
    event.preventDefault();
    sendSceneHit(event);
  });
  document.addEventListener('keydown', event => {
    if (!previewEditing || event.target.matches?.('input, textarea, select, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    const history = (event.metaKey || event.ctrlKey) && key === 'z';
    if (!history && (event.metaKey || event.ctrlKey || event.altKey ||
      !['escape', 'g', 'r', 'd', 'delete', 'backspace'].includes(key))) return;
    event.preventDefault();
    parent.postMessage({ type: 'kitchen-preview-key', key: event.key,
      ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey }, location.origin);
  });
} else sync();

async function waitForHomepageAssets() {
  if (preview || paper.open || location.pathname !== '/') return;
  const images = new Set(layout.blocks.filter(block => block.type === 'fridge')
    .flatMap(block => fridgeDecorations(block).map(item => imageSource(item.image))).filter(Boolean));
  const artwork = [...images].map(async src => {
    const photo = new Image();
    if (src.startsWith('http')) photo.crossOrigin = 'anonymous';
    photo.src = src;
    try { await photo.decode(); } catch { /* The model can render its fallback artwork. */ }
  });
  const page = document.readyState === 'complete' ? Promise.resolve()
    : new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
  await Promise.all([page.then(() => document.fonts.ready), ...artwork]);
}

Promise.all([import('./diorama.js?v=cookbook-color'), waitForHomepageAssets()])
  .then(async ([{ mountKitchen }]) => {
    if (!preview && !paper.open && location.pathname === '/' && appearance.entranceEnabled && !reducedMotion()) {
      await new Promise(resolve => setTimeout(resolve, 750));
    }
    const entrance = !preview && !paper.open && location.pathname === '/';
    const waitingForScene = document.documentElement.classList.contains('sign-entrance-pending')
      && getComputedStyle(sign).opacity === '0';
    kitchen = mountKitchen(stage, motionControl, { layout, content, resume, appearance, entrance });
    document.documentElement.classList.remove('sign-entrance-pending');
    if (pendingEntrance) replayEntrance(pendingEntrance);
    else if (entrance && waitingForScene) animateSign(appearance);
    if (previewEditing) kitchen.highlightBlock(previewSelection);
    kitchen.presentProject(projectId);
    kitchen.presentCookbook(paper.open && (paper.dataset.kind === 'cookbook' || history.state?.fromCookbook === true), opener);
    onboarding.connect(kitchen, !paper.open);
  })
  .catch(error => {
    document.documentElement.classList.remove('sign-entrance-pending');
    console.warn('Kitchen scene could not start', error);
    stage.querySelector('.scene-fallback').hidden = false;
    stage.classList.add('fallback');
  });
