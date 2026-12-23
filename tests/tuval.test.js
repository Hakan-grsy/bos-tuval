import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dogrula, tarihMi } from '../sema.js';
import { niyettenKutu, kutuyuDuzenle, tarihBul } from '../niyet.js';
import { bosYer, yerlestir, uygunMu } from '../yerlesim.js';
import { modeldenKutu, istekGovdesi } from '../model.js';
const { simdi, ornekler } = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));

for (const { s, b } of ornekler) test(`golden: ${s}`, () => {
  const r = niyettenKutu(s, simdi);
  if (b.soru) return assert.ok(r.soru);
  assert.ok(r.tanim, r.soru); const d = dogrula(r.tanim); assert.ok(d.ok, d.hata);
  const { n, ...alan } = b; for (const k in alan) assert.equal(d.kutu[k], alan[k], k);
  if (n) assert.equal((d.kutu.items ?? d.kutu.data).length, n);
});
test('şema: zararlı ve bozuk tanımlar reddedilir', () => {
  for (const x of [null, [], 'x', { type: 'html' }, { type: 'constructor' }, { type: 'note', text: 'a', onclick: 'x' }, { type: 'link', url: 'javascript:alert(1)' }, { type: 'countdown', target: '2027-02-31T09:00' }, { type: 'note', text: 'a', w: 99 }, { type: 'chart', data: [{ label: 'a', value: NaN }, { label: 'b', value: 1 }] }])
    assert.equal(dogrula(x).ok, false, JSON.stringify(x));
});
test('tarih: geçmiş gün gelecek yıla kayar, olmayan gün reddedilir', () => {
  assert.equal(tarihBul('5 Mart', simdi), '2027-03-05T00:00'); assert.equal(tarihBul('31.02.2027', simdi), null);
  assert.ok(tarihMi('2027-01-15T09:00'));
});
test('düzenleme', () => {
  const g = dogrula({ type: 'countdown', target: '2027-01-15T09:00' }).kutu;
  const p = kutuyuDuzenle(g, 'geri sayıma ilerleme çubuğu ekle', simdi).tanim; assert.equal(p.progress, true); assert.equal(p.target, g.target); assert.equal(g.progress, false);
  const l = dogrula({ type: 'todo', items: ['ekmek'] }).kutu;
  assert.deepEqual(kutuyuDuzenle(l, 'süt ekle', simdi).tanim.items.map((i) => i.text), ['ekmek', 'süt']);
  assert.equal(kutuyuDuzenle(l, 'ekmek sil', simdi).tanim.items.length, 0);
  assert.equal(kutuyuDuzenle(l, 'büyüt', simdi).tanim.w, l.w + 1);
  assert.equal(kutuyuDuzenle(l, 'başlığı Market yap', simdi).tanim.title, 'Market');
  assert.ok(kutuyuDuzenle(l, 'zzz', simdi).soru);
});
test('yerleşim: kutular üst üste binmez', () => {
  const h = []; for (let i = 0; i < 12; i++) { const k = { id: i, w: 2 + (i % 4), h: 1 + (i % 3) }; Object.assign(k, bosYer(k, h)); assert.ok(uygunMu(k, h)); h.push(k); }
  assert.ok(uygunMu({ id: 99, w: 4, h: 2, ...yerlestir({ id: 99, x: 11, y: 0, w: 4, h: 2 }, h) }, h));
});
test('model: hata, zaman aşımı, bozuk ve geçersiz çıktı güvenle döner', async () => {
  const c = (getir, sure) => modeldenKutu({ metin: 'x', simdi, anahtar: 'test', getir, sure });
  const y = (t) => async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: t }] } }] }) });
  assert.match((await c(async () => ({ ok: false, status: 429 }))).hata, /kota/);
  assert.match((await c(async () => { throw new TypeError('ağ'); })).hata, /ulaşılamadı/);
  assert.match((await c((_, o) => new Promise((_, r) => o.signal.addEventListener('abort', () => r(o.signal.reason))), 20)).hata, /zamanında/);
  assert.match((await c(y('{bozuk'))).hata, /bozuk/); assert.match((await c(y('{"type":"html"}'))).hata, /geçersiz/);
  assert.equal((await c(y('{"type":"note","title":"A","text":"B"}'))).tanim.text, 'B');
  assert.equal(istekGovdesi('x', simdi).generationConfig.temperature, 0);
});
