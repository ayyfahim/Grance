const get = id => document.getElementById(id);
const themes = [...document.querySelectorAll('nav button')];
const controls = ['military','shortcuts','picker','person'].map(get);

const THEME_GRADIENTS = {
  lake:  { top: '#1c2637', bottom: '#132e35', opacity: 35, fade: 45 },
  sage:  { top: '#2c3d2d', bottom: '#1c2b22', opacity: 24, fade: 48 },
  night: { top: '#060a24', bottom: '#0e072c', opacity: 44, fade: 40 },
  cove:  { top: '#122c3c', bottom: '#0e2430', opacity: 22, fade: 0  },
  sun:   { top: '#3c1c2e', bottom: '#1a1228', opacity: 28, fade: 42 },
  orbit: { top: '#1c1545', bottom: '#090a25', opacity: 25, fade: 28 },
};

function read(key) {
  try { return localStorage.getItem('zen.home.'+key); } catch { return null; }
}
function save(key,value) {
  try { localStorage.setItem('zen.home.'+key,value); } catch {}
}
function removeKey(key) {
  try { localStorage.removeItem('zen.home.'+key); } catch {}
}

// --- Focus timer ---
let deadline = Number(read('deadline')) || 0;
const focusButton = get('focus');
focusButton.onclick = () => {
  deadline = deadline ? 0 : Date.now()+25*60000;
  save('deadline',deadline);
  refresh();
};

// --- Appearance (Auto / Light / Dark) ---
const schemeButtons = [...document.querySelectorAll('#schemeGroup button')];
function applyScheme(scheme) {
  const mode = ['auto','light','dark'].includes(scheme) ? scheme : 'auto';
  if (mode === 'auto') document.body.removeAttribute('data-scheme');
  else document.body.setAttribute('data-scheme', mode);
  for (const btn of schemeButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.scheme === mode));
  }
}
for (const btn of schemeButtons) {
  btn.onclick = () => {
    save('scheme', btn.dataset.scheme);
    applyScheme(btn.dataset.scheme);
  };
}
applyScheme(read('scheme') || 'auto');

// --- Backdrop Opacity, Blend Fade & Gradient Tint Controls ---
const bgOpacityInput = get('bgOpacity');
const bgFadeInput = get('bgFade');
const gradOpacityInput = get('gradOpacity');
const gradTopInput = get('gradTop');
const gradBottomInput = get('gradBottom');
let activeThemeClass = 'lake';
let currentCustomBgUrl = null;

function activePreset() {
  return THEME_GRADIENTS[activeThemeClass] || THEME_GRADIENTS.lake;
}

function applyVisualSettings() {
  const preset = activePreset();
  const bgOpacity = read('bgOpacity') !== null ? Number(read('bgOpacity')) : 100;
  const bgFade = read('bgFade') !== null ? Number(read('bgFade')) : preset.fade;
  const gradOpacity = read('gradOpacity') !== null ? Number(read('gradOpacity')) : preset.opacity;
  const gradTop = read('gradTop') || preset.top;
  const gradBottom = read('gradBottom') || preset.bottom;

  bgOpacityInput.value = String(bgOpacity);
  bgFadeInput.value = String(bgFade);
  gradOpacityInput.value = String(gradOpacity);
  gradTopInput.value = gradTop;
  gradBottomInput.value = gradBottom;

  get('bgOpacityVal').textContent = bgOpacity + '%';
  get('bgFadeVal').textContent = bgFade + '%';
  get('gradOpacityVal').textContent = gradOpacity + '%';

  const root = document.documentElement.style;
  root.setProperty('--bg-opacity', String(bgOpacity / 100));
  root.setProperty('--bg-fade', bgFade + '%');
  root.setProperty('--fade-top-alpha', bgFade <= 1 ? '1' : String(Math.max(0, 1 - bgFade / 65)));
  root.setProperty('--grad-opacity', String(gradOpacity / 100));
  root.setProperty('--grad-top', gradTop);
  root.setProperty('--grad-bottom', gradBottom);
}

bgOpacityInput.oninput = () => { save('bgOpacity', bgOpacityInput.value); applyVisualSettings(); };
bgFadeInput.oninput = () => { save('bgFade', bgFadeInput.value); applyVisualSettings(); };
gradOpacityInput.oninput = () => { save('gradOpacity', gradOpacityInput.value); applyVisualSettings(); };
gradTopInput.oninput = () => { save('gradTop', gradTopInput.value); applyVisualSettings(); };
gradBottomInput.oninput = () => { save('gradBottom', gradBottomInput.value); applyVisualSettings(); };

get('gradAuto').onclick = () => {
  removeKey('gradTop');
  removeKey('gradBottom');
  removeKey('gradOpacity');
  applyVisualSettings();
};

// --- Custom Background Image (stored in IndexedDB so large 4K wallpapers work offline) ---
const DB_NAME = 'zen-home-assets';
const STORE_NAME = 'wallpapers';

function openBgDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveCustomBgBlob(blob) {
  const db = await openBgDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, 'custom');
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function loadCustomBgBlob() {
  const db = await openBgDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get('custom');
    req.onsuccess = () => { db.close(); resolve(req.result || null); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

async function deleteCustomBgBlob() {
  const db = await openBgDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete('custom');
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

function setCustomBgDisplay(blob) {
  if (currentCustomBgUrl) {
    URL.revokeObjectURL(currentCustomBgUrl);
    currentCustomBgUrl = null;
  }
  const clearBtn = get('clearBg');
  if (blob) {
    currentCustomBgUrl = URL.createObjectURL(blob);
    document.documentElement.style.setProperty('--custom-photo', `url("${currentCustomBgUrl}")`);
    document.body.classList.add('has-custom-bg');
    clearBtn.hidden = false;
  } else {
    document.documentElement.style.removeProperty('--custom-photo');
    document.body.classList.remove('has-custom-bg');
    clearBtn.hidden = true;
  }
}

async function optimizeImage(file) {
  // Keep GIFs untouched to preserve animation; gently cap giant images to 2560px for instant load.
  if (file.type === 'image/gif') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxEdge = 2560;
    if (bitmap.width <= maxEdge && bitmap.height <= maxEdge && file.size <= 3_500_000) {
      bitmap.close();
      return file;
    }
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise(res => canvas.toBlob(res, 'image/webp', 0.9));
    return blob || file;
  } catch {
    return file;
  }
}

async function handleBgFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  try {
    const optimized = await optimizeImage(file);
    await saveCustomBgBlob(optimized);
    setCustomBgDisplay(optimized);
    save('customBgRev', String(Date.now()));
  } catch {
    alert('Could not save background image in local browser storage.');
  }
}

const bgFileInput = get('bgFile');
const bgDropZone = get('bgDropZone');
get('pickBg').onclick = () => bgFileInput.click();
bgFileInput.onchange = () => {
  if (bgFileInput.files?.[0]) handleBgFile(bgFileInput.files[0]);
  bgFileInput.value = '';
};
get('clearBg').onclick = async () => {
  try { await deleteCustomBgBlob(); } catch {}
  setCustomBgDisplay(null);
  save('customBgRev', String(Date.now()));
};

bgDropZone.ondragover = e => { e.preventDefault(); bgDropZone.classList.add('drag-over'); };
bgDropZone.ondragleave = () => bgDropZone.classList.remove('drag-over');
bgDropZone.ondrop = e => {
  e.preventDefault();
  bgDropZone.classList.remove('drag-over');
  if (e.dataTransfer?.files?.[0]) handleBgFile(e.dataTransfer.files[0]);
};

get('resetLook').onclick = async () => {
  ['bgOpacity','bgFade','gradOpacity','gradTop','gradBottom','scheme'].forEach(removeKey);
  try { await deleteCustomBgBlob(); } catch {}
  setCustomBgDisplay(null);
  applyScheme('auto');
  applyVisualSettings();
  save('customBgRev', String(Date.now()));
};

async function loadSavedCustomBg() {
  try {
    const blob = await loadCustomBgBlob();
    setCustomBgDisplay(blob);
  } catch {}
}
loadSavedCustomBg();

window.addEventListener('storage', e => {
  if (e.key === 'zen.home.deadline') {
    deadline = Number(e.newValue) || 0;
    refresh();
  } else if (e.key === 'zen.home.scheme') {
    applyScheme(e.newValue || 'auto');
  } else if (e.key === 'zen.home.customBgRev') {
    loadSavedCustomBg();
  } else if (['zen.home.bgOpacity','zen.home.bgFade','zen.home.gradOpacity','zen.home.gradTop','zen.home.gradBottom'].includes(e.key)) {
    applyVisualSettings();
  } else if (e.key === 'zen.home.sites') {
    editor.close();
    loadSites();
  }
});

// --- Clock, Greeting & Layout ---
function refresh() {
  const left = Math.ceil((deadline-Date.now())/1000);
  focusButton.querySelector('b').textContent = !deadline ? 'Focus' : left<=0 ? 'Done' :
    Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  focusButton.title = !deadline ? 'Start a 25-minute focus timer' : left<=0 ? 'Dismiss' : 'Stop focus timer';
  focusButton.setAttribute('aria-pressed',String(!!deadline));
  const now = new Date();
  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
  const time = (get('military').checked ? String(h).padStart(2,'0') : h%12 || 12) + ':' + String(m).padStart(2,'0');
  get('time').textContent = time;
  get('day').textContent = now.toLocaleDateString('en-US',{weekday:'long'})+'.';
  get('date').textContent = now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}) +
    (activeThemeClass==='sage' ? '   ·   '+time : '');
  const name = get('person').value.trim();
  get('greeting').textContent = 'Good '+(h<12?'morning':h<18?'afternoon':'evening')+(name?', '+name:'')+'.';
  get('links').hidden = !get('shortcuts').checked;
  document.querySelector('nav').hidden = !get('picker').checked;
  [h*30+m/2,m*6+s/10,s*6].forEach((angle,i)=>get('dial').children[i].style.rotate=angle+'deg');
}

const THEME_CLASSES = ['lake','sage','night','cove','sun','orbit'];
let switchTimer = null;
function select(theme, animate = false){
  activeThemeClass = theme.className;
  document.body.classList.remove(...THEME_CLASSES);
  document.body.classList.add(activeThemeClass);
  if (animate) {
    document.body.classList.add('is-switching');
    clearTimeout(switchTimer);
    switchTimer = setTimeout(() => document.body.classList.remove('is-switching'), 160);
  }
  for(const button of themes) button.setAttribute('aria-pressed', String(button===theme));
  applyVisualSettings();
  refresh();
}
for(const theme of themes) theme.onclick=()=>{
  save('theme',theme.textContent);
  if(location.hash) location.hash=theme.textContent;
  select(theme, true);
};
function loadTheme(){
  select(themes.find(b=>b.textContent===(location.hash.slice(1)||read('theme'))) || themes[0], false);
}
window.onhashchange=loadTheme;
for(const control of controls){
  const field=control.type==='checkbox'?'checked':'value';
  const key='zen.home.'+control.id;
  try{
    const value=localStorage.getItem(key);
    if(value!==null) control[field]=JSON.parse(value);
  }catch{}
  control.oninput=()=>{
    refresh();
    try{localStorage.setItem(key,JSON.stringify(control[field]))}catch{}
  };
}
loadTheme();
setInterval(refresh,1000);

// --- Shortcuts ---
const links=get('links'), editor=get('editor'), address=get('siteURL'), titleField=get('siteName');
const defaults=Array.from(links.children,a=>({name:a.textContent,url:a.href}));
const icons=new Map(Array.from(links.children,a=>[a.hostname,a.querySelector('img').src]));
icons.set('facebook.com','facebook.svg');
icons.set('twitter.com','x.svg');
icons.set('x.com','x.svg');
const add=document.createElement('button');
add.id='addSite';
add.title='Add shortcut';
add.setAttribute('aria-label',add.title);
add.textContent='+';
focusButton.before(add);
let sites, editing, dragging;
function siteURL(value){
  const raw=value.trim();
  if(!raw || /\s/.test(raw) || /^(?!https?:)[a-z][\w+.-]*:(?!\d)/i.test(raw)) throw Error();
  const u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
  if(!['http:','https:'].includes(u.protocol) || u.username || u.password) throw Error();
  return u;
}
function editSite(index){
  editing=index;
  get('editTitle').textContent=index<0?'Add shortcut':'Edit shortcut';
  get('removeSite').hidden=index<0;
  address.value=sites[index]?.url||'';
  address.setCustomValidity('');
  titleField.value=sites[index]?.name||'';
  editor.showModal();
  address.select();
}
function commit(next){
  try{localStorage.setItem('zen.home.sites',JSON.stringify(next))}
  catch{alert('Allow local storage to save shortcuts.');return}
  sites=next;
  editor.close();
  renderSites();
}
function renderSites(){
  links.replaceChildren();
  sites.forEach(({url,name},i)=>{
    const u=new URL(url), a=document.createElement('a');
    a.href=url;
    a.title=name+' · Right-click to edit';
    const tile=document.createElement('span'), img=new Image();
    img.alt='';
    img.draggable=false;
    img.referrerPolicy='no-referrer';
    const local=icons.get(u.hostname.replace(/^(www|m|mobile)\./,''));
    tile.textContent=name[0].toUpperCase();
    img.onload=()=>tile.replaceChildren(img);
    if(local) img.src=local;
    else {
      // Never hold up browser startup waiting for a custom site's server.
      const loadIcon=()=>{
        if(tile.isConnected) img.src=new URL('/favicon.ico',u.origin).href;
      };
      if(document.readyState==='complete') loadAfterRender();
      else window.addEventListener('load',loadAfterRender,{once:true});
      function loadAfterRender(){setTimeout(loadIcon,0)}
    }
    const label=document.createElement('div');
    label.textContent=name;
    a.append(tile,label);
    a.oncontextmenu=e=>{e.preventDefault();editSite(i)};
    a.onkeydown=e=>{if(e.key==='F2'){e.preventDefault();editSite(i)}};
    a.ondragstart=e=>{dragging=i;e.dataTransfer.effectAllowed='move'};
    a.ondragover=e=>{
      if(dragging==null)return;
      e.preventDefault();
      a.classList.add('target');
    };
    a.ondragleave=()=>a.classList.remove('target');
    a.ondragend=()=>{dragging=null;links.querySelectorAll('.target').forEach(el=>el.classList.remove('target'))};
    a.ondrop=e=>{
      e.preventDefault();
      if(dragging==null)return;
      const next=sites.slice();
      next.splice(i,0,next.splice(dragging,1)[0]);
      dragging=null;
      commit(next);
    };
    links.append(a);
  });
}
function loadSites(){
  try{
    sites=JSON.parse(read('sites')).map(({url,name})=>({url:siteURL(url).href,name:name.trim()||siteURL(url).hostname}));
  }catch{sites=defaults}
  renderSites();
}
add.onclick=()=>editSite(-1);
address.oninput=()=>address.setCustomValidity('');
get('cancelSite').onclick=()=>editor.close();
get('removeSite').onclick=()=>commit(sites.filter((_,i)=>i!==editing));
get('shortcutForm').onsubmit=e=>{
  e.preventDefault();
  let u;
  try{u=siteURL(address.value)}catch{
    address.setCustomValidity('Enter a website address such as example.com.');
    address.reportValidity();
    return;
  }
  const next=sites.slice();
  next[editing<0?sites.length:editing]={url:u.href,name:titleField.value.trim()||u.hostname.replace(/^www\./,'')};
  if(!get('shortcuts').checked)get('shortcuts').click();
  commit(next);
};
loadSites();

// --- Search ---
const search = document.querySelector('input[type=search]');
search.form.onsubmit=e=>{
  e.preventDefault();
  const q=search.value.trim();
  if(!q) return;
  if(/^(https?:\/\/|(?:[\w-]+\.)+[a-z]{2,}(?:[/:?#]|$)|localhost(:|\/|$))/i.test(q) && !/\s/.test(q)){
    try{
      const url=new URL(/^https?:/i.test(q)?q:'https://'+q);
      location.assign(url.href);
      return;
    }catch{}
  }
  location.assign('https://www.google.com/search?q='+encodeURIComponent(q));
};
document.onkeydown=e=>{
  if(e.key==='/' && e.target.tagName!=='INPUT'){
    e.preventDefault();
    search.focus();
  }
};
