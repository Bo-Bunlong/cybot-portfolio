// Progressive enhancement: no content is hidden while waiting for JavaScript.
// Use the browser's animation and observer APIs instead of a motion dependency.
export function createPageMotion({root = document, media = matchMedia('(prefers-reduced-motion: reduce)'), Observer = globalThis.IntersectionObserver} = {}) {
  const seen = new WeakSet();
  const animations = new Set();
  const selectors = '.section-heading, .about-frame, .focus-strip, .skill-panel, .portfolio-project, .projects-empty, .credential-card, .learning, .education-card, .empty-state, .contact-panel';
  const observer = Observer ? new Observer(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (media.matches || typeof entry.target.animate !== 'function') continue;
      // Stagger adjacent cards very slightly; never delay content for seconds.
      const siblings = [...(entry.target.parentElement?.children || [])];
      const delay = (Math.max(0, siblings.indexOf(entry.target)) % 3) * 65;
      const animation = entry.target.animate([
        {opacity: 0, translate: '0 22px'},
        {opacity: 1, translate: '0 0'}
      ], {duration: 650, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'});
      animations.add(animation);
      animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
    }
  }, {threshold: 0.06}) : null;

  function refresh() {
    if (!observer || media.matches) return;
    for (const element of root.querySelectorAll(selectors)) {
      if (seen.has(element)) continue;
      seen.add(element);
      observer.observe(element);
    }
  }
  function onPreferenceChange() {
    if (media.matches) {
      observer?.disconnect();
      for (const animation of animations) animation.cancel();
      animations.clear();
    } else refresh();
  }
  media.addEventListener('change', onPreferenceChange);
  refresh();
  return {refresh, destroy() {
    observer?.disconnect();
    for (const animation of animations) animation.cancel();
    media.removeEventListener('change', onPreferenceChange);
  }};
}

export function trackNavigation(root = document) {
  const links = [...root.querySelectorAll('#navigation a[href^="#"], .footer-links a[href^="#"]')];
  const sections = [...new Set(links.map(link => root.querySelector(link.getAttribute('href'))).filter(Boolean))];
  let scheduled = false;
  function update() {
    scheduled = false;
    const readingLine = Math.min(180, window.innerHeight * .25);
    // Read layout once per frame; a narrow observer band can miss fast scroll jumps.
    const current = sections.find(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= readingLine && rect.bottom > readingLine;
    });
    for (const link of links) {
      if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  function schedule() {
    if (!scheduled) {scheduled = true; requestAnimationFrame(update);}
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule, {passive: true});
  root.fonts?.ready.then(schedule);
  schedule();
}
