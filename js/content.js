export const sections = ['skills', 'projects', 'certificates', 'experience'];
export function safeURL(value = '') {
  if (typeof value !== 'string' || /[\\\s]/.test(value)) return '';
  let decoded; try { decoded = decodeURIComponent(value); } catch { return ''; }
  if (value.startsWith('assets/') && !decoded.split('/').some(p => p === '..' || p === '.') && !/[?#]/.test(value)) return value;
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}
export const visibleEntries = entries => entries.filter(e => e.published === true);
export function validateEntry(entry) {
  if (!sections.includes(entry.section)) throw Error('Invalid section.');
  if (!entry.title?.trim()) throw Error('A title is required.');
  for (const k of ['title','category','summary','story','issuer','technologies']) if (String(entry[k] || '').length > (k === 'story' ? 12000 : k === 'summary' ? 2000 : k === 'technologies' ? 500 : 200)) throw Error('Maximum field length exceeded.');
  for (const link of Object.values(entry.links || {})) if (link && !safeURL(link)) throw Error('Use a valid HTTPS evidence link.');
  if (entry.links?.site && !safeURL(entry.links.site).startsWith('https://')) throw Error('Project site must be an HTTPS website URL.');
  return {...entry, title:entry.title.trim()};
}
export async function validateFile(file) {
  if (file.size > 10 * 1024 * 1024) throw Error('Maximum file size is 10 MB.');
  const types = {'application/pdf':'pdf','image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
  const ext = types[file.type]; if (!ext) throw Error('Allowed file types: PDF, PNG, JPEG, WebP.');
  const b = new Uint8Array(await file.slice(0,12).arrayBuffer());
  const s = String.fromCharCode(...b);
  const ok = ext === 'pdf' ? s.startsWith('%PDF-') : ext === 'png' ? b[0]===137 && s.slice(1,4)==='PNG' : ext === 'jpg' ? b[0]===255 && b[1]===216 && b[2]===255 : s.startsWith('RIFF') && s.slice(8,12)==='WEBP';
  if (!ok) throw Error('File contents do not match the declared type.');
  return ext;
}
