import { API_BASE } from './config.js';
const BASE = API_BASE.replace(/\/$/, '');
const KEY = 'secondlife-access-token:' + (BASE || location.origin);
// SecondLife remember and footer v1
export const remembersSession = () => !!localStorage.getItem(KEY);
export const sessionToken = () => sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || '';
export const saveToken = (token, remember=remembersSession()) => {
  sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
  if(token) (remember ? localStorage : sessionStorage).setItem(KEY, token);
};
export class ApiError extends Error { constructor(message, status) { super(message); this.status = status; } }
export async function api(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BASE.startsWith('https:') ? 120000 : 30000);
  try {
    const token = sessionToken();
    const response = await fetch(BASE + path, { method: body === undefined ? 'GET' : 'POST', headers: {...(body === undefined ? {} : {'Content-Type':'application/json'}), ...(token ? {Authorization:'Bearer ' + token} : {})}, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal });
    const data = await response.json();
    if (!response.ok) throw new ApiError(typeof data.detail === 'string' ? data.detail : data.detail?.message || 'Request rejected. Check your input.', response.status);
    return data;
  } catch(e) { if (e instanceof ApiError) throw e; throw new ApiError('Cannot reach the backend. Check the connection and try again.', 0); }
  finally { clearTimeout(timer); }
}
export async function uploadPhoto(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size > 2*1024*1024) throw Error('Choose a JPG, PNG or WebP photo up to 2 MB.');
  const content = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('Cannot read photo'));reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(file);});
  return api('/api/photos',{content});
}
