import { getDocument, GlobalWorkerOptions, TextLayer } from './vendor/pdfjs/pdf.min.mjs';
import { webLink } from './portfolio-content.js';

GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

async function addLinks(page, frame, viewport) {
  for (const note of await page.getAnnotations({ intent: 'display' })) {
    if (note.subtype !== 'Link' || !note.rect) continue;
    const href = webLink(note.url) || (/^mailto:[^\s]+$/i.test(note.url) ? note.url : '');
    if (!href) continue;
    const [a, b] = viewport.convertToViewportPoint(note.rect[0], note.rect[1]);
    const [c, d] = viewport.convertToViewportPoint(note.rect[2], note.rect[3]);
    const link = document.createElement('a');
    link.className = 'resume-pdf-link';
    link.href = href;
    link.setAttribute('aria-label', note.title || href.replace(/^https?:\/\/|^mailto:/i, ''));
    if (!href.startsWith('mailto:')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.style.left = Math.min(a, c) / viewport.width * 100 + '%';
    link.style.top = Math.min(b, d) / viewport.height * 100 + '%';
    link.style.width = Math.abs(c - a) / viewport.width * 100 + '%';
    link.style.height = Math.abs(d - b) / viewport.height * 100 + '%';
    frame.append(link);
  }
}

export async function renderResumePdf(viewer, url, signal) {
  if (signal.aborted) return;
  const load = getDocument({ url, enableXfa: false, useWasm: false, stopAtErrors: true });
  const pages = [];
  let rendering;
  const observer = new ResizeObserver(() => {
    for (const page of pages) page.fitText();
  });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    rendering?.cancel();
    for (const page of pages) page.text.cancel();
    load.destroy().catch(() => {});
  }, { once: true });

  try {
    const pdf = await load.promise;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      if (signal.aborted) return;
      const native = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(2, 1440 / native.width) });
      const frame = document.createElement('section');
      frame.className = 'resume-pdf-page';
      frame.setAttribute('aria-label', 'Résumé page ' + number);
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.setAttribute('aria-hidden', 'true');
      frame.append(canvas);
      rendering = page.render({ canvas, viewport, background: '#fff' });
      await rendering.promise;
      if (signal.aborted) return;
      if (number === 1) viewer.replaceChildren();
      viewer.append(frame);

      const layer = document.createElement('div');
      layer.className = 'resume-pdf-text';
      frame.append(layer);
      const fit = () => {
        const scale = frame.clientWidth / native.width;
        layer.style.setProperty('--total-scale-factor', scale * page.userUnit);
        return page.getViewport({ scale });
      };
      const text = new TextLayer({ textContentSource: page.streamTextContent(), container: layer, viewport: fit() });
      pages.push({ text, fitText: () => text.update({ viewport: fit() }) });
      await text.render();
      await addLinks(page, frame, native);
      if (!signal.aborted) observer.observe(frame);
    }
  } catch {
    if (signal.aborted) return;
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    message.textContent = 'Use Open PDF to view the résumé.';
    viewer.replaceChildren(message);
  }
}
