import {config} from './config.js';
import {validateFile} from './content.js';
export const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url) && config.publishableKey.startsWith('sb_publishable_');
// Session credentials stay in memory; RLS remains the authoritative access boundary.
let token = '', ownerId = '', verified = false, expiresAt = 0, generation = 0;
let pendingFactor = '';
function clearSession() {
  token = ''; ownerId = ''; verified = false; expiresAt = 0; pendingFactor = '';
  generation++;
}
function notifyExpired() {
  if (typeof globalThis.dispatchEvent === 'function') globalThis.dispatchEvent(new Event('portfolio-session-expired'));
}
function requireSession(mfa = false) {
  if (!token) throw Error('Sign in before editing.');
  if (Date.now() >= expiresAt) { clearSession(); notifyExpired(); throw Error('Session expired. Please sign in again.'); }
  if (mfa && (!ownerId || !verified)) throw Error('Verify your authenticator code before editing.');
}
function acceptSession(session) {
  if (!session?.access_token || !Number.isFinite(session.expires_in) || session.expires_in <= 0) throw Error('Invalid authentication response. Sign in again.');
  token = session.access_token;
  expiresAt = Date.now() + session.expires_in * 1000;
}
async function request(path, options = {}) {
  if (!configured()) throw Error('Online editing is not configured. Follow backend/SETUP.md.');
  const current = generation;
  if (token) requireSession();
  const headers = {apikey:config.publishableKey, ...options.headers};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body = options.body;
  if (body && !(body instanceof Blob)) { body=JSON.stringify(body); headers['Content-Type']='application/json'; }
  const response = await fetch(config.url+path,{...options,headers,body,cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000)});
  if (current !== generation) throw Error('Sign-in canceled. Please sign in again.');
  if (!response.ok) {
    if (response.status===401) { clearSession(); notifyExpired(); throw Error('Session expired or sign-in failed. Please sign in again.'); }
    if (response.status===403) throw Error('Access denied. Only the configured owner can make changes.');
    if (response.status===429) throw Error('Too many attempts. Wait before trying again.');
    if (path.includes('/factors/') && [400,422].includes(response.status)) throw Error('Authenticator code was not accepted. Try the current six-digit code.');
    throw Error(`Request failed (${response.status}). Check project setup and access policies.`);
  }
  if (response.status===204) return null;
  const text=await response.text();
  if (current !== generation) throw Error('Sign-in canceled. Please sign in again.');
  return text ? JSON.parse(text) : null;
}
export async function login(email,password) {
  clearSession();
  const current = generation;
  try {
    acceptSession(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}));
    const user=await request('/auth/v1/user');
    const owners=await request('/rest/v1/portfolio_owners?select=user_id');
    if (!owners.some(o=>o.user_id===user.id)) throw Error('This account is not the portfolio owner.');
    ownerId=user.id;
    return {ownerId, factors:(user.factors || []).filter(f=>f.factor_type==='totp' && f.status==='verified').map(f=>({id:f.id,name:f.friendly_name || 'Authenticator'}))};
  } catch(error) { if (current===generation) await logout().catch(()=>{}); throw error; }
}
export async function enrollAuthenticator() {
  requireSession();
  if (!ownerId) throw Error('Sign in as the owner first.');
  if (pendingFactor) throw Error('Finish or cancel the current enrollment first.');
  const factor=await request('/auth/v1/factors',{method:'POST',body:{factor_type:'totp',friendly_name:`Portfolio ${new Date().toISOString()}`}});
  pendingFactor=factor.id;
  return {id:factor.id,secret:factor.totp.secret};
}
export async function verifyAuthenticator(factorId, code) {
  requireSession();
  if (!ownerId || !factorId || !/^\d{6}$/.test(code)) throw Error('Enter the current six-digit authenticator code.');
  const path='/auth/v1/factors/'+encodeURIComponent(factorId);
  const challenge=await request(path+'/challenge',{method:'POST',body:{}});
  const session=await request(path+'/verify',{method:'POST',body:{challenge_id:challenge.id,code}});
  // This claim check gates the UI only. The database independently verifies the JWT.
  let claims;
  try { claims=JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))); } catch { throw Error('Invalid MFA response. Sign in again.'); }
  if (claims.aal!=='aal2' || claims.sub!==ownerId) throw Error('MFA verification did not produce an owner session.');
  acceptSession(session); verified=true; pendingFactor='';
  return ownerId;
}
export async function logout() {
  const oldToken=token, oldPending=pendingFactor;
  clearSession();
  // Explicit headers let revocation finish without restoring a canceled session.
  if (oldToken && configured()) {
    const headers={apikey:config.publishableKey,Authorization:`Bearer ${oldToken}`};
    if (oldPending) await fetch(config.url+'/auth/v1/factors/'+encodeURIComponent(oldPending),{method:'DELETE',headers,credentials:'omit',signal:AbortSignal.timeout(10000)}).catch(()=>{});
    const response=await fetch(config.url+'/auth/v1/logout?scope=local',{method:'POST',headers,credentials:'omit',signal:AbortSignal.timeout(10000)});
    if (!response.ok && response.status!==401) throw Error('Remote sign-out could not be confirmed.');
  }
}
export const listEntries = async (owner=false) => { if(owner) requireSession(true); return request('/rest/v1/portfolio_entries?select=*&order=sort_order.asc'+(owner?'':'&published=eq.true')); };
export async function saveEntry(entry,isNew){
  requireSession(true);
  const rows=await request('/rest/v1/portfolio_entries'+(isNew?'':`?id=eq.${encodeURIComponent(entry.id)}`),{method:isNew?'POST':'PATCH',body:entry,headers:{Prefer:'return=representation'}});
  if(!rows?.length) throw Error('No entry was saved. Verify owner permissions.');
  return rows[0];
}
export async function deleteEntry(id){
  requireSession(true);
  const rows=await request(`/rest/v1/portfolio_entries?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:{Prefer:'return=representation'}});
  if(!rows?.length) throw Error('No entry was deleted. Verify owner permissions.');
}
export async function upload(file,ownerId){
  requireSession(true);
  const ext=await validateFile(file);
  const path=`${ownerId}/${crypto.randomUUID()}.${ext}`;
  await request('/storage/v1/object/portfolio-media/'+path,{method:'POST',body:file,headers:{'Content-Type':file.type,'x-upsert':'false'}});
  return {attachment_path:path,attachment_type:file.type};
}
export async function removeFile(path){if(!path)return;requireSession(true);await request('/storage/v1/object/portfolio-media',{method:'DELETE',body:{prefixes:[path]}});}
export async function attachmentURL(entry){
  if(!entry.attachment_path)return entry.asset_url || '';
  const path=entry.attachment_path.split('/').map(encodeURIComponent).join('/');
  const result=await request('/storage/v1/object/sign/portfolio-media/'+path,{method:'POST',body:{expiresIn:300}});
  return result.signedURL ? config.url+'/storage/v1'+result.signedURL : '';
}
