
let data = null;
let lang = 'en';
let zoom = 1;
let activeRoom = 'entrance';
let activeEntry = null;

const text = {
  zh: {
    title: '苏州博物馆语音地图',
    subtitle: '点击地图房间，选择对应展品或位置录音播放。',
    total: '中文语音已映射',
    empty: '此区域当前没有已下载语音，可后续手动补充。',
    intro: '单元说明',
    position: '位置录音',
    object: '展品',
    premium: '精品',
    audioCount: n => `${n} 条录音`
  },
  en: {
    title: 'Suzhou Museum Audio Map',
    subtitle: 'Tap a room on the map, then choose an object or location audio.',
    total: 'English audio mapped',
    empty: 'No downloaded audio is mapped to this area yet.',
    intro: 'Section intro',
    position: 'Location audio',
    object: 'Object',
    premium: 'Highlight',
    audioCount: n => `${n} audio ${n === 1 ? 'track' : 'tracks'}`
  }
};

const mapImage = document.getElementById('mapImage');
const mapFrame = document.getElementById('mapFrame');
const hotspots = document.getElementById('hotspots');
const roomMeta = document.getElementById('roomMeta');
const roomTitle = document.getElementById('roomTitle');
const list = document.getElementById('entryList');

function t(key) {
  return text[lang][key];
}

function roomName(room) {
  return lang === 'zh' ? room.zh : room.en;
}

function title(entry) {
  return lang === 'zh' ? entry.titleZh : (entry.titleEn || entry.titleZh);
}

function subtitle(entry) {
  if (lang === 'zh') {
    const en = entry.titleEn ? ` / ${entry.titleEn}` : '';
    return `${entry.sectionZh}${en}`;
  }
  return `${entry.sectionEn || entry.sectionZh}${entry.titleZh ? ` / ${entry.titleZh}` : ''}`;
}

function entriesFor(roomId) {
  return data.locales[lang].entries.filter(entry => entry.room === roomId);
}

function allEntries() {
  return data.locales[lang].entries;
}

function makeTag(label, premium = false) {
  const span = document.createElement('span');
  span.className = premium ? 'tag premium' : 'tag';
  span.textContent = label;
  return span;
}

function labelForRoom(room) {
  if (room.id === 'entrance') return lang === 'zh' ? '入口' : 'Entry';
  if (room.id === 'garden') return lang === 'zh' ? '庭院' : 'Garden';
  if (room.id === 'west-gallery') return lang === 'zh' ? '西廊' : 'West';
  return room.id;
}

function renderShellText() {
  document.getElementById('appTitle').textContent = t('title');
  document.getElementById('appSubtitle').textContent = t('subtitle');
}

function renderHotspots() {
  hotspots.innerHTML = '';
  for (const room of data.rooms) {
    const count = entriesFor(room.id).length;
    if (!count) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `hotspot has-audio ${room.id === activeRoom ? 'selected' : ''}`;
    button.style.left = `${room.x}%`;
    button.style.top = `${room.y}%`;
    button.style.width = `${room.w}%`;
    button.style.height = `${room.h}%`;
    button.title = `${roomName(room)}${count ? ` · ${t('audioCount')(count)}` : ''}`;
    button.addEventListener('click', () => selectRoom(room.id));
    const span = document.createElement('span');
    span.className = 'hotspot-label';
    span.textContent = labelForRoom(room);
    button.appendChild(span);
    hotspots.appendChild(button);
  }
}

function renderRoom() {
  const room = data.rooms.find(item => item.id === activeRoom);
  const entries = entriesFor(activeRoom);
  roomTitle.textContent = roomName(room);
  roomMeta.textContent = entries.length ? t('audioCount')(entries.length) : `${t('total')} · ${t('audioCount')(allEntries().length)}`;
  list.innerHTML = '';
  activeEntry = null;

  if (!entries.length) {
    const fallback = data.rooms.find(room => entriesFor(room.id).length);
    if (fallback) {
      activeRoom = fallback.id;
      renderHotspots();
      renderRoom();
    }
    return;
  }

  for (const entry of entries) {
    const item = document.createElement('article');
    item.className = `entry ${entry.premium ? 'premium-entry' : ''}`.trim();
    item.dataset.id = entry.id;
    item.tabIndex = 0;
    item.addEventListener('click', () => selectEntry(entry.id));

    const image = document.createElement('img');
    image.src = entry.image;
    image.alt = title(entry);
    item.appendChild(image);

    const body = document.createElement('div');
    const tags = document.createElement('div');
    tags.className = 'tags';
    tags.appendChild(makeTag(t(entry.kind)));
    if (entry.premium) tags.appendChild(makeTag(t('premium'), true));
    tags.appendChild(makeTag(entry.duration));
    body.appendChild(tags);

    const name = document.createElement('div');
    name.className = 'entry-title';
    name.textContent = title(entry);
    body.appendChild(name);

    const sub = document.createElement('div');
    sub.className = 'entry-sub';
    sub.textContent = subtitle(entry);
    body.appendChild(sub);

    item.appendChild(body);
    const itemAudio = document.createElement('audio');
    itemAudio.className = 'entry-audio';
    itemAudio.controls = true;
    itemAudio.preload = 'metadata';
    itemAudio.src = entry.audio;
    itemAudio.addEventListener('click', event => event.stopPropagation());
    item.appendChild(itemAudio);

    list.appendChild(item);
  }

  selectEntry(entries[0].id);
}

function selectRoom(roomId) {
  activeRoom = roomId;
  renderHotspots();
  renderRoom();
  document.querySelector('.side').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function selectEntry(entryId) {
  const entry = allEntries().find(item => item.id === String(entryId));
  if (!entry) return;
  activeEntry = entry.id;
  document.querySelectorAll('.entry').forEach(item => {
    item.classList.toggle('active', item.dataset.id === activeEntry);
  });
}

function setZoom(next) {
  zoom = Math.max(0.7, Math.min(2.6, next));
  mapFrame.style.transform = `scale(${zoom})`;
  mapFrame.style.marginRight = `${(zoom - 1) * mapFrame.offsetWidth}px`;
  mapFrame.style.marginBottom = `${(zoom - 1) * mapFrame.offsetHeight}px`;
  document.getElementById('zoomValue').textContent = `${Math.round(zoom * 100)}%`;
}

function setLang(next) {
  lang = next;
  document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
  document.getElementById('langZh').classList.toggle('active', lang === 'zh');
  document.getElementById('langEn').classList.toggle('active', lang === 'en');
  renderShellText();
  if (!entriesFor(activeRoom).length) {
    const fallback = data.rooms.find(room => entriesFor(room.id).length);
    activeRoom = fallback ? fallback.id : activeRoom;
  }
  renderHotspots();
  renderRoom();
}

document.getElementById('zoomIn').addEventListener('click', () => setZoom(zoom + 0.2));
document.getElementById('zoomOut').addEventListener('click', () => setZoom(zoom - 0.2));
document.getElementById('zoomValue').addEventListener('click', () => setZoom(1));
document.getElementById('langZh').addEventListener('click', () => setLang('zh'));
document.getElementById('langEn').addEventListener('click', () => setLang('en'));

function resolveBundledMedia(payload) {
  const media = window.SZM_MEDIA || {};
  const resolved = JSON.parse(JSON.stringify(payload));
  const resolve = value => {
    if (!value || !value.startsWith('media:')) return value;
    const key = value.slice('media:'.length);
    return media[key] || value;
  };
  resolved.mapImage = resolve(resolved.mapImage);
  for (const locale of Object.values(resolved.locales)) {
    for (const entry of locale.entries) {
      entry.audio = resolve(entry.audio);
      entry.image = resolve(entry.image);
    }
  }
  return resolved;
}

data = resolveBundledMedia(window.SZM_TOUR_DATA);
mapImage.src = data.mapImage;
renderShellText();
renderHotspots();
renderRoom();

