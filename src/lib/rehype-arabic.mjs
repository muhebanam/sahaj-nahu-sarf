// Markdown থেকে তৈরি HTML-এ তিনটি কাজ করে:
// ১) আরবি লেখার অংশগুলো <span class="ar" lang="ar" dir="rtl"> দিয়ে মোড়ায় (ফন্ট, দিক ও হারাকাত টগলের জন্য)
// ২) <div class="tashjir"> এর ভেতরের তালিকার প্রতিটি শাখার লেখা <div class="node"> এ রাখে (গাছ-চিত্রের জন্য)
// ৩) টেবিলগুলোকে স্ক্রল-যোগ্য বাক্সে রাখে (মোবাইলের জন্য)

const A = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
const RUN = new RegExp(`[${A}](?:[${A}\\s()،؛؟:\\-–—/!«»٠-٩←→…]*[${A})»])?`, 'g');

// বন্ধনী যেন আরবি অংশের ভেতরে-বাইরে ভেঙে না যায়
export function balance(text, index, run) {
  const count = (str, ch) => str.split(ch).length - 1;
  for (const [o, c] of [['(', ')'], ['«', '»']]) {
    if (count(run, o) > count(run, c) && text[index + run.length] === c) run += c;
    const open = [];
    for (let i = 0; i < run.length; i++) {
      if (run[i] === o) open.push(i);
      else if (run[i] === c) {
        if (!open.length) { run = run.slice(0, i).trimEnd(); break; }
        open.pop();
      }
    }
    if (open.length) run = run.slice(0, open[0]).trimEnd();
  }
  return run;
}

const SKIP = new Set(['code', 'pre', 'script', 'style']);

function isArabicEl(node) {
  const p = node.properties || {};
  const cls = [].concat(p.className || []);
  return p.lang === 'ar' || cls.includes('ar');
}

function wrapArabic(node) {
  if (!node.children) return;
  const out = [];
  for (const child of node.children) {
    if (child.type === 'text') {
      const text = child.value;
      let last = 0;
      let m;
      RUN.lastIndex = 0;
      while ((m = RUN.exec(text))) {
        const run = balance(text, m.index, m[0]);
        RUN.lastIndex = m.index + run.length;
        if (m.index > last) out.push({ type: 'text', value: text.slice(last, m.index) });
        out.push({
          type: 'element',
          tagName: 'span',
          properties: { className: ['ar'], lang: 'ar', dir: 'rtl' },
          children: [{ type: 'text', value: run }],
        });
        last = m.index + run.length;
      }
      if (last === 0) out.push(child);
      else if (last < text.length) out.push({ type: 'text', value: text.slice(last) });
    } else {
      if (child.type === 'element' && !SKIP.has(child.tagName) && !isArabicEl(child)) wrapArabic(child);
      out.push(child);
    }
  }
  node.children = out;
}

function textOf(nodes) {
  return nodes.map((n) => (n.type === 'text' ? n.value : n.children ? textOf(n.children) : '')).join('');
}

function hasClass(node, c) {
  return node.type === 'element' && [].concat(node.properties?.className || []).includes(c);
}

function treeify(node) {
  if (!node.children) return;
  if (node.type === 'element' && node.tagName === 'li') {
    const head = [];
    const rest = [];
    for (const ch of node.children) {
      if (ch.type === 'element' && (ch.tagName === 'ul' || ch.tagName === 'ol')) rest.push(ch);
      else if (rest.length === 0) {
        // ঢিলা তালিকায় <p> থাকলে তার ভেতরের লেখা নেওয়া হয়
        if (ch.type === 'element' && ch.tagName === 'p') head.push(...ch.children);
        else head.push(ch);
      } else rest.push(ch);
    }
    const trimmed = head.filter((h) => !(h.type === 'text' && !h.value.trim()));
    // " — " চিহ্নের পরের অংশটি আলাদা লাইনে বর্ণনা হিসেবে দেখানো হয়
    let title = trimmed;
    let desc = [];
    const k = trimmed.findIndex((h) => h.type === 'text' && h.value.includes(' — '));
    if (k >= 0) {
      const [a, ...b] = trimmed[k].value.split(' — ');
      title = [...trimmed.slice(0, k), { type: 'text', value: a }].filter((h) => !(h.type === 'text' && !h.value.trim()));
      desc = [{ type: 'text', value: b.join(' — ') }, ...trimmed.slice(k + 1)];
    }
    const kids = [{ type: 'element', tagName: 'span', properties: { className: ['t'], dir: 'auto' }, children: title }];
    if (desc.length) {
      kids.push({ type: 'element', tagName: 'span', properties: { className: ['sep'] }, children: [{ type: 'text', value: ' — ' }] });
      kids.push({ type: 'element', tagName: 'span', properties: { className: ['d'], dir: 'auto' }, children: desc });
    }
    // শাখার দিক: শিরোনামের প্রথম অক্ষর আরবি হলে ডান থেকে বাঁয়ে, নইলে বাঁ থেকে ডানে
    const first = textOf(title).match(new RegExp(`[${A}]|[\\p{L}]`, 'u'));
    const dir = first && new RegExp(`[${A}]`).test(first[0]) ? 'rtl' : 'ltr';
    node.children = [
      { type: 'element', tagName: 'div', properties: { className: ['node'], dir }, children: kids },
      ...rest,
    ];
    if (rest.length) {
      const kidCount = rest.reduce(
        (sum, r) => sum + (r.children ? r.children.filter((c) => c.type === 'element' && c.tagName === 'li').length : 0),
        0,
      );
      node.properties = {
        ...(node.properties || {}),
        className: ['has-kids'],
        ...(kidCount ? { 'data-kids': String(kidCount) } : {}),
      };
    }
  }
  for (const ch of node.children) treeify(ch);
}

// Markdown-এর ভেতরে লেখা <div class="..."> ... </div> কাঁচা (raw) অংশ হিসেবে আসে;
// খোলা ও বন্ধ ট্যাগের মাঝের অংশকে আসল div এলিমেন্টে মুড়ে দেওয়া হয়
const OPEN = /^\s*<div\s+class="([^"]+)"\s*>\s*$/;
const CLOSE = /^\s*<\/div>\s*$/;
function liftRawDivs(node) {
  if (!node.children) return;
  const out = [];
  const stack = [];
  for (const ch of node.children) {
    if (ch.type === 'raw' && OPEN.test(ch.value)) {
      const cls = ch.value.match(OPEN)[1].split(/\s+/);
      stack.push({ type: 'element', tagName: 'div', properties: { className: cls }, children: [] });
      continue;
    }
    if (ch.type === 'raw' && CLOSE.test(ch.value) && stack.length) {
      const done = stack.pop();
      (stack.length ? stack[stack.length - 1].children : out).push(done);
      continue;
    }
    (stack.length ? stack[stack.length - 1].children : out).push(ch);
  }
  while (stack.length) {
    const done = stack.pop();
    (stack.length ? stack[stack.length - 1].children : out).push(done);
  }
  node.children = out;
  for (const ch of node.children) liftRawDivs(ch);
}

function walk(node, parent) {
  if (!node.children) return;
  for (let i = 0; i < node.children.length; i++) {
    const ch = node.children[i];
    if (ch.type !== 'element') continue;
    if (hasClass(ch, 'tashjir')) {
      ch.properties.dir = 'rtl';
      treeify(ch);
    }
    if (ch.tagName === 'table') {
      node.children[i] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-wrap'] },
        children: [ch],
      };
    }
    walk(ch, node);
  }
}

export default function rehypeArabic() {
  return (tree) => {
    liftRawDivs(tree);
    walk(tree, null);
    wrapArabic(tree);
  };
}
