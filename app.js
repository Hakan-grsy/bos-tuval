import { SUTUN, dogrula } from './sema.js';
import { niyettenKutu, kutuyuDuzenle } from './niyet.js';
import { bosYer, yerlestir } from './yerlesim.js';
import { modeldenKutu } from './model.js';

const $ = (id) => document.getElementById(id);
const el = (ad, o = {}, ...c) => { const e = document.createElement(ad); for (const [k, v] of Object.entries(o)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...c); return e; };
const SATIR = 84;
const simdi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const depo = { oku: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, yaz: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

let kullanici = null, kutular = [], taslak = null, hedef = null, islem = 0;
const anahtarAdi = () => `bos-tuval:${kullanici}`;

/* ---------- oturum ---------- */
function ac(ad) {
  kullanici = ad.trim().toLocaleLowerCase('tr'); depo.yaz('bos-tuval-oturum', kullanici);
  const v = depo.oku(anahtarAdi()); kutular = [];
  // Kayıt elle bozulmuş olsa bile yalnız geçerli kutular yüklenir.
  for (const { id, x, y, ...t } of Array.isArray(v?.kutular) ? v.kutular.filter((k) => k && typeof k === 'object') : []) {
    const d = dogrula(t); if (!d.ok || typeof id !== 'string') continue;
    kutular.push({ ...d.kutu, id, ...yerlestir({ ...d.kutu, id, x: x | 0, y: y | 0 }, kutular) });
  }
  taslak = hedef = null; $('kim').textContent = `${ad.trim()} · tuval`; $('giris').hidden = true; $('uygulama').hidden = false; soyle(''); ciz(); $('niyet').focus();
}
function kapat() { islem++; kullanici = null; kutular = []; taslak = hedef = null; localStorage.removeItem('bos-tuval-oturum'); $('uygulama').hidden = true; $('giris').hidden = false; $('kullanici').value = ''; $('kullanici').focus(); }
const kaydet = () => { if (!depo.yaz(anahtarAdi(), { ...(depo.oku(anahtarAdi()) ?? {}), kutular })) soyle('Tarayıcı kaydı kabul etmedi; değişiklikler kaybolabilir.', true); };
function soyle(y, hata = false) { $('mesaj').textContent = y; $('mesaj').classList.toggle('hata', hata); }

/* ---------- hazır bileşenler ---------- */
const havaBellek = new Map();
async function havaGetir(sehir) {
  const b = havaBellek.get(sehir); if (b && Date.now() - b.t < 6e5) return b.v;
  const al = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0; return r.json(); };
  const yer = (await al(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=${encodeURIComponent(sehir)}`)).results?.[0];
  if (!yer) return { hata: `“${sehir}” bulunamadı.` };
  const c = (await al(`https://api.open-meteo.com/v1/forecast?latitude=${yer.latitude}&longitude=${yer.longitude}&current=temperature_2m,weather_code,wind_speed_10m`)).current;
  const v = { sicaklik: Math.round(c.temperature_2m), ruzgar: Math.round(c.wind_speed_10m), kod: c.weather_code, yer: yer.name }; havaBellek.set(sehir, { t: Date.now(), v }); return v;
}
const havaAdi = (k) => k === 0 ? 'Açık' : k <= 2 ? 'Parçalı bulutlu' : k === 3 ? 'Kapalı' : k <= 48 ? 'Sisli' : k <= 57 ? 'Çiseleme' : k <= 67 ? 'Yağmurlu' : k <= 77 ? 'Karlı' : k <= 82 ? 'Sağanak' : k <= 86 ? 'Kar sağanağı' : 'Fırtınalı';
const canli = new Set();
const BILESEN = {
  note: (k) => [el('p', { textContent: k.text })],
  todo: (k) => k.items.length ? k.items.map((i) => el('label', { className: 'madde' }, el('input', { type: 'checkbox', checked: i.done, onchange: (e) => { i.done = e.target.checked; if (k !== taslak) kaydet(); } }), el('span', { textContent: i.text }))) : [el('p', { className: 'alt', textContent: 'Liste boş. Düzenle’ye basıp “süt ekle” yaz.' })],
  countdown: (k) => {
    const b = el('div', { className: 'buyuk' }), p = el('progress', { max: 1 });
    canli.add(() => {
      const f = new Date(k.target) - Date.now(); const s = Math.max(0, Math.floor(f / 1000)); const g = Math.floor(s / 86400);
      b.textContent = f <= 0 ? 'Zamanı geldi' : `${g ? g + ' gün ' : ''}${Math.floor(s / 3600) % 24} sa ${Math.floor(s / 60) % 60} dk${g ? '' : ` ${s % 60} sn`}`;
      if (k.progress && k.start) p.value = Math.min(1, Math.max(0, (Date.now() - new Date(k.start)) / (new Date(k.target) - new Date(k.start) || 1)));
    });
    const a = el('div', { className: 'alt', textContent: new Date(k.target).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }) });
    return k.progress && k.start ? [b, a, p] : [b, a];
  },
  clock: (k) => { const b = el('div', { className: 'buyuk' }), a = el('div', { className: 'alt' }); canli.add(() => { const d = new Date(); b.textContent = d.toLocaleTimeString('tr-TR', { timeZone: k.timezone }); a.textContent = d.toLocaleDateString('tr-TR', { timeZone: k.timezone, weekday: 'long', day: 'numeric', month: 'long' }); }); return [b, a]; },
  weather: (k) => {
    const b = el('div', { className: 'buyuk', textContent: '…' }), a = el('div', { className: 'alt', textContent: 'Yükleniyor' });
    havaGetir(k.city).then((v) => { if (v.hata) { b.textContent = '–'; a.textContent = v.hata; } else { b.textContent = `${v.sicaklik}°C`; a.textContent = `${v.yer} · ${havaAdi(v.kod)} · rüzgâr ${v.ruzgar} km/sa · Open-Meteo`; } }).catch(() => { b.textContent = '–'; a.textContent = 'Hava durumu alınamadı.'; });
    return [b, a];
  },
  link: (k) => [el('a', { href: k.url, target: '_blank', rel: 'noopener noreferrer', textContent: k.url.replace(/^https?:\/\//, '') })],
  chart: (k) => { const enc = Math.max(...k.data.map((d) => d.value)) || 1; return [el('div', { className: 'cubuklar', role: 'img', 'aria-label': k.data.map((d) => `${d.label}: ${d.value}`).join(', ') }, ...k.data.map((d) => { const i = el('i'); i.style.height = `${(d.value / enc) * 70}%`; return el('div', {}, String(d.value), i, el('span', { textContent: d.label })); }))]; }
};

/* ---------- tuval ---------- */
const konumla = (e, k) => { for (const a of ['x', 'y', 'w', 'h']) e.style.setProperty(`--${a}`, k[a]); };
function kutuCiz(k) {
  const onizleme = k === taslak;
  const tut = el('div', { className: 'tut' }, el('h2', { textContent: k.title }));
  if (!onizleme) tut.append(el('button', { type: 'button', textContent: 'Düzenle', 'aria-label': `${k.title} kutusunu düzenle`, onclick: () => { hedef = k.id; taslak = null; islem++; soyle(''); ciz(); $('niyet').focus(); } }), el('button', { type: 'button', textContent: 'Sil', 'aria-label': `${k.title} kutusunu sil`, onclick: () => sil(k) }));
  const boy = el('div', { className: 'boyut' });
  const e = el('section', { className: `kutu${onizleme ? ' onizleme' : ''}${hedef === k.id ? ' hedefte' : ''}`, tabIndex: 0, 'aria-label': `${k.title}. Ok tuşları taşır, Shift ve ok tuşları boyutlandırır.` }, el('div', { className: 'ic' }, tut, el('div', { className: 'govde' }, ...BILESEN[k.type](k)), boy));
  e.dataset.id = k.id; e.style.setProperty('--renk', `var(--${k.color})`); konumla(e, k);
  surukle(tut, e, k, (d, b) => ({ x: b.x + d.x, y: b.y + d.y })); surukle(boy, e, k, (d, b) => ({ w: b.w + d.x, h: b.h + d.y }));
  e.addEventListener('keydown', (o) => {
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[o.key] ?? []; if (x === undefined || o.target !== e) return;
    o.preventDefault(); birak(k, sinirla(k, o.shiftKey ? { w: k.w + x, h: k.h + y } : { x: k.x + x, y: k.y + y })); document.querySelector(`[data-id="${k.id}"]`)?.focus();
  });
  return e;
}
function sinirla(k, d) { const y = { ...k, ...d }; y.w = Math.min(SUTUN - k.x, Math.max(2, y.w)); y.h = Math.min(8, Math.max(1, y.h)); y.x = Math.min(SUTUN - y.w, Math.max(0, y.x)); y.y = Math.max(0, y.y); return y; }
function birak(k, y) {
  if ('x' in y) Object.assign(k, { x: y.x, y: y.y, w: y.w, h: y.h });
  // Bırakılan kutu yerini alır; çakışanlar aşağı kayar.
  const yer = [k]; for (const o of kutular.filter((o) => o !== k && !(taslak?.yerine === o.id)).sort((a, b) => a.y - b.y || a.x - b.x)) { Object.assign(o, yerlestir(o, yer)); yer.push(o); }
  if (k !== taslak || kutular.length) kaydet(); ciz();
}
function surukle(tutamac, e, k, hesap) {
  tutamac.addEventListener('pointerdown', (o) => {
    if (o.button || o.target.closest('button') || matchMedia('(max-width:700px)').matches) return;
    o.preventDefault(); tutamac.setPointerCapture(o.pointerId); e.classList.add('tutuldu');
    const bas = { ...k }, x0 = o.clientX, y0 = o.clientY + scrollY, sut = $('tuval').clientWidth / SUTUN; let son = bas;
    const git = (m) => { son = sinirla(bas, hesap({ x: Math.round((m.clientX - x0) / sut), y: Math.round((m.clientY + scrollY - y0) / SATIR) }, bas)); konumla(e, son); };
    const bit = (m) => { tutamac.removeEventListener('pointermove', git); tutamac.removeEventListener('pointerup', bit); tutamac.removeEventListener('pointercancel', bit); birak(k, m.type === 'pointercancel' ? bas : son); };
    tutamac.addEventListener('pointermove', git); tutamac.addEventListener('pointerup', bit); tutamac.addEventListener('pointercancel', bit);
  });
}
function ciz() {
  canli.clear();
  const gorunen = kutular.filter((k) => k.id !== taslak?.yerine); if (taslak) gorunen.push(taslak);
  gorunen.sort((a, b) => a.y - b.y || a.x - b.x);
  $('tuval').replaceChildren(...gorunen.map(kutuCiz));
  $('tuval').style.height = `${Math.max(0, ...gorunen.map((k) => k.y + k.h)) * SATIR + 90}px`;
  $('bosYazi').hidden = gorunen.length > 0; $('onay').hidden = !taslak;
  const h = kutular.find((k) => k.id === hedef); $('hedef').hidden = !h || !!taslak;
  if (h) $('hedef').firstElementChild.textContent = `“${h.title}” kutusunda ne değişsin?`;
  $('niyet').placeholder = h ? 'mavi yap, büyüt, başlığı … yap' : 'Final sınavıma geri sayım, 15 Ocak 09:00';
  canli.forEach((f) => f());
}
setInterval(() => canli.forEach((f) => f()), 1000);

function sil(k) {
  const i = kutular.indexOf(k); kutular.splice(i, 1); if (hedef === k.id) hedef = null; if (taslak?.yerine === k.id) taslak = null; kaydet(); ciz();
  soyle(''); $('mesaj').append(`“${k.title}” silindi. `, el('button', { type: 'button', textContent: 'Geri al', onclick: () => { Object.assign(k, yerlestir(k, kutular)); kutular.push(k); kaydet(); ciz(); soyle(''); } }));
}

/* ---------- niyet ---------- */
$('niyetForm').addEventListener('submit', async (o) => {
  o.preventDefault(); const metin = $('niyet').value.trim(); if (!metin) return;
  const no = ++islem; const eski = kutular.find((k) => k.id === hedef); taslak = null;
  let tanim; if (eski) { const { id, x, y, ...t } = eski; tanim = t; }
  const anahtar = depo.oku(anahtarAdi())?.anahtar; let r, uyari = '';
  if (anahtar) {
    soyle('Kutu hazırlanıyor…'); $('gonder').disabled = true;
    r = await modeldenKutu({ metin, simdi: simdi(), mevcut: tanim, anahtar }); $('gonder').disabled = false;
    if (no !== islem) return;
    if (r.hata) { uyari = `${r.hata} Yerleşik kuralları kullandım. `; r = null; }
  }
  r ??= eski ? kutuyuDuzenle(tanim, metin, simdi()) : niyettenKutu(metin, simdi());
  const d = r.tanim ? dogrula(r.tanim) : null;
  if (!d?.ok) { soyle(uyari + (r.soru ?? `Kutu oluşturulamadı: ${d.hata}.`), true); ciz(); return; }
  const diger = kutular.filter((k) => k !== eski);
  taslak = { ...d.kutu, id: 'taslak', yerine: eski?.id }; Object.assign(taslak, eski ? yerlestir({ ...taslak, x: eski.x, y: eski.y }, diger) : bosYer(taslak, diger));
  soyle(uyari); $('niyet').value = ''; ciz(); document.querySelector('.onizleme').scrollIntoView({ block: 'center' }); $('evet').focus({ preventScroll: true });
});
$('evet').addEventListener('click', () => {
  if (!taslak) return; const { yerine, ...k } = taslak; k.id = yerine ?? crypto.randomUUID();
  const i = kutular.findIndex((x) => x.id === yerine); if (i >= 0) kutular[i] = k; else kutular.push(k);
  taslak = hedef = null; soyle(''); kaydet(); ciz(); $('niyet').focus({ preventScroll: true });
});
$('hayir').addEventListener('click', () => { const d = taslak?.yerine; taslak = hedef = null; soyle(d ? 'Kutu eski hâlinde kaldı.' : 'Kutu saklanmadı.'); ciz(); $('niyet').focus(); });
$('hedefSil').addEventListener('click', () => { hedef = null; ciz(); });

const Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Tanima) { $('ses').hidden = false; $('ses').addEventListener('click', () => { const t = new Tanima(); t.lang = 'tr-TR'; t.onresult = (e) => { $('niyet').value = e.results[0][0].transcript; soyle(''); $('niyetForm').requestSubmit(); }; t.onerror = () => soyle('Ses alınamadı. Mikrofon iznini kontrol et ya da yaz.', true); soyle('Dinliyorum…'); try { t.start(); } catch { soyle('Ses başlatılamadı.', true); } }); }

$('girisForm').addEventListener('submit', (o) => { o.preventDefault(); if ($('kullanici').value.trim().length > 1) ac($('kullanici').value); });
$('cikis').addEventListener('click', kapat);
$('ayarAc').addEventListener('click', () => { $('anahtar').value = depo.oku(anahtarAdi())?.anahtar ?? ''; $('ayar').returnValue = ''; $('ayar').showModal(); });
$('ayar').addEventListener('close', () => { const d = $('ayar').returnValue; const v = depo.oku(anahtarAdi()) ?? { kutular }; if (d === 'kaydet') v.anahtar = $('anahtar').value.trim(); else if (d === 'sil') delete v.anahtar; else return; depo.yaz(anahtarAdi(), v); $('anahtar').value = ''; soyle(v.anahtar ? 'Anahtar kaydedildi.' : 'Anahtar yok; yerleşik kurallar kullanılacak.'); });

const son = depo.oku('bos-tuval-oturum'); if (typeof son === 'string' && son) ac(son); else $('giris').hidden = false;
