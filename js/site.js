import {createPageMotion,trackNavigation} from './motion.js';
import {renderCertificates,createCertificateViewer} from './certificates.js';
import {renderProjects} from './projects.js';
import {safeURL,visibleEntries} from './content.js';
import {configured,listEntries,attachmentURL} from './api.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
function link(text,url,cls='text-link'){const n=el('a',text,cls);n.href=safeURL(url)||'#';if(n.href.startsWith('https:')||url.endsWith('.pdf')){n.target='_blank';n.rel='noopener noreferrer';}return n;}
function empty(target,title,description,symbol){const box=el('div',null,'empty-state cut-frame');box.append(el('span',symbol,'empty-symbol'));const copy=el('div');copy.append(el('h3',title),el('p',description));box.append(copy);target.append(box);}
const pageMotion = createPageMotion();
trackNavigation();
const openCertificate = createCertificateViewer(document.querySelector('#certificate-dialog'));
let certificatePreviews = {};
const dialog=document.querySelector('#project-dialog');
const skillDialog=document.querySelector('#skill-dialog');
document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
skillDialog.querySelector('.skill-dialog-close').addEventListener('click',()=>skillDialog.close());
skillDialog.addEventListener('click',e=>{if(e.target===skillDialog){const r=skillDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)skillDialog.close();}});
export function details(entry) {
  const body = document.querySelector('#project-detail');
  body.replaceChildren();
  const heading = el('h2', entry.title, 'project-detail-title');
  heading.id = 'project-detail-title';
  body.append(el('p', entry.category || 'Project', 'eyebrow'), heading, el('p', entry.summary));
  if (entry.technologies) body.append(el('p', entry.technologies, 'project-detail-tools'));
  body.append(el('p', entry.story || 'Detailed documentation has not been provided for this entry.'));
  const actions = el('div', null, 'actions');
  const labels = {site:'Visit site ↗', documentation:'View documentation ↗', github:'View GitHub ↗', demo:'Watch walkthrough ↗'};
  for (const [name, label] of Object.entries(labels)) {
    const url = entry.links?.[name];
    if (safeURL(url)) actions.append(link(label, url, 'button outline'));
  }
  if (safeURL(entry.resolvedAsset)) actions.append(link('View attachment ↗', entry.resolvedAsset, 'button outline'));
  body.append(actions);
  dialog.showModal();
}

function normalizeSkillName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function projectUsesSkill(project, skill) {
  const title = normalizeSkillName(skill.title);
  return Boolean(title) && String(project.technologies || '')
    .split(/[,;|\n]/)
    .some(name => normalizeSkillName(name) === title);
}

function showSkillDetails(skill, entries) {
  const title = document.querySelector('#skill-detail-title');
  const category = document.querySelector('#skill-detail-category');
  const description = document.querySelector('#skill-detail-description');
  const projects = document.querySelector('#skill-related-projects');
  const noProjects = document.querySelector('#skill-no-related-projects');
  const evidence = document.querySelector('#skill-evidence');
  const evidenceSection = document.querySelector('#skill-evidence-section');

  title.textContent = skill.title;
  category.textContent = skill.category || 'Core Skill';
  description.textContent = skill.summary || 'A skill description has not been added yet.';
  projects.replaceChildren();

  const related = entries.filter(entry => entry.section === 'projects' &&
    entry.published === true && projectUsesSkill(entry, skill));
  for (const project of related) {
    const button = el('button', project.title, 'button outline');
    button.type = 'button';
    button.setAttribute('aria-label', `Open related project: ${project.title}`);
    button.addEventListener('click', () => {
      skillDialog.close();
      details(project);
    });
    projects.append(button);
  }
  noProjects.hidden = related.length > 0;

  const evidenceLabels = {
    site: 'Visit site ↗',
    documentation: 'View documentation ↗',
    github: 'View GitHub ↗',
    demo: 'Watch walkthrough ↗'
  };
  evidence.replaceChildren();
  let evidenceCount = 0;
  for (const [key, label] of Object.entries(evidenceLabels)) {
    const url = safeURL(skill.links?.[key] || '');
    if (!url) continue;
    evidence.append(link(label, url, 'button outline'));
    evidenceCount++;
  }
  evidenceSection.hidden = evidenceCount === 0;
  skillDialog.showModal();
}

function render(entries){
 const skills=document.querySelector('#skill-groups');skills.replaceChildren();
 const groups=new Map();for(const e of entries.filter(x=>x.section==='skills')){const name=e.category||'Other skills';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(e);}
 // SKILLS: group order follows the reference; content still comes from the owner data.
 const groupOrder = ['Security Tools', 'Programming & Scripting', 'Systems & Networking'];
 const orderedGroups = [...groups].sort(([a], [b]) => {
   const rank = name => groupOrder.includes(name) ? groupOrder.indexOf(name) : groupOrder.length;
   return rank(a) - rank(b);
 });
 for (const [name, items] of orderedGroups) {
   const panel = el('article', null, 'panel skill-panel');
   panel.append(el('h3', name));
   const cards = el('ul', null, 'skill-cards');
   cards.setAttribute('aria-label', name);
   for (const item of items) {
     const card = el('li', null, 'skill-card');
     const action = el('button', null, 'skill-card-action');
     action.type = 'button';
     action.setAttribute('aria-haspopup', 'dialog');
     action.setAttribute('aria-label', `${item.title}: view skill details`);
     const src = safeURL(item.resolvedAsset);
     if (src) {
       const img = el('img');
       img.src = src;
       img.alt = ''; // The visible name supplies the accessible label.
       img.width = 62;
       img.height = 62;
       img.loading = 'lazy';
       action.append(img);
     }
     action.append(el('span', item.title));
     action.addEventListener('click', () => showSkillDetails(item, entries));
     card.append(action);
     cards.append(card);
   }
   panel.append(cards);
   skills.append(panel);
 }
 if(!groups.size)empty(skills,'Skills will appear here.','No skills are currently published.','<>');
 renderProjects(document.querySelector('#project-list'), entries, details);
 const experienceEntries = entries.filter(x => x.section === 'experience');
 const eventCategory = /\b(ctf|capture\s+the\s+flag|event|competition|hackathon|conference|tournament|meetup|challenge)\b/i;
 const experienceGroups = [
   {list:'#work-experience-list', title:'Work Experience', empty:'Employment, internships, leadership, and volunteering entries will appear here when I have relevant experience to share.', matches:item=>!eventCategory.test(`${item.category || ''} ${item.title || ''}`)},
   {list:'#events-experience-list', title:'Events & Competitions', empty:'CTF, competition, and event participation will appear here when I have details to share.', matches:item=>eventCategory.test(`${item.category || ''} ${item.title || ''}`)}
 ];
 for (const group of experienceGroups) {
   const list = document.querySelector(group.list);
   list.replaceChildren();
   const items = experienceEntries.filter(group.matches);
   for (const item of items) {
     const card = el('article', null, 'experience-entry cut-frame');
     const copy = el('div', null, 'experience-entry-copy');
     copy.append(el('span', item.category || group.title, 'tag'), el('h4', item.title));
     if (item.summary) copy.append(el('p', item.summary));
     const actionLabel = group.title === 'Events & Competitions' ? 'View event details' : 'View role details';
     const button = el('button', actionLabel, 'button outline');
     button.type = 'button';
     button.setAttribute('aria-label', `${actionLabel} for ${item.title}`);
     button.addEventListener('click', () => details(item));
     card.append(copy, button);
     list.append(card);
   }
   if (!items.length) list.append(el('p', group.empty, 'experience-empty cut-frame'));
 }

 renderCertificates(document.querySelector('#certificate-list'), entries, certificatePreviews, openCertificate);
 pageMotion.refresh();
}
document.querySelector('.menu-toggle').addEventListener('click',e=>{const b=e.currentTarget;const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));document.querySelector('nav').classList.toggle('open',open);});
// Use one scroll position for header, hero, section and footer links.
// Measure after closing the mobile menu so its height is excluded.
// The accessibility skip link keeps its native navigation/focus behavior.
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
 const section=document.getElementById(a.hash.slice(1));
 if(!section||section.tagName!=='SECTION')return;
 event.preventDefault();
 document.querySelector('#navigation').classList.remove('open');
 document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');
 const header=document.querySelector('.header');
 const headerTop=parseFloat(getComputedStyle(header).top)||0;
 const contentInset=parseFloat(getComputedStyle(section).paddingTop)||0;
 const top=section.id==='home'?0:window.scrollY+section.getBoundingClientRect().top+contentInset
   -header.getBoundingClientRect().height-headerTop-12;
 if(location.hash!==a.hash)history.pushState(null,'',a.hash);
 window.scrollTo({top:Math.max(0,top),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}));
document.querySelector('#year').textContent=new Date().getFullYear();
async function start(){try{try{const previews=await fetch('data/certificate-previews.json');if(previews.ok)certificatePreviews=await previews.json();}catch{/* New PDFs still open in the native document viewer. */}let entries;if(configured()){entries=await listEntries();}else{const r=await fetch('data/profile.json');if(!r.ok)throw Error();entries=await r.json();}const visible=visibleEntries(entries);await Promise.all(visible.map(async e=>{try{e.resolvedAsset=await attachmentURL(e);}catch{e.resolvedAsset='';}}));render(visible);}catch{document.querySelector('#site-status').textContent='Content could not load. Please reload this page.';}}
start();
