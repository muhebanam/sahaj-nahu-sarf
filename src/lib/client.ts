// ব্রাউজারে চলা ছোট ছোট সুবিধা: ডার্ক মোড, অফলাইন, অগ্রগতি, হারাকাত টগল

const DONE_KEY = 'sns-done';

/* ---------- ডার্ক মোড ---------- */
export function initTheme() {
  const btn = document.getElementById('theme-btn');
  const root = document.documentElement;
  const paint = () => {
    if (btn) btn.textContent = root.dataset.theme === 'dark' ? '☀️' : '🌙';
  };
  paint();
  btn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('sns-theme', root.dataset.theme); } catch {}
    paint();
  });
  // প্রিন্টের সময় সবসময় সাদা পটভূমি ও ভাঁজ করা অংশ খোলা
  let before = '';
  let closedFolds: HTMLDetailsElement[] = [];
  addEventListener('beforeprint', () => {
    before = root.dataset.theme || '';
    root.dataset.theme = 'light';
    closedFolds = [...document.querySelectorAll<HTMLDetailsElement>('details.lesson-fold:not([open])')];
    closedFolds.forEach((d) => { d.open = true; });
  });
  addEventListener('afterprint', () => {
    if (before) root.dataset.theme = before;
    closedFolds.forEach((d) => { d.open = false; });
    closedFolds = [];
  });
}

/* ---------- অফলাইন (PWA) ---------- */
export function registerSW() {
  if (!('serviceWorker' in navigator) || location.hostname === 'localhost' && location.port === '4321') return;
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '') + '/';
  addEventListener('load', () => {
    navigator.serviceWorker.register(base + 'sw.js', { scope: base }).catch(() => {});
  });
}

/* ---------- অগ্রগতি ---------- */
export function getDone(): string[] {
  try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch { return []; }
}
export function setDone(slug: string, done: boolean) {
  const s = new Set(getDone());
  done ? s.add(slug) : s.delete(slug);
  try { localStorage.setItem(DONE_KEY, JSON.stringify([...s])); } catch {}
  document.dispatchEvent(new CustomEvent('sns-progress'));
}
export const bnNum = (n: number | string) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

/** data-done-btn="slug" লেখা সব বোতামকে টিক-বোতাম বানায় */
export function initCheckButtons() {
  const sync = () => {
    const done = new Set(getDone());
    document.querySelectorAll<HTMLButtonElement>('[data-done-btn]').forEach((b) => {
      const on = done.has(b.dataset.doneBtn!);
      b.setAttribute('aria-pressed', String(on));
      const label = b.querySelector('[data-label]');
      if (label) label.textContent = on ? 'সম্পন্ন হয়েছে ✓' : 'পাঠ সম্পন্ন হিসেবে চিহ্নিত করুন';
    });
  };
  document.querySelectorAll<HTMLButtonElement>('[data-done-btn]').forEach((b) =>
    b.addEventListener('click', () => setDone(b.dataset.doneBtn!, b.getAttribute('aria-pressed') !== 'true')),
  );
  document.addEventListener('sns-progress', sync);
  sync();
}

/* ---------- হারাকাত টগল ---------- */
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const originals = new WeakMap<Text, string>();

export function applyHarakat(root: Element, show: boolean) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const t = n as Text;
    if (show) {
      const o = originals.get(t);
      if (o !== undefined) t.data = o;
    } else if (TASHKEEL.test(t.data)) {
      TASHKEEL.lastIndex = 0;
      if (!originals.has(t)) originals.set(t, t.data);
      t.data = t.data.replace(TASHKEEL, '');
    }
    TASHKEEL.lastIndex = 0;
  }
}

export function isHarakatShown(): boolean {
  try { return localStorage.getItem('sns-harakat') !== 'off'; } catch { return true; }
}

export function initHarakatToggle() {
  const btn = document.getElementById('harakat-btn');
  const area = document.querySelector('main');
  if (!btn || !area) return;
  let show = true;
  try { show = localStorage.getItem('sns-harakat') !== 'off'; } catch {}
  const paint = () => {
    btn.setAttribute('aria-pressed', String(!show));
    btn.innerHTML = show ? 'হারাকাত লুকান <span lang="ar" class="ar">ـَ</span>' : 'হারাকাত দেখান <span lang="ar" class="ar">ـَ</span>';
  };
  if (!show) applyHarakat(area, false);
  paint();
  btn.addEventListener('click', () => {
    show = !show;
    applyHarakat(area, show);
    try { localStorage.setItem('sns-harakat', show ? 'on' : 'off'); } catch {}
    paint();
  });
}
