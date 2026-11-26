import {safeURL,visibleEntries} from './content.js';

// Keep optional Site and image handling separate from project claims/content.
export function projectPresentation(entry) {
  const url = safeURL(entry.resolvedAsset || '');
  const imageType = ['image/png','image/jpeg','image/webp'].includes(entry.attachment_type);
  const imagePath = /\.(png|jpe?g|webp)(?:[?#]|$)/i.test(url);
  const site = safeURL(entry.links?.site || '');
  return {image: url && (imageType || imagePath) ? url : '', site: site.startsWith('https://') ? site : ''};
}

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

// Shared decorative frame for the empty state and every future project card.
const projectFrame = (tag, className) => {
  const frame = element(tag, `project-frame cut-frame ${className}`);
  const accent = element('span', 'project-frame-accent');
  accent.setAttribute('aria-hidden', 'true');
  frame.append(accent);
  return frame;
};

export function renderProjects(target, entries, openDetails) {
  target.replaceChildren();
  const published = visibleEntries(entries).filter(entry => entry.section === 'projects');
  target.classList.toggle('projects-is-empty', published.length === 0);
  if (!published.length) {
    const empty = projectFrame('div','projects-empty');
    const symbol = element('span','projects-empty-symbol');
    symbol.setAttribute('aria-hidden','true');
    empty.append(symbol, element('h3',null,'No projects published yet.'),
      element('p',null,'Future entries will document what I built, what I tested and what I learned.'));
    target.append(empty);
    return;
  }
  for (const entry of published) {
    const {image,site} = projectPresentation(entry);
    const card = projectFrame('article','portfolio-project');
    card.append(element('h3','project-title',entry.title));
    if (entry.category) card.append(element('p','project-domain',entry.category));
    card.append(element('p','project-summary',entry.summary || 'Open Details to explore this project.'));
    if (entry.technologies) card.append(element('p','project-technologies',entry.technologies));
    const media = element('div','project-media');
    const placeholder = element('span','project-image-placeholder','No preview image');
    media.append(placeholder);
    if (image) {
      const img = element('img');
      img.src = image;
      img.alt = `Preview of ${entry.title}`;
      img.width = 560; img.height = 350; img.loading = 'lazy';
      img.addEventListener('load', () => { placeholder.hidden = true; });
      img.addEventListener('error', () => { img.remove(); placeholder.hidden = false; });
      media.append(img);
    }
    card.append(media);
    const actions = element('div','project-actions');
    const details = element('button','project-details-link','Details');
    details.type = 'button';
    details.setAttribute('aria-label', `Details about ${entry.title}`);
    details.addEventListener('click',()=>openDetails(entry));
    actions.append(details);
    if (site) {
      const siteLink = element('a','project-site-link','Site');
      siteLink.href = site; siteLink.target = '_blank'; siteLink.rel = 'noopener noreferrer';
      siteLink.setAttribute('aria-label', `Visit ${entry.title} site (opens in a new tab)`);
      actions.append(siteLink);
    } else {
      const unavailable = element('span','project-site-link site-unavailable','No live site');
      actions.append(unavailable);
    }
    card.append(actions);
    target.append(card);
  }
}
