const seenKey = 'kitchen-introduction-seen';
const framingDuration = 390;
const stops = [
  ['stove', 'At the stove', 'Choose a dish to learn more about my projects.'],
  ['tickets', 'On the rail', 'The order tickets have info from internships, student organizations, and community work.'],
  ['book', 'In the cookbook', 'Open the recipe book to find all the projects in one place.'],
  ['fridge', 'On the fridge', 'Explore the fridge magnets to learn a little more about me. You can also find a copy of my résumé here.'],
];

function pointAt(stage, target) {
  const frame = stage.getBoundingClientRect();
  const destination = target.getBoundingClientRect();
  return {
    x: (destination.left + destination.width / 2 - frame.left) * stage.clientWidth / frame.width - 4,
    y: (destination.top + destination.height / 2 - frame.top) * stage.clientHeight / frame.height - 2,
  };
}

function ghostCursor(stage, start, { opacity = 0, behindCard = false } = {}) {
  const cursor = document.createElement('span');
  cursor.className = 'kitchen-ghost-cursor';
  cursor.classList.toggle('is-behind-tour-card', behindCard);
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<svg viewBox="0 0 27 33" focusable="false"><path d="M4 2.5 23 18l-9 .7 3.5 8.4-4.8 2-3.6-8.4L4 26Z"/></svg>';
  stage.append(cursor);
  let pose = { ...start, rotation: -10, opacity };
  let cancel = () => {};

  function paint() {
    cursor.style.transform = `translate(${pose.x}px,${pose.y}px) rotate(${pose.rotation}deg)`;
    cursor.style.opacity = pose.opacity;
  }

  function animate(destinationAt, duration, { opacity = 1, rotation = 0, arc = 0 } = {}) {
    cancel();
    const from = pose;
    const started = performance.now();
    return new Promise(resolve => {
      let frame;
      cancel = () => { cancelAnimationFrame(frame); resolve(false); };
      function draw(now) {
        const time = Math.max(0, Math.min(1, (now - started) / duration));
        const progress = time * time * (3 - 2 * time);
        const destination = destinationAt();
        pose = {
          x: from.x + (destination.x - from.x) * progress + Math.sin(Math.PI * progress) * arc,
          y: from.y + (destination.y - from.y) * progress,
          rotation: from.rotation + (rotation - from.rotation) * progress,
          opacity: from.opacity + (opacity - from.opacity) * progress,
        };
        paint();
        if (time < 1) frame = requestAnimationFrame(draw);
        else { cancel = () => {}; resolve(true); }
      }
      frame = requestAnimationFrame(draw);
    });
  }

  return {
    glide(target, duration, options) { return animate(() => pointAt(stage, target), duration, options); },
    comeForward() { cursor.classList.remove('is-behind-tour-card'); },
    fade(duration) {
      const frame = stage.getBoundingClientRect();
      pose = { ...pose, x: frame.left + pose.x * frame.width / stage.clientWidth,
        y: frame.top + pose.y * frame.height / stage.clientHeight };
      document.body.append(cursor);
      cursor.style.position = 'fixed';
      paint();
      const restingPose = pose;
      return animate(() => restingPose, duration, { opacity: 0, rotation: restingPose.rotation });
    },
    remove() { cancel(); cursor.remove(); },
  };
}

export function kitchenOnboarding(stage, reducedMotion, motionControl) {
  const footer = document.querySelector('.kitchen-footer');
  const invite = footer.querySelector('.tour-invite');
  const introduction = footer.querySelector('.kitchen-tour-intro');
  const panel = footer.querySelector('.kitchen-tour');
  const back = panel.querySelector('[data-tour=back]');
  const next = panel.querySelector('[data-tour=next]');
  const input = new AbortController();
  let firstVisit = true;
  try { firstVisit = localStorage.getItem(seenKey) !== 'yes'; } catch { /* The introduction still works without storage. */ }
  let kitchen;
  let preview;
  let demoCursor;
  let tourCursor;
  let fadingTourCursor;
  let tourEntrance;
  let panelEntrance;
  let stageTransition;
  let timer;
  let sequence = [];
  let current = -1;

  function changeTourLayout(change) {
    if (reducedMotion()) {
      stageTransition?.cancel();
      change();
      return;
    }
    // Match the old world-to-screen scale and anchor before easing into the new layout.
    const before = stage.getBoundingClientRect();
    const oldFrame = kitchen.framing();
    const oldScale = before.width / stage.clientWidth;
    stageTransition?.cancel();
    change();
    const after = stage.getBoundingClientRect();
    const newFrame = kitchen.framing(true);
    const scale = oldFrame.pixelsPerUnit * oldScale / newFrame.pixelsPerUnit;
    const x = before.left + oldFrame.x * oldScale - after.left - newFrame.x * scale;
    const y = before.top + oldFrame.y * oldScale - after.top - newFrame.y * scale;
    if (Math.abs(x) < .5 && Math.abs(y) < .5 && Math.abs(scale - 1) < .002) return;
    stageTransition = stage.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, transformOrigin: '0 0' },
      { transform: 'none', transformOrigin: '0 0' },
    ], { duration: framingDuration, easing: 'cubic-bezier(.25,.65,.32,1)' });
  }

  function stopPreview() {
    input.abort();
    preview?.abort();
    if (demoCursor) {
      kitchen?.cue();
      demoCursor.remove();
      demoCursor = undefined;
    }
    clearTimeout(timer);
    introduction.hidden = true;
    invite.hidden = !kitchen || !sequence.length || current >= 0;
  }

  function stopTourPointing(fade = false) {
    clearTimeout(tourEntrance);
    panelEntrance?.cancel();
    fadingTourCursor?.remove();
    fadingTourCursor = undefined;
    const cursor = tourCursor;
    tourCursor = undefined;
    if (!cursor) return;
    if (!fade || reducedMotion()) { cursor.remove(); return; }
    fadingTourCursor = cursor;
    cursor.fade(300).then(() => {
      cursor.remove();
      if (fadingTourCursor === cursor) fadingTourCursor = undefined;
    });
  }

  motionControl.addEventListener('change', () => {
    if (reducedMotion()) {
      stageTransition?.cancel();
      stopTourPointing();
      if (current >= 0) showStep(current);
    }
  });

  function pointDuringTour(target, behindCard = false) {
    if (!target || reducedMotion()) { stopTourPointing(); return; }
    fadingTourCursor?.remove();
    fadingTourCursor = undefined;
    if (!tourCursor) {
      const point = pointAt(stage, behindCard ? panel : target);
      const start = behindCard ? { x: point.x + 16, y: point.y - 12 } : { x: point.x - 62, y: point.y + 39 };
      tourCursor = ghostCursor(stage, start, { opacity: 1, behindCard });
    }
    const cursor = tourCursor;
    cursor.glide(target, behindCard ? 840 : 715, { arc: behindCard ? -45 : -21 })
      .then(arrived => { if (arrived) cursor.comeForward(); });
  }

  if (firstVisit) {
    const watch = { capture: true, passive: true, signal: input.signal };
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(type, stopPreview, watch);
    window.addEventListener('resize', stopPreview, watch);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPreview();
    }, { signal: input.signal });
    motionControl.addEventListener('change', stopPreview, { signal: input.signal });
  }

  function showStep(index, firstStep = false) {
    clearTimeout(tourEntrance);
    panelEntrance?.cancel();
    current = index;
    const [target, title, copy] = sequence[index];
    const project = kitchen.target('stove')?.getAttribute('aria-label');
    panel.querySelector('h2').textContent = title;
    panel.querySelector('p').textContent = target === 'stove' && project
      ? 'Choose a dish to learn more about my projects. This one opens ' + project + '.' : copy;
    back.disabled = index === 0;
    next.textContent = index === sequence.length - 1 ? 'Done' : 'Next';
    function point(behindCard) {
      kitchen.cue(target, { focus: true });
      pointDuringTour(kitchen.target(target), behindCard);
    }
    if (firstStep && !reducedMotion()) {
      kitchen.focusTourStop(target);
      panelEntrance = panel.animate([
        { opacity: 0, translate: '0 7px' }, { opacity: 1, translate: '0 0' },
      ], { duration: 185, easing: 'ease-out' });
      tourEntrance = setTimeout(() => point(true), framingDuration + 24);
    } else point(false);
  }

  function finishTour(restoreFocus = false) {
    if (current < 0) return;
    current = -1;
    stopTourPointing(true);
    kitchen.cue();
    changeTourLayout(() => {
      panel.hidden = true;
      invite.hidden = false;
      kitchen.focusTourStop();
    });
    if (restoreFocus) invite.focus({ preventScroll: true });
  }

  invite.addEventListener('click', () => {
    stopPreview();
    changeTourLayout(() => {
      panel.hidden = false;
      invite.hidden = true;
      showStep(0, true);
    });
    next.focus({ preventScroll: true });
  });
  panel.addEventListener('click', event => {
    switch (event.target.closest('button')?.dataset.tour) {
      case 'back':
        if (current > 0) {
          showStep(current - 1);
          if (back.disabled) next.focus();
        }
        break;
      case 'next':
        if (current + 1 < sequence.length) showStep(current + 1);
        else finishTour(true);
        break;
      case 'skip': finishTour(true); break;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && current >= 0) {
      event.preventDefault();
      finishTour(true);
    }
  });

  function pause(duration, signal) {
    return new Promise(resolve => {
      if (signal.aborted) { resolve(); return; }
      const abort = () => { clearTimeout(timeout); resolve(); };
      const timeout = setTimeout(() => {
        signal.removeEventListener('abort', abort);
        resolve();
      }, duration);
      signal.addEventListener('abort', abort, { once: true });
    });
  }

  async function demonstrate(target, signal) {
    await pause(480, signal);
    if (signal.aborted) return;
    const point = pointAt(stage, target);
    const cursor = ghostCursor(stage, { x: point.x - 86, y: point.y + 70 });
    demoCursor = cursor;
    try {
      if (!await cursor.glide(target, 780, { arc: -12 }) || signal.aborted) return;
      kitchen.cue('stove', { tooltip: true });
      await pause(1450, signal);
      if (signal.aborted) return;
      kitchen.cue();
      invite.hidden = false;
      if (!await cursor.glide(invite, 830, { arc: 44, rotation: 9 }) || signal.aborted) return;
      await pause(380, signal);
      if (!signal.aborted) await cursor.glide(invite, 370, { opacity: 0, rotation: 9 });
    } finally {
      stopPreview();
    }
  }

  return {
    connect(scene, canIntroduce) {
      kitchen = scene;
      sequence = stops.filter(([name]) => kitchen.target(name));
      markSeen();
      if (!firstVisit || input.signal.aborted || !canIntroduce || !sequence.length) {
        stopPreview();
        return;
      }
      const target = kitchen.target('stove');
      if (target && !document.hidden && !reducedMotion() && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        preview = new AbortController();
        demonstrate(target, preview.signal);
      } else {
        introduction.textContent = 'Choose a dish, ticket, or magnet to explore.';
        introduction.hidden = false;
        invite.hidden = false;
        timer = setTimeout(stopPreview, 8500);
      }
    },
    openingCard() {
      stopPreview();
      finishTour();
    },
  };

  function markSeen() {
    if (!firstVisit) return;
    try { localStorage.setItem(seenKey, 'yes'); } catch { /* Storage is optional. */ }
  }
}
