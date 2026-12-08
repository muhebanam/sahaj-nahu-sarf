"""
তাসরীফ ডেটা জেনারেটর — সহজ নাহু-সরফ

এটি সাইটের অংশ নয়; শুধু নিজের কম্পিউটারে চালিয়ে ডেটা ফাইল তৈরি করা হয়।
qutrub (Taha Zerrouki, GPL) লাইব্রেরি দিয়ে verbs.json-এর প্রতিটি ফে'লের গারদান তৈরি করে,
corrections.json-এর সংশোধনগুলো প্রয়োগ করে এবং ফল src/data/tasrif.json-এ লেখে।
qutrub-এর কোড সাইটে যায় না, শুধু তৈরি হওয়া ডেটা যায়।

চালানোর নিয়ম:
    pip install libqutrub
    python tools/tasrif/generate.py
"""
import json, re, sys, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / 'src' / 'data' / 'tasrif.json'

try:
    import libqutrub.verb_const as vc
    # libqutrub 1.2.4.1-এ ইসমুল ফায়েল/মাফউলের ধ্রুবক নেই; যোগ করে নেওয়া হলো
    vc.SubjectNoun = 'اسم الفاعل'
    vc.ObjectNoun = 'اسم المفعول'
    import libqutrub.mosaref_main as mosaref
    import libqutrub.classnoun as classnoun
    import libqutrub.ar_verb as ar_verb
except ImportError:
    sys.exit('libqutrub পাওয়া যায়নি। আগে চালান:  pip install libqutrub')

# qutrub-এর সর্বনাম-নাম → সাইটের ক্রম (প্রচলিত গারদানের ক্রম: গায়েব, মুখাতাব, মুতাকাল্লিম)
PRONOUNS = [
    ('هو', 'هُوَ'), ('هما', 'هُمَا'), ('هم', 'هُمْ'),
    ('هي', 'هِيَ'), ('هما مؤ', 'هُمَا'), ('هن', 'هُنَّ'),
    ('أنت', 'أَنْتَ'), ('أنتما', 'أَنْتُمَا'), ('أنتم', 'أَنْتُمْ'),
    ('أنتِ', 'أَنْتِ'), ('أنتما مؤ', 'أَنْتُمَا'), ('أنتن', 'أَنْتُنَّ'),
    ('أنا', 'أَنَا'), ('نحن', 'نَحْنُ'),
]
TENSES = {
    'madi': 'الماضي المعلوم',
    'mudari': 'المضارع المعلوم',
    'amr': 'الأمر',
    'madi_majhul': 'الماضي المجهول',
    'mudari_majhul': 'المضارع المجهول',
}

SUKUN = '\u0652'


class _D(dict):
    """libqutrub-এর পুরনো Python 2 কোড has_key() ডাকে।"""
    def has_key(self, k):
        return k in self


def tidy(word: str) -> str:
    """ছোটখাটো বানান-সংশোধন: শেষের মীম-এ সুকূন (قُلْتُم → قُلْتُمْ)।"""
    if not word:
        return word
    word = unicodedata.normalize('NFC', word)
    if re.search(r'[تك]\u064fم$', word):
        word += SUKUN
    return word


def derive(verb: str, bab: str):
    try:
        n = classnoun.NounClass(verb, True, ar_verb.get_future_type_by_name(bab))
        n.cache_standard = {k: _D(x) for k, x in n.cache_standard.items()}
        fa, maf = n.derivate().split('\t')
        return fa, maf
    except Exception as e:  # qutrub কিছু ফে'লে (যেমন আজওয়াফ) ব্যর্থ হয়
        print(f'  ! {verb}: ইসমুল ফায়েল/মাফউল তৈরি হয়নি ({e!r}) — corrections.json থেকে নেওয়া হবে')
        return None, None


def main():
    verbs = json.loads((HERE / 'verbs.json').read_text(encoding='utf-8'))
    corr = json.loads((HERE / 'corrections.json').read_text(encoding='utf-8'))
    out = []
    applied = []
    for v in verbs:
        raw = mosaref.do_sarf(v['verb'], v['bab'], alltense=True, transitive=True, display_format='DICT')
        if not raw:
            sys.exit(f"qutrub ফে'লটি গ্রহণ করেনি: {v['verb']}")
        tables = {}
        for key, tname in TENSES.items():
            rows = []
            for qname, label in PRONOUNS:
                rows.append(tidy(raw[tname][qname]))
            tables[key] = rows
        fa, maf = derive(v['verb'], v['bab'])
        entry = {
            **{k: v[k] for k in v if k not in ('bab',)},
            'bab': v['bab'],
            'tables': tables,
            'fail': tidy(fa) if fa else None,
            'maful': tidy(maf) if maf else None,
            'notes': [],
        }
        # সংশোধন প্রয়োগ
        for c in corr.get(v['id'], []):
            field, idx, new = c['field'], c.get('index'), c['value']
            if field in TENSES:
                old = entry['tables'][field][idx]
                entry['tables'][field][idx] = new
            else:
                old = entry.get(field)
                entry[field] = new
            entry['notes'].append({'field': field, 'index': idx, 'qutrub': old, 'fixed': new, 'why': c['why']})
            applied.append((v['verb'], field, idx, old, new))
        out.append(entry)
    data = {
        'generator': 'qutrub (libqutrub 1.2.4.1, Taha Zerrouki, GPL) + সহজ নাহু-সরফ সংশোধন',
        'pronouns': [p[1] for p in PRONOUNS],
        'verbs': out,
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"{len(out)}টি ফে'ল লেখা হয়েছে → {OUT.relative_to(ROOT)}; সংশোধন প্রয়োগ: {len(applied)}টি")
    for a in applied:
        print('  ~', a)


if __name__ == '__main__':
    main()
