// তাশজীরের উন্নত "ইন্টারঅ্যাক্টিভ ভিউ" (markmap, MIT লাইসেন্স)।
// শুধু বোতামে চাপ দিলে lazy import হয়, তাই পাঠের পাতা হালকা থাকে।
import { Markmap } from 'markmap-view';
import { normalizeArabic } from './arabic';
import { applyHarakat, isHarakatShown, bnNum } from './client';
import type { Term } from '../data/glossary';

export interface OpenOptions {
  recall?: boolean;
  title?: string;
}

interface PureNode {
  content: string;
  children: PureNode[];
  payload?: { fold?: number };
  // মেটাডেটা (সার্চ ও ব্রেডক্রাম্বের জন্য)
  _id: number;
  _plain: string;
  _norm: string;
  _depth: number;
  _parent?: PureNode | null;
}

function getColors(): string[] {
  const s = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => s.getPropertyValue(name).trim() || fb;
  return [v('--red', '#c0392b'), v('--blue', '#1e5fa8'), v('--green', '#1d7f47'), v('--red', '#c0392b'), v('--gold', '#b8860b')];
}

function nodeHTML(li: Element, id: number, depth: number, isLeaf: boolean): { html: string; plain: string } {
  const node = li.querySelector(':scope > .node');
  if (!node) return { html: '', plain: '' };
  const clone = node.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.sep').forEach((s) => (s.textContent = ' — '));
  const dir = node.getAttribute('dir') || 'rtl';
  const plain = (clone.textContent || '').replace(/\s+/g, ' ').trim();
  const leafAttr = isLeaf ? ' data-leaf="1"' : '';
  const rootAttr = depth === 0 ? ' data-root="1"' : '';
  return {
    html: `<span class="mm-node" data-mid="${id}" data-depth="${depth}"${leafAttr}${rootAttr} dir="${dir}">${clone.innerHTML}</span>`,
    plain,
  };
}

export function treeFromTashjir(t: Element): { root: PureNode; byId: Map<number, PureNode>; maxDepth: number } {
  let seq = 0;
  let maxDepth = 0;
  const byId = new Map<number, PureNode>();

  const fromList = (ul: Element | null, depth: number, parent: PureNode | null): PureNode[] => {
    if (!ul) return [];
    return [...ul.children]
      .filter((c) => c.tagName === 'LI')
      .map((li) => {
        const id = ++seq;
        maxDepth = Math.max(maxDepth, depth);
        const subUl = li.querySelector(':scope > ul');
        const hasKids = !!(subUl && subUl.children.length > 0);
        const { html, plain } = nodeHTML(li, id, depth, !hasKids);
        const node: PureNode = {
          content: html,
          children: [],
          _id: id,
          _plain: plain,
          _norm: normalizeArabic(plain).toLowerCase(),
          _depth: depth,
          _parent: parent,
        };
        byId.set(id, node);
        node.children = fromList(subUl, depth + 1, node);
        return node;
      });
  };

  const top = fromList(t.querySelector(':scope > ul'), 0, null);
  if (top.length === 1) return { root: top[0], byId, maxDepth };

  const root: PureNode = {
    content: '<span class="mm-node" data-mid="0" data-depth="0" data-root="1" dir="rtl">তাশজীর</span>',
    children: top,
    _id: 0,
    _plain: 'তাশজীর',
    _norm: 'তাশজীর',
    _depth: 0,
    _parent: null,
  };
  top.forEach((c) => (c._parent = root));
  byId.set(0, root);
  return { root, byId, maxDepth: maxDepth + 1 };
}

let overlay: HTMLElement | null = null;
let mm: Markmap | null = null;
let lastFocus: HTMLElement | null = null;
let state: {
  root: PureNode;
  byId: Map<number, PureNode>;
  maxDepth: number;
  expandDepth: number; // -1 = সব খোলা
  fontScale: number;
  rtl: boolean;
  harakat: boolean;
  recall: boolean;
  matches: number[];
  matchIdx: number;
  title: string;
  glossary: Term[] | null;
} | null = null;

function close() {
  if (!overlay) return;
  overlay.hidden = true;
  document.body.style.overflow = '';
  mm?.destroy();
  mm = null;
  state = null;
  overlay.querySelector('svg')!.innerHTML = '';
  lastFocus?.focus();
}

function syncHarakatInOverlay() {
  if (!overlay || !state) return;
  const stage = overlay.querySelector('.mm-stage')!;
  applyHarakat(stage, state.harakat);
  const btn = overlay.querySelector<HTMLButtonElement>('[data-mm="harakat"]');
  if (btn) {
    btn.setAttribute('aria-pressed', String(!state.harakat));
    btn.title = state.harakat ? 'হারাকাত লুকান (H)' : 'হারাকাত দেখান (H)';
  }
}

function updateRecallCounter() {
  if (!overlay || !state) return;
  const recBox = overlay.querySelector<HTMLElement>('.mm-recall-info');
  const hint = overlay.querySelector<HTMLElement>('.mm-kbd-hint');
  if (!recBox || !hint) return;
  if (!state.recall) {
    recBox.hidden = true;
    hint.hidden = false;
    return;
  }
  recBox.hidden = false;
  hint.hidden = true;
  const targets = overlay.querySelectorAll('.mm-stage .mm-node[data-leaf="1"], .mm-stage .mm-node:not([data-root="1"]) .d');
  const revealed = overlay.querySelectorAll('.mm-stage .mm-node[data-leaf="1"].is-revealed, .mm-stage .mm-node:not([data-root="1"]).is-revealed .d');
  const countEl = recBox.querySelector('[data-recall-count]');
  if (countEl) countEl.textContent = `প্রকাশিত: ${bnNum(revealed.length)} / ${bnNum(targets.length)}`;
}

function syncMatchesDOM() {
  if (!overlay || !state) return;
  const matchSet = new Set(state.matches);
  const curId = state.matches[state.matchIdx] ?? -1;
  overlay.querySelectorAll<HTMLElement>('.mm-stage .mm-node').forEach((el) => {
    const id = Number(el.dataset.mid);
    el.classList.toggle('is-match', matchSet.has(id));
    el.classList.toggle('is-current', id === curId);
  });
  const countEl = overlay.querySelector<HTMLElement>('[data-mm-match-count]');
  if (countEl) {
    countEl.textContent = state.matches.length ? `${bnNum(state.matchIdx + 1)}/${bnNum(state.matches.length)}` : '০/০';
  }
}

async function applyFoldToDepth(depth: number) {
  if (!mm || !state) return;
  state.expandDepth = depth;
  const walk = (n: PureNode) => {
    const fold = depth >= 0 && n._depth >= depth && n.children.length > 0 ? 1 : 0;
    n.payload = { ...n.payload, fold };
    n.children.forEach(walk);
  };
  walk(state.root);
  await mm.renderData();
  mm.fit();
  syncAfterRender();
  const lvl = overlay?.querySelector('[data-mm-level]');
  if (lvl) lvl.textContent = depth < 0 ? 'সব' : bnNum(depth);
}

function syncAfterRender() {
  if (!overlay || !state) return;
  overlay.classList.toggle('is-recall', state.recall);
  syncHarakatInOverlay();
  syncMatchesDOM();
  updateRecallCounter();
}

async function runSearch(query: string) {
  if (!mm || !state) return;
  const q = normalizeArabic(query).trim().toLowerCase();
  state.matches = [];
  state.matchIdx = 0;
  if (!q) {
    syncMatchesDOM();
    return;
  }
  const toOpen = new Set<number>();
  const walk = (n: PureNode) => {
    if (n._norm.includes(q)) {
      state.matches.push(n._id);
      let p = n._parent;
      while (p) {
        toOpen.add(p._id);
        p = p._parent;
      }
    }
    n.children.forEach(walk);
  };
  walk(state.root);

  if (toOpen.size) {
    const openWalk = (n: PureNode) => {
      if (toOpen.has(n._id) && n.payload?.fold) {
        n.payload = { ...n.payload, fold: 0 };
      }
      n.children.forEach(openWalk);
    };
    openWalk(state.root);
    await mm.renderData();
    syncAfterRender();
    focusMatch(0);
  } else {
    syncMatchesDOM();
  }
}

function focusMatch(idx: number) {
  if (!mm || !state || !state.matches.length) return;
  state.matchIdx = (idx + state.matches.length) % state.matches.length;
  syncMatchesDOM();
  const id = state.matches[state.matchIdx];
  const node = state.byId.get(id);
  if (node) showBreadcrumb(node);
  const el = overlay?.querySelector<HTMLElement>(`.mm-stage .mm-node[data-mid="${id}"]`);
  const fo = el?.closest('foreignObject');
  if (fo) {
    // নোডের ডেটা দিয়ে ফোকাস
    const g = fo.closest('g.markmap-node') as any;
    if (g?.__data__) {
      mm.ensureVisible(g.__data__).catch(() => {});
    }
  }
}

async function showBreadcrumb(node: PureNode) {
  if (!overlay || !state) return;
  const path: string[] = [];
  let cur: PureNode | null | undefined = node;
  while (cur) {
    path.unshift(cur._plain.split(' — ')[0]);
    cur = cur._parent;
  }
  const bc = overlay.querySelector<HTMLElement>('[data-mm-crumb]');
  if (bc) bc.textContent = path.join(' › ');

  // গ্লোসারি ম্যাচ খোঁজা (lazy load)
  const gBtn = overlay.querySelector<HTMLButtonElement>('[data-mm="glossary"]');
  const gPop = overlay.querySelector<HTMLElement>('.mm-glossary-pop');
  if (gPop) gPop.hidden = true;
  if (!gBtn) return;

  if (!state.glossary) {
    try {
      const mod = await import('../data/glossary');
      state.glossary = mod.GLOSSARY;
    } catch {
      state.glossary = [];
    }
  }
  const normPlain = normalizeArabic(node._plain);
  const found = state.glossary.find((t) => normPlain.includes(normalizeArabic(t.ar)));
  if (found) {
    gBtn.hidden = false;
    gBtn.textContent = `📖 ${found.bn}`;
    gBtn.dataset.termAr = found.ar;
    gBtn.dataset.termBn = found.bn;
    gBtn.dataset.termDef = found.def;
  } else {
    gBtn.hidden = true;
  }
}

function prepareExportSVG(): { svgString: string; width: number; height: number } | null {
  if (!overlay) return null;
  const srcSvg = overlay.querySelector<SVGSVGElement>('.mm-svg');
  const g = srcSvg?.querySelector<SVGGElement>('g');
  if (!srcSvg || !g) return null;

  const clone = srcSvg.cloneNode(true) as SVGSVGElement;
  const box = g.getBBox();
  const pad = 32;
  const w = Math.max(400, Math.ceil(box.width + pad * 2));
  const h = Math.max(300, Math.ceil(box.height + pad * 2));
  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue('--bg').trim() || '#ffffff';
  const textCol = cs.getPropertyValue('--text').trim() || '#1c2430';
  const mutedCol = cs.getPropertyValue('--muted').trim() || '#5b6676';

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  clone.setAttribute('viewBox', `${box.x - pad} ${box.y - pad} ${w} ${h}`);
  clone.removeAttribute('style');

  const cg = clone.querySelector('g');
  if (cg) {
    if (state?.rtl) {
      // RTL মিরর ঠিক রেখে এক্সপোর্ট
      const cx = box.x + box.width / 2;
      cg.setAttribute('transform', `translate(${cx * 2}, 0) scale(-1, 1)`);
      clone.querySelectorAll('foreignObject > div > div').forEach((d) => {
        (d as HTMLElement).style.transform = 'scaleX(-1)';
      });
    } else {
      cg.removeAttribute('transform');
    }
  }

  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = `
    svg { background: ${bg}; font-family: 'Hind Siliguri', 'Amiri', system-ui, sans-serif; color: ${textCol}; }
    .markmap-node { cursor: default; }
    .markmap-foreign { display: inline-block; }
    .mm-node { font-size: 16px; line-height: 1.65; color: ${textCol}; white-space: normal; }
    .mm-node .ar { font-family: 'Amiri', serif; font-size: 1.15em; }
    .mm-node .d { color: ${mutedCol}; }
  `;
  clone.prepend(style);

  const wm = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  wm.setAttribute('x', String(box.x - pad + 14));
  wm.setAttribute('y', String(box.y + box.height + pad - 10));
  wm.setAttribute('fill', mutedCol);
  wm.setAttribute('font-size', '12');
  wm.setAttribute('font-family', 'system-ui, sans-serif');
  wm.textContent = `সহজ নাহু-সরফ · ${state?.title || 'তাশজীর'}`;
  clone.append(wm);

  const svgString = new XMLSerializer().serializeToString(clone);
  return { svgString, width: w, height: h };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportSVG() {
  const data = prepareExportSVG();
  if (!data) return;
  downloadBlob(new Blob([data.svgString], { type: 'image/svg+xml;charset=utf-8' }), 'tashjir.svg');
}

function exportPNG() {
  const data = prepareExportSVG();
  if (!data) return;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([data.svgString], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = data.width * scale;
    canvas.height = data.height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) { URL.revokeObjectURL(url); return; }
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    try {
      canvas.toBlob((b) => {
        if (b) downloadBlob(b, 'tashjir.png');
        else exportSVG();
      }, 'image/png');
    } catch {
      alert('ব্রাউজার নিরাপত্তার কারণে PNG এক্সপোর্ট সম্ভব হয়নি; SVG ডাউনলোড হচ্ছে।');
      exportSVG();
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    exportSVG();
  };
  img.src = url;
}

function ensureOverlay(): HTMLElement {
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.className = 'mm-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'ইন্টারঅ্যাক্টিভ তাশজীর');
  overlay.dataset.pagefindIgnore = '';
  overlay.innerHTML = `
    <div class="mm-bar">
      <b class="mm-title">🌳 ইন্টারঅ্যাক্টিভ তাশজীর</b>
      <div class="mm-group" aria-label="স্তর নিয়ন্ত্রণ">
        <button type="button" class="icon-btn" data-mm="lvl-down" title="এক স্তর বন্ধ">স্তর −</button>
        <span class="mm-lvl" data-mm-level>সব</span>
        <button type="button" class="icon-btn" data-mm="lvl-up" title="এক স্তর খুলুন">স্তর +</button>
      </div>
      <div class="mm-search">
        <input type="search" data-mm-search placeholder="🔍 শাখা খুঁজুন (বাংলা/আরবি)…" aria-label="তাশজীরে খুঁজুন" />
        <span class="mm-match-count" data-mm-match-count>০/০</span>
        <button type="button" class="icon-btn" data-mm="prev" aria-label="আগের ম্যাচ" title="আগের ম্যাচ">▲</button>
        <button type="button" class="icon-btn" data-mm="next" aria-label="পরের ম্যাচ" title="পরের ম্যাচ">▼</button>
      </div>
      <span class="spacer"></span>
      <div class="mm-group">
        <button type="button" class="icon-btn" data-mm="in" aria-label="জুম বাড়ান" title="জুম বাড়ান (+)">＋</button>
        <button type="button" class="icon-btn" data-mm="out" aria-label="জুম কমান" title="জুম কমান (-)">－</button>
        <button type="button" class="icon-btn" data-mm="fit" title="মানানসই ফিট (0)">⤢</button>
        <button type="button" class="icon-btn" data-mm="font-down" title="ফন্ট ছোট">A−</button>
        <button type="button" class="icon-btn" data-mm="font-up" title="ফন্ট বড়">A+</button>
        <button type="button" class="icon-btn" data-mm="dir" title="RTL / LTR দিক পরিবর্তন">⇄ RTL</button>
      </div>
      <div class="mm-group">
        <button type="button" class="icon-btn" data-mm="expand" title="সব খুলুন (E)">সব খুলুন</button>
        <button type="button" class="icon-btn" data-mm="collapse" title="সব বন্ধ (C)">সব বন্ধ</button>
        <button type="button" class="icon-btn" data-mm="harakat" title="হারাকাত টগল (H)"><span lang="ar" class="ar">ـَ</span> হারাকাত</button>
        <button type="button" class="icon-btn" data-mm="recall" title="মুখস্থ যাচাই মোড (M)">🧠 মুখস্থ যাচাই</button>
      </div>
      <div class="mm-group">
        <button type="button" class="icon-btn" data-mm="svg" title="SVG ডাউনলোড">⬇ SVG</button>
        <button type="button" class="icon-btn" data-mm="png" title="PNG ডাউনলোড">⬇ PNG</button>
        <button type="button" class="icon-btn" data-mm="close" aria-label="বন্ধ করুন" title="বন্ধ করুন (Esc)">✕</button>
      </div>
    </div>
    <div class="mm-stage rtl"><svg class="mm-svg"></svg></div>
    <div class="mm-foot">
      <div class="mm-crumb-wrap">
        <span class="mm-crumb" data-mm-crumb>বৃত্তে চাপ দিলে শাখা খোলে/বন্ধ হয় · লেখায় চাপ দিলে পথ দেখাবে</span>
        <button type="button" class="icon-btn mm-gloss-btn" data-mm="glossary" hidden></button>
        <div class="mm-glossary-pop" hidden></div>
      </div>
      <div class="mm-recall-info" hidden>
        <span data-recall-count>প্রকাশিত: ০ / ০</span>
        <button type="button" class="icon-btn" data-mm="reveal-all">সব দেখান</button>
        <button type="button" class="icon-btn" data-mm="hide-all">আবার লুকান</button>
      </div>
      <span class="mm-kbd-hint">+ − জুম · 0 ফিট · / সার্চ · E/C খুলুন/বন্ধ · H হারাকাত · M মুখস্থ যাচাই · Esc বন্ধ</span>
    </div>`;
  document.body.append(overlay);

  const searchInput = overlay.querySelector<HTMLInputElement>('[data-mm-search]')!;
  let searchTimer: number | undefined;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => runSearch(searchInput.value), 160);
  });

  // স্টেজের ভেতরে নোড ক্লিক: ব্রেডক্রাম্ব + রিকল মোডে আনব্লার
  overlay.querySelector('.mm-stage')!.addEventListener('click', (e) => {
    if (!state) return;
    const nodeEl = (e.target as HTMLElement).closest<HTMLElement>('.mm-node');
    if (!nodeEl) return;
    if (state.recall) {
      nodeEl.classList.toggle('is-revealed');
      updateRecallCounter();
    }
    const id = Number(nodeEl.dataset.mid);
    const node = state.byId.get(id);
    if (node) showBreadcrumb(node);
  });

  overlay.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-mm]');
    if (!b || !mm || !state) return;
    const a = b.dataset.mm;
    if (a === 'close') close();
    else if (a === 'in') mm.rescale(1.25);
    else if (a === 'out') mm.rescale(0.8);
    else if (a === 'fit') mm.fit();
    else if (a === 'expand') await applyFoldToDepth(-1);
    else if (a === 'collapse') await applyFoldToDepth(1);
    else if (a === 'lvl-down') {
      const cur = state.expandDepth < 0 ? state.maxDepth : state.expandDepth;
      await applyFoldToDepth(Math.max(1, cur - 1));
    } else if (a === 'lvl-up') {
      const cur = state.expandDepth < 0 ? state.maxDepth : state.expandDepth;
      const next = cur + 1;
      await applyFoldToDepth(next > state.maxDepth ? -1 : next);
    } else if (a === 'font-up' || a === 'font-down') {
      state.fontScale = Math.min(1.4, Math.max(0.8, state.fontScale + (a === 'font-up' ? 0.1 : -0.1)));
      const svg = overlay!.querySelector<HTMLElement>('.mm-svg')!;
      svg.style.setProperty('--mm-scale', String(state.fontScale));
      await mm.renderData();
      mm.fit();
      syncAfterRender();
    } else if (a === 'dir') {
      state.rtl = !state.rtl;
      overlay!.querySelector('.mm-stage')!.classList.toggle('rtl', state.rtl);
      b.textContent = state.rtl ? '⇄ RTL' : '⇄ LTR';
      mm.fit();
    } else if (a === 'harakat') {
      state.harakat = !state.harakat;
      syncHarakatInOverlay();
    } else if (a === 'recall') {
      state.recall = !state.recall;
      b.setAttribute('aria-pressed', String(state.recall));
      if (!state.recall) {
        overlay!.querySelectorAll('.mm-stage .mm-node.is-revealed').forEach((n) => n.classList.remove('is-revealed'));
      }
      syncAfterRender();
    } else if (a === 'reveal-all') {
      overlay!.querySelectorAll('.mm-stage .mm-node').forEach((n) => n.classList.add('is-revealed'));
      updateRecallCounter();
    } else if (a === 'hide-all') {
      overlay!.querySelectorAll('.mm-stage .mm-node').forEach((n) => n.classList.remove('is-revealed'));
      updateRecallCounter();
    } else if (a === 'prev') focusMatch(state.matchIdx - 1);
    else if (a === 'next') focusMatch(state.matchIdx + 1);
    else if (a === 'svg') exportSVG();
    else if (a === 'png') exportPNG();
    else if (a === 'glossary') {
      const pop = overlay!.querySelector<HTMLElement>('.mm-glossary-pop')!;
      if (!pop.hidden) { pop.hidden = true; return; }
      pop.innerHTML = `<strong class="ar" lang="ar" dir="rtl">${b.dataset.termAr}</strong> — <b>${b.dataset.termBn}</b><p>${b.dataset.termDef}</p>`;
      pop.hidden = false;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!overlay || overlay.hidden || !mm || !state) return;
    if (e.key === 'Escape') { close(); return; }
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
      if (e.key === 'Enter' && active === searchInput) {
        e.preventDefault();
        focusMatch(e.shiftKey ? state.matchIdx - 1 : state.matchIdx + 1);
      }
      return;
    }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); mm.rescale(1.25); }
    else if (e.key === '-') { e.preventDefault(); mm.rescale(0.8); }
    else if (e.key === '0') { e.preventDefault(); mm.fit(); }
    else if (e.key === '/') { e.preventDefault(); searchInput.focus(); }
    else if (e.key.toLowerCase() === 'e') { e.preventDefault(); applyFoldToDepth(-1); }
    else if (e.key.toLowerCase() === 'c') { e.preventDefault(); applyFoldToDepth(1); }
    else if (e.key.toLowerCase() === 'h') { e.preventDefault(); state.harakat = !state.harakat; syncHarakatInOverlay(); }
    else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      overlay.querySelector<HTMLButtonElement>('[data-mm="recall"]')?.click();
    }
  });

  return overlay;
}

export async function openMarkmap(t: Element, trigger?: HTMLElement, opts: OpenOptions = {}) {
  lastFocus = trigger || null;
  const o = ensureOverlay();
  o.hidden = false;
  document.body.style.overflow = 'hidden';

  const svg = o.querySelector<SVGSVGElement>('svg')!;
  svg.style.removeProperty('--mm-scale');
  const { root, byId, maxDepth } = treeFromTashjir(t);
  const narrow = innerWidth < 700;
  const initLvl = narrow ? 2 : -1;

  state = {
    root,
    byId,
    maxDepth,
    expandDepth: initLvl,
    fontScale: 1,
    rtl: true,
    harakat: isHarakatShown(),
    recall: !!opts.recall,
    matches: [],
    matchIdx: 0,
    title: opts.title || document.querySelector('h1')?.textContent?.trim() || 'তাশজীর',
    glossary: null,
  };

  // রিসেট UI
  o.querySelector('.mm-title')!.textContent = `🌳 ${state.title}`;
  o.querySelector('.mm-stage')!.classList.add('rtl');
  o.querySelector<HTMLInputElement>('[data-mm-search]')!.value = '';
  o.querySelector<HTMLElement>('[data-mm-level]')!.textContent = initLvl < 0 ? 'সব' : bnNum(initLvl);
  o.querySelector<HTMLButtonElement>('[data-mm="recall"]')!.setAttribute('aria-pressed', String(state.recall));
  o.querySelector<HTMLButtonElement>('[data-mm="dir"]')!.textContent = '⇄ RTL';
  o.querySelector<HTMLElement>('[data-mm-crumb]')!.textContent = 'বৃত্তে চাপ দিলে শাখা খোলে/বন্ধ হয় · লেখায় চাপ দিলে পথ দেখাবে';
  o.querySelector<HTMLElement>('[data-mm="glossary"]')!.hidden = true;
  o.querySelector<HTMLElement>('.mm-glossary-pop')!.hidden = true;

  const colors = getColors();
  mm = Markmap.create(
    svg,
    {
      autoFit: true,
      duration: 300,
      maxWidth: narrow ? 200 : 270,
      paddingX: 12,
      spacingVertical: 10,
      spacingHorizontal: 64,
      initialExpandLevel: initLvl,
      maxInitialScale: 2,
      fitRatio: 0.92,
      color: (n: any) => colors[Math.min(n.state?.depth ?? 0, colors.length - 1)],
      lineWidth: (n: any) => Math.max(1.5, 4 - (n.state?.depth ?? 0)),
    },
    root as any,
  );

  // markmap রেন্ডার শেষ হওয়ার পর স্ট্যাটাস সিঙ্ক
  requestAnimationFrame(() => syncAfterRender());
  setTimeout(() => syncAfterRender(), 350);
  (o.querySelector('[data-mm="close"]') as HTMLElement).focus();
}
