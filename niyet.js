// Türkçe niyet → kutu tanımı (kural katmanı). Ağ yok, saat dışarıdan verilir: aynı girdi, aynı çıktı.
import { TURLER, guvenliUrl } from './sema.js';

const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
/** Uzunluğu korur; böylece sade metindeki konum asıl metinde de geçerlidir. */
export const sade = (s) => [...s].map((c) => { const k = c.toLocaleLowerCase('tr'); return HARF[k] ?? (k.length === c.length ? k : c); }).join('');
const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const RENK = { sari: 'sari', mavi: 'mavi', yesil: 'yesil', pembe: 'pembe', beyaz: 'beyaz' };
const DILIM = { londra: 'Europe/London', 'new york': 'America/New_York', tokyo: 'Asia/Tokyo', berlin: 'Europe/Berlin', paris: 'Europe/Paris', dubai: 'Asia/Dubai', istanbul: 'Europe/Istanbul', samsun: 'Europe/Istanbul', turkiye: 'Europe/Istanbul' };
const iki = (n) => String(n).padStart(2, '0');
const buyut = (s) => (s ? s[0].toLocaleUpperCase('tr') + s.slice(1) : s);
const yerel = (d) => `${d.getUTCFullYear()}-${iki(d.getUTCMonth() + 1)}-${iki(d.getUTCDate())}`;

/** simdi: yerel saat, "2026-12-23T20:00" */
export function tarihBul(metin, simdi) {
  const m = sade(metin); const bugun = new Date(simdi.slice(0, 10) + 'T00:00:00Z');
  let gun = null, r;
  const kur = (y, a, g) => { const d = new Date(Date.UTC(y, a - 1, g)); return d.getUTCMonth() === a - 1 && d.getUTCDate() === g ? yerel(d) : null; };
  const yilsiz = (a, g) => { const y = bugun.getUTCFullYear(); const t = kur(y, a, g); return t && t < simdi.slice(0, 10) ? kur(y + 1, a, g) : t; };
  if ((r = m.match(/\b(\d{4})-(\d\d)-(\d\d)\b/))) gun = kur(+r[1], +r[2], +r[3]);
  else if ((r = m.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/))) gun = kur(+r[3], +r[2], +r[1]);
  else if ((r = m.match(new RegExp(`\\b(\\d{1,2}) (${AYLAR.join('|')})[a-z']*(?: (\\d{4}))?`)))) { const a = AYLAR.indexOf(r[2]) + 1; gun = r[3] ? kur(+r[3], a, +r[1]) : yilsiz(a, +r[1]); }
  else if ((r = m.match(/\b(\d{1,3}) (gun|hafta)/))) gun = yerel(new Date(+bugun + r[1] * (r[2] === 'hafta' ? 7 : 1) * 864e5));
  else if (/\byarin/.test(m)) gun = yerel(new Date(+bugun + 864e5));
  else if (/\bbugun/.test(m)) gun = yerel(bugun);
  else if (/\byilbasi/.test(m)) gun = kur(bugun.getUTCFullYear() + 1, 1, 1);
  if (!gun) return null;
  const s = m.match(/\b([01]?\d|2[0-3])[:](\d\d)\b/) ?? m.match(/\bsaat ([01]?\d|2[0-3])\b/);
  return `${gun}T${iki(s?.[1] ?? 0)}:${s?.[2] ?? '00'}`;
}

const parcala = (s) => s.split(/\s*[,;\n]\s*|\s+ve\s+/i).map((x) => x.trim()).filter(Boolean).slice(0, 30);
const ikiNokta = (s) => { const r = s.match(/:(?!\/\/|\d\d\b)\s*([\s\S]+)$/); return r ? r[1].trim() : ''; };
const sehirAyikla = (metin) => {
  const kirp = metin.replace(/[’'](da|de|ta|te|nın|nin|nun|nün|ın|in|un|ün|daki|deki)\b/gi, ' ');
  const at = /^(hava|havasi|durumu|durumunu|nasil|bugun|bugunku|yarin|goster|ekle|koy|sicaklik|sicakligi|icin|kac|derece|bir|kutu|kutusu|bana|istiyorum|lutfen|su|an|anki|tuvale|sayfaya)$/;
  return buyut(kirp.split(/[\s,.?!]+/).filter((k) => k && !at.test(sade(k))).slice(0, 3).join(' '));
};
const baslikGeri = (metin) => {
  const at = /^(geri|sayim|sayimi|sayac|sayaci|koy|ekle|yap|kac|gun|gunu|kaldi|kalan|ne|kadar|tarihine|tarihi|tarihinde|saat|saatte|bir|bana|icin|hafta|sonra|sonraki|yarin|bugun|lutfen|olsun|istiyorum|tarih|sari|mavi|yesil|pembe|beyaz)$/;
  const k = metin.replace(/\d{1,2}[:]\d\d|\d+[./-]\d+[./-]\d+/g, ' ').replace(/[’'][a-zçğıöşü]+/gi, '').split(/[\s,.?!:]+/)
    .filter((x) => { const s = sade(x); return x && !/^\d+$/.test(s) && !at.test(s) && !AYLAR.some((a) => s === a || new RegExp(`^${a}(ta|te|da|de|a|e)$`).test(s)); });
  // "sınavıma" → "sınavım", "teslimine" → "teslimi"
  return buyut(k.slice(0, 5).join(' ').replace(/([ıiuü]m)[ae]$/, '$1').replace(/([ıiuü])n[ae]$/, '$1')).slice(0, 60);
};

/** → {tanim} ya da {soru: 'eksik bilgi mesajı'} */
export function niyettenKutu(metin, simdi) {
  const s = metin.trim(); const m = sade(s);
  const renk = Object.keys(RENK).find((r) => new RegExp(`\\b${r}\\b`).test(m));
  const ver = (t) => ({ tanim: renk ? { ...t, color: RENK[renk] } : t });
  const url = s.match(/\bhttps?:\/\/[^\s]+|\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|edu|gov|io|dev|app|tr|me)(?:\/[^\s]*)?/i)?.[0];
  if (url && !/\bnot\b/.test(m)) {
    const tamUrl = /^https?:/i.test(url) ? url : `https://${url}`;
    if (guvenliUrl(tamUrl)) return ver({ type: 'link', title: new URL(tamUrl).hostname.replace(/^www\./, '').slice(0, 60), url: tamUrl });
  }
  if (/\b(geri say|sayac|kac gun|ne kadar kaldi|kalan)/.test(m)) {
    const t = tarihBul(s, simdi);
    if (!t) return { soru: 'Hangi tarihe sayayım? Örneğin “Final sınavıma geri sayım, 15 Ocak 09:00”.' };
    return ver({ type: 'countdown', title: baslikGeri(s) || 'Geri sayım', target: t, start: simdi, progress: /ilerleme|cubuk|cubug/.test(m) });
  }
  if (/\b(hava|sicaklik|sicaklig)/.test(m)) {
    const c = sehirAyikla(s);
    return c ? ver({ type: 'weather', title: `${c} hava durumu`.slice(0, 60), city: c }) : { soru: 'Hangi şehrin havası? Örneğin “Samsun hava durumu”.' };
  }
  if (/\b(grafik|grafig|cizelge)/.test(m)) {
    const data = [...(ikiNokta(s) || s).matchAll(/([a-zçğıöşü][a-zçğıöşü ]{0,22}?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/gi)].map((x) => ({ label: buyut(x[1].trim()), value: +x[2].replace(',', '.') })).slice(0, 12);
    return data.length > 1 ? ver({ type: 'chart', title: buyut(s.split(/\s*(?:grafi|:)/i)[0].trim()).slice(0, 60) || 'Grafik', data }) : { soru: 'Değerleri de yaz. Örneğin “Çalışma grafiği: Pzt 2, Sal 3, Çar 1”.' };
  }
  if (/\b(yapilacak|todo|liste|alinacak|gorev)/.test(m))
    return ver({ type: 'todo', title: /alisveris|alinacak|market/.test(m.split(":")[0]) ? 'Alışveriş listesi' : /bugun/.test(m) ? 'Bugün yapılacaklar' : 'Yapılacaklar', items: parcala(ikiNokta(s)) });
  if (/\bsaat/.test(m)) {
    const y = Object.keys(DILIM).find((k) => m.includes(k));
    return ver({ type: 'clock', title: y ? `${buyut(y === 'turkiye' ? 'Türkiye' : y === 'istanbul' ? 'İstanbul' : y === 'new york' ? 'New York' : y)} saati` : 'Saat', timezone: DILIM[y] ?? 'Europe/Istanbul' });
  }
  if (/\b(not|hatirlat|yaz)/.test(m)) {
    const g = ikiNokta(s) || s.replace(/\b(not (al|ekle|yaz|tut)|bana|hatırlat|not)\b\s*/gi, '').trim();
    return g ? ver({ type: 'note', title: 'Not', text: g.slice(0, 600) }) : { soru: 'Notta ne yazsın? Örneğin “Not: kütüphane kitabını geri ver”.' };
  }
  return { soru: `Bunu bir kutuya çeviremedim. Yapabildiklerim: ${Object.values(TURLER).map((t) => t.ad.toLocaleLowerCase('tr')).join(', ')}.` };
}

/** Var olan kutuyu yeni istekle değiştirir. */
export function kutuyuDuzenle(kutu, metin, simdi) {
  const s = metin.trim(); const m = sade(s); const y = structuredClone(kutu); let oldu = false;
  const yap = (f) => { f(); oldu = true; };
  if (/\b(buyut|buyuk|genislet)/.test(m)) yap(() => { y.w = Math.min(12, y.w + 1); y.h = Math.min(8, y.h + 1); });
  if (/\b(kucult|kucuk|daralt)/.test(m)) yap(() => { y.w = Math.max(2, y.w - 1); y.h = Math.max(1, y.h - 1); });
  const renk = Object.keys(RENK).find((r) => new RegExp(`\\b${r}\\b`).test(m));
  if (renk) yap(() => { y.color = renk; });
  const b = s.match(/(?:başlığı|başlık|adı|adını)\s*[:“"]?\s*(.+?)["”]?(?:\s+(?:yap|olsun|koy))?$/i);
  if (b && b[1]) return { tanim: { ...y, title: buyut(b[1].trim()).slice(0, 60) } };
  if (y.type === 'countdown') {
    if (/ilerleme|cubuk|cubug/.test(m)) yap(() => { y.progress = !/kaldir|sil|cikar/.test(m); if (y.progress) { y.start ??= simdi; y.h = Math.max(2, y.h); } });
    const t = tarihBul(s, simdi); if (t) yap(() => { y.target = t; });
  }
  if (y.type === 'todo' && !oldu) {
    const sil = s.match(/^(.+?)\s+(?:sil|çıkar|kaldır)$/i), ek = ikiNokta(s) || s.match(/^(.+?)\s+ekle$/i)?.[1];
    if (sil) { const n = y.items.length; const a = sade(sil[1]).replace(/['’].*$/, ''); y.items = y.items.filter((i) => !sade(i.text).includes(a)); oldu = y.items.length < n; }
    else if (ek) yap(() => { y.items.push(...parcala(ek).map((text) => ({ text, done: false }))); });
  }
  if (y.type === 'note' && !oldu) { const ek = ikiNokta(s) || s.match(/^(.+?)\s+ekle$/i)?.[1]; if (ek) yap(() => { y.text = /\bekle/.test(m) ? `${y.text}\n${ek}` : ek; }); }
  if (y.type === 'weather' && !oldu) { const c = sehirAyikla(s.replace(/\b(yap|olsun|değiştir|çevir)\b/gi, '')); if (c) yap(() => { y.city = c; y.title = `${c} hava durumu`.slice(0, 60); }); }
  if (y.type === 'clock' && !oldu) { const d = Object.keys(DILIM).find((k) => m.includes(k)); if (d) yap(() => { y.timezone = DILIM[d]; y.title = `${buyut(d)} saati`; }); }
  if (['link', 'chart'].includes(y.type) && !oldu) { const r = niyettenKutu(y.type === 'chart' ? `grafik: ${ikiNokta(s) || s}` : s, simdi); if (r.tanim?.type === y.type) yap(() => { if (y.type === 'link') y.url = r.tanim.url; else y.data = r.tanim.data; }); }
  const ornek = { todo: '“süt ekle”', countdown: '“ilerleme çubuğu ekle”', note: '“ekle: saat 5’te”', weather: '“Ankara yap”', clock: '“Tokyo yap”', link: 'yeni adres', chart: '“Pzt 4, Sal 5”' }[y.type];
  return oldu ? { tanim: y } : { soru: `Bu değişikliği anlayamadım. Deneyebilirsin: ${ornek}, “büyüt”, “mavi yap”, “başlığı … yap”.` };
}
