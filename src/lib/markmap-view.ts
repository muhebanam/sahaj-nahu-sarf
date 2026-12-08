// তাশজীরের ঐচ্ছিক "ইন্টারঅ্যাক্টিভ ভিউ" (markmap, MIT লাইসেন্স)।
// এই ফাইলটি শুধু বোতামে চাপ দিলে লোড হয় (lazy import), তাই পাঠের পাতা হালকা থাকে।
// তাশজীর আলাদা করে লিখতে হয় না: পাতায় যে গাছ-চিত্র (নেস্টেড তালিকা) আছে, সেটাই পড়ে নেওয়া হয়।
import { Markmap } from 'markmap-view';

interface PureNode {
  content: string;
  children: PureNode[];
}

// স্তর অনুযায়ী রং — CSS গাছ-চিত্রের সঙ্গে মিলিয়ে (লাল শিরোনাম, নীল, সবুজ, লাল, সোনালি)
const COLORS = ['#c0392b', '#1e5fa8', '#1f8a4c', '#c0392b', '#b7791f'];

function nodeHTML(li: Element): string {
  const node = li.querySelector(':scope > .node');
  if (!node) return '';
  const clone = node.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.sep').forEach((s) => (s.textContent = ' — '));
  const dir = node.getAttribute('dir') || 'rtl';
  return `<span class="mm-node" dir="${dir}">${clone.innerHTML}</span>`;
}

function fromList(ul: Element | null): PureNode[] {
  if (!ul) return [];
  return [...ul.children]
    .filter((c) => c.tagName === 'LI')
    .map((li) => ({ content: nodeHTML(li), children: fromList(li.querySelector(':scope > ul')) }));
}

export function treeFromTashjir(t: Element): PureNode {
  const top = fromList(t.querySelector(':scope > ul'));
  if (top.length === 1) return top[0];
  return { content: '<span class="mm-node" dir="rtl">তাশজীর</span>', children: top };
}

let overlay: HTMLElement | null = null;
let mm: Markmap | null = null;
let lastFocus: HTMLElement | null = null;

function close() {
  if (!overlay) return;
  overlay.hidden = true;
  document.body.style.overflow = '';
  mm?.destroy();
  mm = null;
  overlay.querySelector('svg')!.innerHTML = '';
  lastFocus?.focus();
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
      <b>ইন্টারঅ্যাক্টিভ তাশজীর</b>
      <span class="mm-hint">বৃত্তে চাপ দিলে শাখা খোলে/বন্ধ হয় · দুই আঙুলে বা স্ক্রলে জুম · টেনে সরান</span>
      <span class="spacer"></span>
      <button type="button" class="icon-btn" data-mm="in" aria-label="জুম বাড়ান">＋</button>
      <button type="button" class="icon-btn" data-mm="out" aria-label="জুম কমান">－</button>
      <button type="button" class="icon-btn" data-mm="fit">⤢ মানানসই</button>
      <button type="button" class="icon-btn" data-mm="expand">সব খুলুন</button>
      <button type="button" class="icon-btn" data-mm="collapse">সব বন্ধ</button>
      <button type="button" class="icon-btn" data-mm="close" aria-label="বন্ধ করুন">✕</button>
    </div>
    <div class="mm-stage rtl"><svg class="mm-svg"></svg></div>`;
  document.body.append(overlay);
  overlay.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-mm]');
    if (!b || !mm) return;
    const a = b.dataset.mm;
    if (a === 'close') close();
    else if (a === 'in') mm.rescale(1.25);
    else if (a === 'out') mm.rescale(0.8);
    else if (a === 'fit') mm.fit();
    else if (a === 'expand' || a === 'collapse') {
      const walk = (n: any) => {
        n.payload = { ...n.payload, fold: a === 'collapse' && n !== mm!.state.data ? 1 : 0 };
        n.children?.forEach(walk);
      };
      walk(mm.state.data);
      await mm.renderData();
      mm.fit();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay && !overlay.hidden) close();
  });
  return overlay;
}

export async function openMarkmap(t: Element, trigger?: HTMLElement) {
  lastFocus = trigger || null;
  const o = ensureOverlay();
  o.hidden = false;
  document.body.style.overflow = 'hidden';
  const svg = o.querySelector('svg') as SVGSVGElement;
  // হারাকাত লুকানো থাকলে গাছেও লুকানো থাকবে, কারণ লেখা পাতার বর্তমান অবস্থা থেকেই নেওয়া হচ্ছে
  const data = treeFromTashjir(t);
  const narrow = innerWidth < 700;
  mm = Markmap.create(
    svg,
    {
      autoFit: true,
      duration: 300,
      maxWidth: narrow ? 190 : 260,
      paddingX: 10,
      spacingVertical: 10,
      spacingHorizontal: 60,
      // মোবাইলে প্রথমে দুই স্তর খোলা থাকে, যাতে লেখা পড়ার মতো বড় দেখায়; বাকি শাখা বৃত্তে চাপ দিয়ে খোলা যায়
      initialExpandLevel: narrow ? 2 : -1,
      maxInitialScale: 2,
      fitRatio: 0.92,
      color: (n: any) => COLORS[Math.min(n.state?.depth ?? 0, COLORS.length - 1)],
      lineWidth: (n: any) => Math.max(1.5, 4 - (n.state?.depth ?? 0)),
    },
    data as any,
  );
  (o.querySelector('[data-mm="close"]') as HTMLElement).focus();
}
