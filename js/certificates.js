import {safeURL,visibleEntries} from './content.js';

const isImage = url => /\.(png|jpe?g|webp)(?:[?#]|$)/i.test(url);
export function certificatePresentation(entry, manifest = {}) {
  const url = safeURL(entry.resolvedAsset || (!entry.attachment_path ? entry.asset_url : '') || '');
  if (!url) return {kind:'unavailable',pages:[],url:''};
  if (!entry.attachment_path && manifest[entry.asset_url]) {
    const pages = manifest[entry.asset_url].filter(page => safeURL(page) && isImage(page));
    if (pages.length) return {kind:'images',pages,url};
  }
  if (isImage(url) || ['image/png','image/jpeg','image/webp'].includes(entry.attachment_type)) return {kind:'images',pages:[url],url};
  if (/\.pdf(?:[?#]|$)/i.test(url) || entry.attachment_type === 'application/pdf') return {kind:'pdf',pages:[],url};
  return {kind:'unavailable',pages:[],url:''};
}

const node = (tag, cls, text) => {
  const result = document.createElement(tag);
  if (cls) result.className = cls;
  if (text) result.textContent = text;
  return result;
};
const dateLabel = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return '';
  const date = new Date(value+'T00:00:00');
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
};

export function createCertificateViewer(dialog) {
  const title = dialog.querySelector('#certificate-viewer-title');
  const meta = dialog.querySelector('.certificate-viewer-meta');
  const viewport = dialog.querySelector('.certificate-viewport');
  const controls = dialog.querySelector('.certificate-image-controls');
  const counter = dialog.querySelector('.certificate-page-count');
  const previous = dialog.querySelector('[data-certificate-previous]');
  const next = dialog.querySelector('[data-certificate-next]');
  const zoom = dialog.querySelector('[data-certificate-zoom]');
  const status = dialog.querySelector('.certificate-viewer-status');
  let active = null, page = 0, opener = null;

  function drawPage() {
    viewport.replaceChildren();
    viewport.classList.remove('certificate-zoomed');
    zoom.setAttribute('aria-pressed','false');
    zoom.textContent = 'Zoom in';
    status.textContent = '';
    const img = node('img','certificate-full-page');
    img.src = active.view.pages[page];
    img.alt = `${active.entry.title} — certificate page ${page+1}`;
    img.addEventListener('error',()=>{ status.textContent='This page could not load. Close the viewer and try again.'; });
    viewport.append(img);
    counter.textContent = `Page ${page+1} of ${active.view.pages.length}`;
    previous.disabled = page === 0;
    next.disabled = page === active.view.pages.length-1;
    viewport.scrollTop = 0; viewport.scrollLeft = 0;
  }
  dialog.querySelector('[data-certificate-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    viewport.replaceChildren();active=null;
    document.body.classList.remove('certificate-viewing');
    if(opener?.isConnected)opener.focus();
  });
  previous.addEventListener('click',()=>{if(active&&page>0){page--;drawPage();}});
  next.addEventListener('click',()=>{if(active&&page<active.view.pages.length-1){page++;drawPage();}});
  zoom.addEventListener('click',()=>{
    const enlarged = viewport.classList.toggle('certificate-zoomed');
    zoom.setAttribute('aria-pressed',String(enlarged));
    zoom.textContent = enlarged ? 'Fit to window' : 'Zoom in';
  });
  return (entry,view,trigger) => {
    if(view.kind==='unavailable')return;
    opener=trigger;active={entry,view};page=0;
    title.textContent=entry.title;
    meta.textContent=[entry.issuer,dateLabel(entry.completed_on)].filter(Boolean).join(' · ');
    controls.hidden=view.kind!=='images';
    status.textContent='';
    if(view.kind==='images')drawPage();
    else {
      viewport.classList.remove('certificate-zoomed');viewport.replaceChildren();
      const frame=node('iframe','certificate-pdf');
      frame.title=`${entry.title} certificate PDF`;
      frame.src=view.url;
      frame.referrerPolicy='no-referrer';
      viewport.append(frame);
      status.textContent='This PDF uses your browser’s document viewer. If it cannot display here, ';
      const fallback=node('a',null,'open the document in a new tab');
      fallback.href=view.url;fallback.target='_blank';fallback.rel='noopener noreferrer';
      status.append(fallback);
    }
    document.body.classList.add('certificate-viewing');
    dialog.showModal();
  };
}

export function renderCertificates(target, entries, manifest, openViewer) {
  target.replaceChildren();
  for(const entry of visibleEntries(entries).filter(e=>e.section==='certificates')) {
    const view=certificatePresentation(entry,manifest);
    const card=node('article','credential-card cut-frame');
    const top=node('div','credential-topline');
    top.append(node('span','credential-type',entry.category||'Course completion')); 
    const preview=node('button','credential-preview');
    preview.type='button';preview.setAttribute('aria-label',`View ${entry.title} certificate`);
    if(view.kind==='images') {
      const img=node('img');img.src=view.pages[0];img.alt=`First page of the ${entry.title} certificate`;
      img.width=1100;img.height=850;img.loading='eager';
      img.addEventListener('error',()=>{img.remove();preview.textContent='Preview unavailable — open certificate';});
      preview.append(img);
      const expand=node('span','credential-expand','⤢');expand.setAttribute('aria-hidden','true');preview.append(expand);
    } else {
      preview.append(node('span','credential-document-icon','▤'),node('span',null,view.kind==='pdf'?'Open certificate to read':'Document unavailable'));
    }
    preview.disabled=view.kind==='unavailable';
    preview.addEventListener('click',()=>openViewer(entry,view,preview));
    const content=node('div','credential-content');
    content.append(node('p','credential-issuer',entry.issuer||'Issuer not provided'),node('h3',null,entry.title));
    const footer=node('div','credential-footer');
    const date=node('div','credential-date');date.append(node('span',null,'COMPLETED'));
    const time=node('time',null,dateLabel(entry.completed_on)||'Date not provided');
    if(entry.completed_on)time.dateTime=entry.completed_on;
    // An in-progress record must never acquire a completed label from the design.
    if(/in progress|studying/i.test(entry.category||''))date.firstChild.textContent='IN PROGRESS';
    date.append(time);
    const button=node('button','credential-view','View certificate');button.type='button';button.disabled=view.kind==='unavailable';
    button.setAttribute('aria-label',`View ${entry.title} certificate`);
    button.addEventListener('click',()=>openViewer(entry,view,button));
    footer.append(date,button);content.append(footer);
    const verification=safeURL(entry.links?.documentation||'');
    if(verification){const a=node('a','credential-verification','View issuer’s verification ↗');a.href=verification;a.target='_blank';a.rel='noopener noreferrer';content.append(a);}
    card.append(top,preview,content);target.append(card);
  }
  if(!target.children.length)target.append(node('p','credential-empty','No course certificates are published yet.'));
}
