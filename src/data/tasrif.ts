// তাসরীফ (গারদান) ডেটা — tools/tasrif/generate.py দিয়ে তৈরি tasrif.json পড়ে
import raw from './tasrif.json';

export type TenseKey = 'madi' | 'mudari' | 'amr' | 'madi_majhul' | 'mudari_majhul';

export interface Fix {
  field: string;
  index: number | null;
  qutrub: string | null;
  fixed: string | null;
  why: string;
}
export interface Verb {
  id: string;
  verb: string;
  bab: string;
  type: string;
  bn: string;
  masdar: string;
  sub?: string;
  bab_mazid?: string;
  intransitive?: boolean;
  tables: Record<TenseKey, string[]>;
  fail: string | null;
  maful: string | null;
  notes: Fix[];
}

export const VERBS: Verb[] = (raw as any).verbs;
export const PRONOUNS_AR: string[] = (raw as any).pronouns;

export const PRONOUNS_BN = [
  'সে (পুং)', 'তারা দুজন (পুং)', 'তারা সবাই (পুং)',
  'সে (স্ত্রী)', 'তারা দুজন (স্ত্রী)', 'তারা সবাই (স্ত্রী)',
  'তুমি (পুং)', 'তোমরা দুজন (পুং)', 'তোমরা সবাই (পুং)',
  'তুমি (স্ত্রী)', 'তোমরা দুজন (স্ত্রী)', 'তোমরা সবাই (স্ত্রী)',
  'আমি', 'আমরা',
];
// গায়েব (০–৫), মুখাতাব (৬–১১), মুতাকাল্লিম (১২–১৩) — দল শুরুর সারি
export const GROUP_START = new Set([0, 3, 6, 9, 12]);

export const TENSE_LABEL: Record<TenseKey, { ar: string; bn: string }> = {
  madi: { ar: 'الْمَاضِي', bn: 'মাযী (অতীত)' },
  mudari: { ar: 'الْمُضَارِعُ', bn: 'মুযারি\' (মারফূ\')' },
  amr: { ar: 'الْأَمْرُ', bn: 'আমর (আদেশ)' },
  madi_majhul: { ar: 'الْمَاضِي الْمَجْهُولُ', bn: 'মাযী মাজহূল' },
  mudari_majhul: { ar: 'الْمُضَارِعُ الْمَجْهُولُ', bn: 'মুযারি\' মাজহূল' },
};

export const TYPES: { id: string; bn: string; ar: string; desc: string }[] = [
  { id: 'salim', bn: 'সহীহ সালিম', ar: 'الصَّحِيحُ السَّالِمُ', desc: 'মূল তিন হরফে কোনো হরফে ইল্লত, হামযা বা একই হরফের পুনরাবৃত্তি নেই' },
  { id: 'mahmuz', bn: 'মাহমূয', ar: 'الْمَهْمُوزُ', desc: 'মূল হরফের একটি হামযা' },
  { id: 'mudaaf', bn: 'মুদা\'আফ', ar: 'الْمُضَعَّفُ', desc: 'আইন ও লাম একই হরফ' },
  { id: 'mithal', bn: 'মিসাল', ar: 'الْمِثَالُ', desc: 'ফা হরফে ইল্লত (সাধারণত و)' },
  { id: 'ajwaf', bn: 'আজওয়াফ', ar: 'الْأَجْوَفُ', desc: 'আইন হরফে ইল্লত' },
  { id: 'naqis', bn: 'নাকিস', ar: 'النَّاقِصُ', desc: 'লাম হরফে ইল্লত' },
  { id: 'lafif', bn: 'লাফীফ', ar: 'اللَّفِيفُ', desc: 'দুটি হরফে ইল্লত' },
  { id: 'mazid', bn: 'মাযীদ ফীহ', ar: 'الْمَزِيدُ فِيهِ', desc: 'মূল হরফের সঙ্গে অতিরিক্ত হরফ' },
];
export const typeOf = (id: string) => TYPES.find((t) => t.id === id)!;
