import { SUTUN } from './sema.js';
export const cakisir = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const uygunMu = (k, hepsi) => k.x >= 0 && k.y >= 0 && k.x + k.w <= SUTUN && !hepsi.some((o) => o.id !== k.id && cakisir(k, o));
/** Üstten alta, soldan sağa ilk boş yer. */
export function bosYer(k, hepsi) {
  for (let y = 0; ; y++) for (let x = 0; x + k.w <= SUTUN; x++) if (uygunMu({ ...k, x, y }, hepsi)) return { x, y };
}
/** İstenen yer doluysa y ekseninde ilk uygun satıra kaydırır. */
export function yerlestir(k, hepsi) {
  const x = Math.min(Math.max(0, k.x), SUTUN - k.w); let y = Math.max(0, k.y);
  while (!uygunMu({ ...k, x, y }, hepsi)) y++;
  return { x, y };
}
