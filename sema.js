// Kutu kataloğu ve doğrulama. Model de kural da yalnız bu türleri seçebilir; HTML üretilemez.
export const SUTUN = 12;
export const TURLER = {
  note: { ad: 'Not', w: 3, h: 2 }, todo: { ad: 'Yapılacaklar', w: 3, h: 3 }, countdown: { ad: 'Geri sayım', w: 4, h: 2 },
  clock: { ad: 'Saat', w: 3, h: 2 }, weather: { ad: 'Hava durumu', w: 3, h: 2 }, link: { ad: 'Bağlantı', w: 3, h: 1 }, chart: { ad: 'Grafik', w: 4, h: 3 }
};
export const RENKLER = ['sari', 'mavi', 'yesil', 'pembe', 'beyaz'];
const ALANLAR = ['type', 'title', 'color', 'w', 'h', 'text', 'items', 'target', 'progress', 'start', 'city', 'timezone', 'url', 'data'];

const yazi = (v, n) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
const tam = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const tarihMi = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v + 'Z').toISOString().startsWith(v);
const dilim = (v) => { try { new Intl.DateTimeFormat('tr', { timeZone: v }); return true; } catch { return false; } };
export const guvenliUrl = (v) => { try { const u = new URL(v); return ['https:', 'http:'].includes(u.protocol) && !u.username; } catch { return false; } };

/** Geçerliyse {ok:true, kutu}, değilse {ok:false, hata}. Fazla alan reddedilir. */
export function dogrula(ham) {
  const h = (hata) => ({ ok: false, hata });
  if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return h('Tanım bir nesne değil');
  if (!Object.hasOwn(TURLER, ham.type)) return h('Bilinmeyen kutu türü');
  const fazla = Object.keys(ham).find((k) => !ALANLAR.includes(k));
  if (fazla) return h(`Beklenmeyen alan: ${fazla}`);
  const t = TURLER[ham.type];
  const k = { type: ham.type, title: ham.title ?? t.ad, color: ham.color ?? 'beyaz', w: ham.w ?? t.w, h: ham.h ?? t.h };
  if (!yazi(k.title, 60)) return h('Başlık boş ya da çok uzun');
  if (!RENKLER.includes(k.color)) return h('Bilinmeyen renk');
  if (!tam(k.w, 2, SUTUN) || !tam(k.h, 1, 8)) return h('Boyut sınır dışında');
  switch (k.type) {
    case 'note': if (!yazi(ham.text, 600)) return h('Not metni boş ya da çok uzun'); k.text = ham.text; break;
    case 'todo':
      if (!Array.isArray(ham.items) || ham.items.length > 30) return h('Liste geçersiz');
      k.items = ham.items.map((i) => (typeof i === 'string' ? { text: i, done: false } : { text: i?.text, done: i?.done === true }));
      if (!k.items.every((i) => yazi(i.text, 120))) return h('Liste maddesi geçersiz'); break;
    case 'countdown':
      if (!tarihMi(ham.target)) return h('Geri sayım tarihi geçersiz');
      k.target = ham.target; k.progress = ham.progress === true;
      if (ham.start != null) { if (!tarihMi(ham.start)) return h('Başlangıç tarihi geçersiz'); k.start = ham.start; } break;
    case 'clock': k.timezone = ham.timezone ?? 'Europe/Istanbul'; if (typeof k.timezone !== 'string' || !dilim(k.timezone)) return h('Saat dilimi geçersiz'); break;
    case 'weather': if (!yazi(ham.city, 60)) return h('Şehir eksik'); k.city = ham.city; break;
    case 'link': if (!guvenliUrl(ham.url)) return h('Bağlantı adresi geçersiz'); k.url = ham.url; break;
    case 'chart':
      if (!Array.isArray(ham.data) || ham.data.length < 2 || ham.data.length > 12) return h('Grafik 2 ile 12 arası değer ister');
      if (!ham.data.every((d) => yazi(d?.label, 24) && Number.isFinite(d.value) && d.value >= 0)) return h('Grafik değeri geçersiz');
      k.data = ham.data.map(({ label, value }) => ({ label, value }));
  }
  return { ok: true, kutu: k };
}
