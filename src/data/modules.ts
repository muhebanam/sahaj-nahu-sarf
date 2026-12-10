// বইয়ের সূচিপত্র অনুযায়ী ১০টি মডিউল।
// কোনো বিষয়ের পাঠ লেখা হয়ে গেলে সেই বিষয়ে `lesson: 'ফাইলের-নাম'` যোগ করুন (ফাইলের নাম .md ছাড়া)।
// `lesson` না থাকলে বিষয়টি "শীঘ্রই আসছে" হিসেবে দেখাবে।

export type SectionId = 'nahw' | 'sarf' | 'imla';

export interface Topic {
  title: string;
  lesson?: string;
}
export interface Module {
  n: number;
  section: SectionId;
  title: string;
  pages: string;
  topics: Topic[];
}

export const SECTIONS: Record<SectionId, { title: string; titleAr: string; pages: string; desc: string; color: string }> = {
  nahw: {
    title: 'ইলমুন নাহু',
    titleAr: 'عِلْمُ النَّحْوِ',
    pages: '৩–৮২',
    desc: 'শব্দের শেষ অবস্থা, ই\'রাব, বাক্যের গঠন ও তারকীব।',
    color: 'blue',
  },
  sarf: {
    title: 'ইলমুস সরফ',
    titleAr: 'عِلْمُ الصَّرْفِ',
    pages: '৮৩–১১২',
    desc: 'শব্দের গঠন, ওযন, রূপান্তর, মুশতাক্কাত ও ই\'লাল।',
    color: 'green',
  },
  imla: {
    title: 'ইমলা ও মুতাফাররিকাত',
    titleAr: 'الْإِمْلَاءُ وَالْمُتَفَرِّقَاتُ',
    pages: '১১৩–১২৫',
    desc: 'বানানের নিয়ম, হামযা, সূক্ষ্ম পার্থক্য ও হরফের ব্যবহার।',
    color: 'red',
  },
};

export const MODULES: Module[] = [
  {
    n: 1,
    section: 'nahw',
    title: 'শব্দ ও তার প্রাথমিক প্রকারভেদ',
    pages: '৩–১৯',
    topics: [
      { title: 'কালিমা ও তার প্রকারভেদ (ইসম, ফে\'ল, হরফ)', lesson: 'aqsam-kalima' },
      { title: 'ইসমের লিঙ্গ, বচন (মুসান্না ও জাম\'-এর প্রকার), মা\'রিফা ও নাকিরা', lesson: 'ism-aqsam' },
      { title: 'ইসমুল ইশারা, ইসমুল মাউসূল ও ইস্তিফহাম', lesson: 'ishara-mawsul-istifham' },
      { title: 'দামায়ির (বারিয ও মুস্তাতির)', lesson: 'damair' },
      { title: 'মাকসূর, মামদূদ ও মানকূস', lesson: 'maqsur-mamdud-manqus' },
      { title: 'আল-আসমাউল খামসা', lesson: 'asma-khamsa' },
      { title: 'ফে\'লের প্রকারভেদ', lesson: 'fil-aqsam' },
      { title: 'মুজাররাদ ও মাযীদ', lesson: 'mujarrad-mazid' },
      { title: 'সহীহ ও মু\'তাল, লাযিম ও মুতাআদ্দী', lesson: 'sahih-mutall-lazim-mutaaddi' },
      { title: 'মা\'লূম ও মাজহূল (নায়েবে ফায়েল)', lesson: 'malum-majhul' },
    ],
  },
  {
    n: 2,
    section: 'nahw',
    title: 'ই\'রাব ও বিনা',
    pages: '২০–২৫',
    topics: [
      { title: 'মু\'রাব ও মাবনী (হরফ, ইসম ও ফে\'ল)', lesson: 'murab-mabni' },
      { title: 'ই\'রাবুয যাহির ও ই\'রাবুল মুকাদ্দার', lesson: 'irab-zahir-muqaddar' },
      { title: 'ই\'রাবের আলামতসমূহ', lesson: 'alamat-irab' },
      { title: 'কাইফা উ\'রিবু? (كَيْفَ أُعْرِبُ؟)', lesson: 'kaifa-uribu' },
      { title: 'খারীতাতুল ই\'রাব (তারকীবের মানচিত্র)', lesson: 'kharitat-irab' },
    ],
  },
  {
    n: 3,
    section: 'nahw',
    title: 'জুমলা ইসমিয়্যা, নাওয়াসিখ ও মাজরূরাত',
    pages: '২৬–৩৯',
    topics: [
      { title: 'মুবতাদা ও খবর (প্রকারভেদ ও অবস্থা)', lesson: 'mubtada-khabar' },
      { title: 'কানা ও তার সমগোত্রীয় ক্রিয়া', lesson: 'kana-akhawat' },
      { title: 'লাইসা-সদৃশ হরফ (মা হিজাযিয়্যা ইত্যাদি)', lesson: 'huroof-mushabbaha-laysa' },
      { title: 'কাদা ও তার সমগোত্রীয় ক্রিয়া', lesson: 'kada-akhawat' },
      { title: 'ইন্না ও তার সমগোত্রীয় হরফ; আন্না-এর হামযার ফাতহ ও কাসর', lesson: 'inna-akhawat' },
      { title: 'লা নাফিয়া লিল জিনস', lesson: 'la-nafiya-lil-jins' },
      { title: 'হরফে জর (আসলী, যায়েদ, শাবীহ বিয-যায়েদ)', lesson: 'huroof-jarr' },
      { title: 'মুদাফ ইলাইহি', lesson: 'mudaf-ilayh' },
    ],
  },
  {
    n: 4,
    section: 'nahw',
    title: 'জুমলা ফে\'লিয়্যা, ফে\'লের ই\'রাব ও মানসূবাত',
    pages: '৪০–৬৪',
    topics: [
      { title: 'ফে\'ল ও ফায়েল, তা\'নীসুল ফে\'ল', lesson: 'fil-fail' },
      { title: 'মাযী, আমর ও মুদারি\'-এর ই\'রাব ও বিনা', lesson: 'irab-bina-afal' },
      { title: 'আল-আফআলুল খামসা', lesson: 'afal-khamsa' },
      { title: 'মাফাঈল (মাফউল বিহি, মুতলাক, মাআহু, ফীহি)', lesson: 'mafail' },
      { title: 'ইশতিগাল ও তানাযু\'', lesson: 'ishtigal-tanazu' },
      { title: 'হাল (মুফরাদ, জুমলা, শিবহু জুমলা)', lesson: 'hal' },
      { title: 'মুনাদা ও তার প্রকারভেদ (নুদবা, তারখীম, ইস্তিগাসা)', lesson: 'munada' },
      { title: 'তাময়ীয, আদাদ ও তাময়ীযুল আদাদ', lesson: 'tamyiz-adad' },
      { title: 'কাম ও কিনায়াতুল আদাদ', lesson: 'kam-kinayat' },
    ],
  },
  {
    n: 5,
    section: 'nahw',
    title: 'তাওয়াবি\', আসালীব ও জুমলা',
    pages: '৬৫–৮২',
    topics: [
      { title: 'না\'ত (হাকীকী ও সাবাবী)', lesson: 'nat' },
      { title: 'আতফ, তাওকীদ ও বদল', lesson: 'atf-tawkid-badal' },
      { title: 'আসালীব: শর্ত, মাদহ ও যাম, ইস্তিসনা', lesson: 'asalib-shart-madh-istithna' },
      { title: 'আসালীব: তাআজ্জুব, ইগরা ও তাহযীর, ইখতিসাস, কসম, ইস্তিফহাম', lesson: 'asalib-taajjub-ighra-qasam' },
      { title: 'যেসব জুমলার মাহাল্লে ই\'রাব আছে ও যেগুলোর নেই', lesson: 'jumal-mahall-irab' },
    ],
  },
  {
    n: 6,
    section: 'sarf',
    title: 'মূলনীতি ও ক্রিয়া-রূপান্তর',
    pages: '৮৩–৮৬',
    topics: [
      { title: 'ইলমুস সরফের পরিচয়, মৌলিক পরিভাষা ও ৭ প্রকার কালিমা', lesson: 'sarf-parichiti-aqsam' },
      { title: 'আল-মীযানুস সরফী' },
      { title: 'অভিধানে শব্দ খোঁজার নিয়ম (الْكَشْفُ فِي الْمَعَاجِمِ)' },
      { title: 'সহীহ ও মু\'তাল ফে\'লকে দামীরের দিকে ইসনাদ' },
    ],
  },
  {
    n: 7,
    section: 'sarf',
    title: 'মাসদার ও মুশতাক্কাত',
    pages: '৮৭–১০৩',
    topics: [
      { title: 'মাসদার (সুলাসী, রুবাঈ, খুমাসী, সুদাসী)' },
      { title: 'ইসমুল মাররা, ইসমুল হাইআ, মীমী, সিনাঈ ও মুআওয়াল মাসদার' },
      { title: 'ইসমুল ফায়েল ও সীগাতুল মুবালাগা' },
      { title: 'ইসমুল মাফউল', lesson: 'ism-maful' },
      { title: 'আস-সিফাতুল মুশাব্বাহা ও ইসমুত তাফযীল' },
      { title: 'ইসমুয যামান ও মাকান, ইসমুল আলা' },
      { title: 'আসমাউল আফআল' },
    ],
  },
  {
    n: 8,
    section: 'sarf',
    title: 'শব্দ পরিবর্তন ও সূক্ষ্ম বিধান',
    pages: '১০৪–১১২',
    topics: [
      { title: 'তাসগীর' },
      { title: 'নসব (সম্বন্ধবাচক শব্দ)' },
      { title: 'ই\'লাল (কালব, তাসকীন ও হাযফ)' },
      { title: 'ইবদাল, ইদগাম ও ওয়াকফ' },
      { title: 'মাহমূযের ৬টি কায়দা', lesson: 'qawaid-mahmuz' },
      { title: 'মিসাল (মু\'তাল ফা)-এর ৭টি কায়দা', lesson: 'qawaid-misal' },
      { title: 'আজওয়াফ (মু\'তাল আইন)-এর ৯টি কায়দা', lesson: 'qawaid-ajwaf' },
      { title: 'নাকিস (মু\'তাল লাম)-এর ৯টি কায়দা', lesson: 'qawaid-naqis' },
      { title: 'আজওয়াফ ও নাকিসের সরফে সগীর ও তা\'লীলাত', lesson: 'sarf-saghir-talilat' },
      { title: 'মুদা\'আফ ও ইদগামের ৩টি কায়দা', lesson: 'qawaid-mudaaf-idgham' },
    ],
  },
  {
    n: 9,
    section: 'imla',
    title: 'বানান ও শব্দবিধি',
    pages: '১১৩–১১৬',
    topics: [
      { title: 'মামনূ\' মিনাস সরফ' },
      { title: 'হামযাতুল কাত\' ও হামযাতুল ওয়াসল' },
      { title: 'মাঝের হামযা লেখার নিয়ম (رَسْمُ الْهَمْزَةِ الْمُتَوَسِّطَةِ)', lesson: 'hamza-mutawassita' },
      { title: 'শেষের হামযা লেখার নিয়ম (رَسْمُ الْهَمْزَةِ الْمُتَطَرِّفَةِ)' },
    ],
  },
  {
    n: 10,
    section: 'imla',
    title: 'বিবিধ সূক্ষ্ম পার্থক্য ও হরফের প্রকারভেদ',
    pages: '১১৭–১২৫',
    topics: [
      { title: 'মুতাফাররিকাত নাহবিয়্যা: গোল তা ও লম্বা তা' },
      { title: 'মুতাফাররিকাত: ইম্মা-আম্মা, ইয-ইযা-ইযান, সুম্মা-সাম্মা ইত্যাদি' },
      { title: 'আনওয়াউল আদাওয়াত (১): মান, লা, মা, লাম' },
      { title: 'আনওয়াউল আদাওয়াত (২): ওয়াও, ফা, ইয়া, নূন, আলিফ, হামযা' },
      { title: 'আনওয়াউল আদাওয়াত (৩): লাও, হাত্তা, আইয়ু' },
    ],
  },
];

export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);
