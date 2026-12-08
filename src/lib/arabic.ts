// হারাকাত ও তাতভীল মুছে ফেলে, আলিফের রূপগুলো এক করে — সার্চের জন্য
export const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function normalizeArabic(s: string): string {
  return s.replace(TASHKEEL, '').replace(/[أإآٱ]/g, 'ا');
}

/** একটি লেখার সব আরবি শব্দ হারাকাতমুক্ত করে ফেরত দেয়; "ال" ছাড়া রূপও যোগ করে */
export function searchTokens(text: string): string {
  const words = normalizeArabic(text).match(/[\u0621-\u064A\u0671-\u06D3]+/g) || [];
  const set = new Set<string>();
  for (const w of words) {
    set.add(w);
    if (w.startsWith('ال') && w.length > 3) set.add(w.slice(2));
    for (const p of ['وال', 'فال', 'بال', 'كال', 'لل']) {
      if (w.startsWith(p) && w.length > p.length + 1) set.add(w.slice(p.length));
    }
  }
  return [...set].join(' ');
}

import { balance } from './rehype-arabic.mjs';

const A = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
const RUN = new RegExp(`[${A}](?:[${A}\\s()،؛؟:\\-–—/!«»٠-٩←→…]*[${A})»])?`, 'g');

/** সাধারণ লেখাকে নিরাপদ HTML বানায় এবং আরবি অংশ <span class="ar"> দিয়ে মোড়ায় */
export function arWrap(s: string): string {
  const esc = s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  RUN.lastIndex = 0;
  while ((m = RUN.exec(esc))) {
    const run = balance(esc, m.index, m[0]);
    RUN.lastIndex = m.index + run.length;
    out += esc.slice(last, m.index) + `<span class="ar" lang="ar" dir="rtl">${run}</span>`;
    last = m.index + run.length;
  }
  return out + esc.slice(last);
}
