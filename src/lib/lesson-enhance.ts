// পাঠের পেজের সহজ-সাবলীল উপস্থাপনা:
// ১) অতিরিক্ত অংশ (০. পাঠ-পরিচিতি, ৫. ক্লাসিক্যাল, ৯. মূল্যায়ন, ১০. পুনরাবৃত্তি) ভাঁজ করা কার্ডে রূপান্তর
// ২) ডেস্কটপ স্টিকি সূচিপত্র (TOC) ও মোবাইল কুইক-জাম্প পিল তৈরি + অ্যাক্টিভ ট্র্যাকিং
// ৩) টপ রিডিং প্রগ্রেস বার ও ফন্ট সাইজ কন্ট্রোল

const FOLD_PATTERN = /^(?:০\.|৫\.|৯\.|১০\.)|পাঠ-পরিচিতি|ক্লাসিক্যাল|মূল্যায়ন|মূল্যায়ন|পুনরাবৃত্তি/;

interface TocItem {
  id: string;
  label: string;
  el: HTMLElement;
  folded: boolean;
}

export function initLessonEnhancements() {
  const body = document.querySelector<HTMLElement>('.lesson-body');
  if (!body) return;

  // ১. অতিরিক্ত অংশগুলো ভাঁজ করা কার্ডে (<details class="lesson-fold">) রূপান্তর
  const h2s = [...body.querySelectorAll<HTMLHeadingElement>(':scope > h2')];
  const tocItems: TocItem[] = [];

  h2s.forEach((h2, idx) => {
    const rawText = (h2.textContent || '').trim();
    const id = h2.id || `sec-${idx + 1}`;
    h2.id = id;

    if (FOLD_PATTERN.test(rawText)) {
      const details = document.createElement('details');
      details.className = 'lesson-fold';
      details.id = id;

      const summary = document.createElement('summary');
      const titleSpan = document.createElement('span');
      titleSpan.innerHTML = h2.innerHTML;
      const hintSpan = document.createElement('span');
      hintSpan.className = 'lf-hint';
      summary.append(titleSpan, hintSpan);

      const inner = document.createElement('div');
      inner.className = 'lesson-fold-inner';

      let cur = h2.nextElementSibling;
      while (cur && cur.tagName !== 'H2') {
        const next = cur.nextElementSibling;
        inner.appendChild(cur);
        cur = next;
      }

      details.append(summary, inner);
      h2.replaceWith(details);
      tocItems.push({ id, label: rawText, el: details, folded: true });
    } else {
      tocItems.push({ id, label: rawText, el: h2, folded: false });
    }
  });

  // কুইজ থাকলে সূচিপত্রে যোগ করা
  const quiz = document.querySelector<HTMLElement>('.quiz');
  if (quiz) {
    if (!quiz.id) quiz.id = 'lesson-quiz';
    tocItems.push({ id: quiz.id, label: 'অনুশীলনী (MCQ কুইজ)', el: quiz, folded: false });
  }

  // ২. ডেস্কটপ TOC ও মোবাইল কুইক-জাম্প পিল তৈরি
  const desktopList = document.getElementById('toc-list');
  const mobileBar = document.getElementById('mobile-toc');

  const makeLink = (item: TocItem) => {
    const a = document.createElement('a');
    a.href = `#${item.id}`;
    a.textContent = item.label;
    if (item.folded) a.classList.add('is-folded');
    a.addEventListener('click', (e) => {
      if (item.el.tagName === 'DETAILS') {
        (item.el as HTMLDetailsElement).open = true;
      }
      // smooth scroll fallback
      e.preventDefault();
      item.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', `#${item.id}`);
    });
    return a;
  };

  const linksById = new Map<string, HTMLAnchorElement[]>();
  tocItems.forEach((item) => {
    const pair: HTMLAnchorElement[] = [];
    if (desktopList) {
      const li = document.createElement('li');
      const a = makeLink(item);
      li.appendChild(a);
      desktopList.appendChild(li);
      pair.push(a);
    }
    if (mobileBar && !item.folded) {
      const a = makeLink(item);
      mobileBar.appendChild(a);
      pair.push(a);
    }
    linksById.set(item.id, pair);
  });

  // অ্যাক্টিভ সেকশন হাইলাইট
  if (tocItems.length && 'IntersectionObserver' in window) {
    let activeId = tocItems[0].id;
    const setActive = (id: string) => {
      activeId = id;
      linksById.forEach((links, k) => {
        links.forEach((a) => a.classList.toggle('is-active', k === id));
      });
    };
    setActive(activeId);

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: '-85px 0px -65% 0px', threshold: 0 },
    );
    tocItems.forEach((it) => io.observe(it.el));
  }

  // ৩. রিডিং প্রগ্রেস বার
  const bar = document.querySelector<HTMLElement>('.reading-progress > span');
  const article = document.querySelector<HTMLElement>('article');
  if (bar && article) {
    const updateBar = () => {
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.7);
      const passed = Math.min(total, Math.max(0, -rect.top));
      bar.style.width = `${Math.round((passed / total) * 100)}%`;
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    updateBar();
  }

  // ৪. ফন্ট সাইজ কন্ট্রোল (A- / A / A+)
  const root = document.documentElement;
  let scale = 1;
  try {
    const saved = parseFloat(localStorage.getItem('sns-font-scale') || '1');
    if (saved >= 0.85 && saved <= 1.35) scale = saved;
  } catch {}
  const applyScale = (next: number) => {
    scale = Math.round(Math.min(1.3, Math.max(0.85, next)) * 100) / 100;
    root.style.setProperty('--lesson-scale', String(scale));
    try { localStorage.setItem('sns-font-scale', String(scale)); } catch {}
  };
  document.getElementById('font-dec')?.addEventListener('click', () => applyScale(scale - 0.1));
  document.getElementById('font-rst')?.addEventListener('click', () => applyScale(1));
  document.getElementById('font-inc')?.addEventListener('click', () => applyScale(scale + 0.1));
}
