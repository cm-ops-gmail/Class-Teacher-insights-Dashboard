/** The subjects a recap can be themed for. */
import type { Outfit } from './figure';

export type Theme = {
  id: string;
  /** Name in Bangla, shown in the video, and in English, shown in the picker. */
  bn: string;
  en: string;
  emoji: string;
  /** Light, main and dark colours. */
  colors: [string, string, string];
  outfit: Outfit;
  /** Picture names from `icons.ts`, or symbols to draw as lettering. */
  icons: string[];
  /** What is written on the classroom board. */
  board: [string, string];
  /** Praise in the subject's own language. */
  praise: string;
  /** Words in course names that suggest this subject. */
  match: RegExp;
};

const P = {
  blue: ['#7cc4ff', '#2f7de0', '#122a63'],
  indigo: ['#a7b0ff', '#5a5fe0', '#1f1c5c'],
  teal: ['#7be8d6', '#169a8c', '#083f45'],
  green: ['#a9e673', '#3a9a45', '#10412c'],
  amber: ['#ffd97a', '#e8912a', '#5c2c0c'],
  red: ['#ff9f9a', '#d8404a', '#560f22'],
  purple: ['#d7a8ff', '#8a45d0', '#331056'],
  pink: ['#ffb0d6', '#dc4a90', '#560f3a'],
  slate: ['#b7cbe6', '#4f6d9c', '#1a2844'],
} satisfies Record<string, [string, string, string]>;

const T = (
  id: string, bn: string, en: string, emoji: string, colors: Theme['colors'], outfit: Outfit, icons: string, board: [string, string], praise: string, match: RegExp
): Theme => ({ id, bn, en, emoji, colors, outfit, icons: icons.split(' '), board, praise, match });

export const THEMES: Theme[] = [
  T('general', 'সব বিষয়', 'All subjects', '🎓', P.blue, 'polo', 'book bulb globe rocket atom quill', ['স্বপ্ন দেখা', 'আর এগিয়ে যাওয়া'], 'আপনি শেখান, স্বপ্ন দেখান!', /$^/),
  T('math', 'গণিত', 'Math', '➗', P.indigo, 'polo', 'π √ ∑ calculator ruler ∞', ['a² + b² = c²', '(a+b)² = a² + 2ab + b²'], 'সব সমীকরণের সমাধান, আপনি!', /math|গণিত/i),
  T('higher-math', 'উচ্চতর গণিত', 'Higher Math', '∫', P.purple, 'polo', '∫ θ ∑ dx ruler ∞', ['∫ x dx = x²/2 + c', 'sin²θ + cos²θ = 1'], 'আপনার সীমা অসীমে!', /higher\s*math|\bh\.?\s*math|উচ্চতর/i),
  T('physics', 'পদার্থবিজ্ঞান', 'Physics', '⚛️', P.blue, 'polo', 'atom magnet rocket bulb planet λ', ['F = ma', 'E = mc²'], 'আপনার আকর্ষণ মহাকর্ষের মতো!', /physic|পদার্থ/i),
  T('chemistry', 'রসায়ন', 'Chemistry', '🧪', P.teal, 'coat', 'flask tube atom O₂ H₂O bulb', ['2H₂ + O₂ → 2H₂O', 'PV = nRT'], 'শেখার সেরা বিক্রিয়া, আপনি!', /chem|রসায়ন/i),
  T('biology', 'জীববিজ্ঞান', 'Biology', '🧬', P.green, 'coat', 'dna leaf microscope heartbeat brain tube', ['DNA → RNA → প্রোটিন', 'কোষ: জীবনের একক'], 'ক্লাসের প্রাণ, আপনি!', /biolog|জীব|botany|zoology/i),
  T('science', 'সাধারণ বিজ্ঞান', 'Science', '🔬', P.teal, 'coat', 'microscope atom planet flask leaf magnet', ['প্রশ্ন → পরীক্ষা', '→ আবিষ্কার'], 'কৌতূহল জাগানোর জাদুকর!', /science|বিজ্ঞান/i),
  T('ict', 'আইসিটি', 'ICT', '💻', P.indigo, 'polo', 'laptop chip 01 </> gear bulb', ['(1010)₂ = (10)₁₀', '<h1>Hello!</h1>'], 'আপনার ক্লাস শতভাগ বাগমুক্ত!', /\bict\b|আইসিটি|comput|program|coding/i),
  T('engineering', 'ইঞ্জিনিয়ারিং', 'Engineering', '⚙️', P.slate, 'blazer', 'gear ruler chip rocket bulb laptop', ['নকশা → নির্মাণ', 'কর্মদক্ষতা = লভ্য ÷ প্রদত্ত'], 'আগামীর কারিগর গড়েন আপনি!', /engineer|ইঞ্জিনিয়ার|প্রকৌশল|buet/i),
  T('medical', 'মেডিকেল', 'Medical', '🩺', P.red, 'coat', 'stethoscope heartbeat dna brain microscope tube', ['সেবাই ধর্ম', 'হৃৎপিণ্ড: ৪ প্রকোষ্ঠ'], 'আগামীর ডাক্তারদের পথপ্রদর্শক!', /medical|মেডিকেল|dental/i),
  T('statistics', 'পরিসংখ্যান', 'Statistics', '📊', P.teal, 'polo', 'bars pie σ trend μ calculator', ['x̄ = Σx / n', 'σ² = Σ(x − x̄)² / n'], 'সব গড়ের ঊর্ধ্বে, আপনি!', /statist|পরিসংখ্যান/i),
  T('accounting', 'হিসাববিজ্ঞান', 'Accounting', '🧾', P.green, 'blazer', 'ledger calculator coin scale bars %', ['সম্পদ = দায় + মালিকানা', 'ডেবিট = ক্রেডিট'], 'আপনার অবদানের হিসাব মেলে না!', /account|হিসাব/i),
  T('finance', 'ফিন্যান্স ও ব্যাংকিং', 'Finance & Banking', '💰', P.amber, 'blazer', 'coin trend briefcase bars calculator %', ['FV = PV (1 + i)ⁿ', 'ঝুঁকি ↔ মুনাফা'], 'শিক্ষার্থীদের সেরা বিনিয়োগ, আপনি!', /financ|bank|ফিন্যান্স|ব্যাংক/i),
  T('marketing', 'মার্কেটিং', 'Marketing', '📣', P.pink, 'blazer', 'megaphone target trend people pie bulb', ['Product · Price', 'Place · Promotion'], 'আপনিই সেরা ব্র্যান্ড!', /market|মার্কেটিং|বিপণন/i),
  T('management', 'ব্যবস্থাপনা', 'Management', '📋', P.slate, 'blazer', 'people target briefcase gear bars bulb', ['পরিকল্পনা → সংগঠন', '→ নেতৃত্ব → নিয়ন্ত্রণ'], 'নেতৃত্বের সেরা উদাহরণ!', /manage|ব্যবস্থাপনা/i),
  T('business', 'ব্যবসায় উদ্যোগ', 'Business Studies', '💼', P.amber, 'blazer', 'briefcase coin trend bulb people target', ['আইডিয়া → উদ্যোগ', '→ সাফল্য'], 'সফলতার সেরা উদ্যোক্তা!', /business|ব্যবসা|entrepreneur|\biba\b|\bbba\b/i),
  T('economics', 'অর্থনীতি', 'Economics', '📈', P.green, 'blazer', 'trend coin scale bars globe pie', ['চাহিদা ↔ যোগান', 'GDP = C + I + G + (X−M)'], 'আপনার চাহিদা সবসময় তুঙ্গে!', /econom|অর্থনীতি/i),
  T('civics', 'পৌরনীতি ও সুশাসন', 'Civics', '🏛️', P.red, 'blazer', 'parliament ballot scale people minar book', ['নাগরিক · অধিকার', '· কর্তব্য'], 'সুনাগরিক গড়ার কারিগর!', /civic|পৌরনীতি|সুশাসন|politic/i),
  T('history', 'ইতিহাস', 'History', '📜', P.amber, 'polo', 'scroll minar parliament map quill book', ['১৯৫২ → ১৯৭১', 'গৌরবের ইতিহাস'], 'ইতিহাস গড়ছেন আপনি!', /histor|ইতিহাস/i),
  T('geography', 'ভূগোল', 'Geography', '🌍', P.teal, 'polo', 'globe map planet leaf N° trend', ['অক্ষাংশ · দ্রাঘিমাংশ', 'আহ্নিক ও বার্ষিক গতি'], 'শিক্ষার্থীদের পৃথিবী, আপনি!', /geograph|ভূগোল/i),
  T('bgs', 'বাংলাদেশ ও বিশ্বপরিচয়', 'Bangladesh & Global Studies', '🇧🇩', P.green, 'polo', 'minar globe parliament map people book', ['আমার বাংলাদেশ', 'আমাদের পৃথিবী'], 'দেশকে চেনান, বিশ্বকে জানান!', /bgs|global stud|বিশ্বপরিচয়/i),
  T('sociology', 'সমাজবিজ্ঞান', 'Sociology', '👥', P.purple, 'polo', 'people home globe scale book pie', ['ব্যক্তি → পরিবার', '→ সমাজ'], 'সমাজ বদলের কারিগর!', /sociol|social|সমাজ/i),
  T('psychology', 'মনোবিজ্ঞান', 'Psychology', '🧠', P.pink, 'polo', 'brain heartbeat bulb people Ψ book', ['মন · আচরণ', '· অনুভূতি'], 'সবার মন জয় করেছেন আপনি!', /psycho|মনোবিজ্ঞান/i),
  T('logic', 'যুক্তিবিদ্যা', 'Logic', '♟️', P.indigo, 'polo', 'brain ∴ scale ? bulb book', ['p → q', '∴ সিদ্ধান্ত'], 'আপনিই সেরা, যুক্তি পরিষ্কার!', /logic|যুক্তি/i),
  T('law', 'আইন', 'Law', '⚖️', P.slate, 'blazer', 'gavel scale scroll book parliament people', ['ন্যায় · সাম্য', '· অধিকার'], 'রায় একটাই, আপনি সেরা!', /\blaw\b|আইন/i),
  T('bangla', 'বাংলা', 'Bangla', '🪶', P.red, 'polo', 'অ ক ঐ quill minar book', ['মোদের গরব,', 'মোদের আশা'], 'বাংলা ভাষার আলোকবর্তিকা!', /bangla|bengali|বাংলা/i),
  T('english', 'ইংরেজি', 'English', '🔤', P.blue, 'polo', 'A B C quill globe book', ['Dream big.', 'Speak bold.'], 'You are simply the best!', /english|ielts|ইংরেজি|spoken/i),
  T('religion', 'ধর্ম ও নৈতিক শিক্ষা', 'Religion & Ethics', '🌙', P.teal, 'polo', 'book moon heartbeat scroll people bulb', ['সততা · শ্রদ্ধা', '· মানবতা'], 'নৈতিকতার আলো ছড়ান আপনি!', /islam|religio|ইসলাম|ধর্ম|hindu/i),
  T('agriculture', 'কৃষিশিক্ষা', 'Agriculture', '🌾', P.green, 'polo', 'tractor leaf home bulb globe flask', ['মাটি · বীজ', '· ফসল'], 'মেধার বীজ বোনেন আপনি!', /agri|কৃষি/i),
  T('home-science', 'গার্হস্থ্য বিজ্ঞান', 'Home Science', '🏠', P.pink, 'polo', 'home heartbeat leaf people book bulb', ['পুষ্টি · যত্ন', '· পরিবার'], 'যত্নে গড়েন আগামী!', /home sci|home eco|গার্হস্থ্য/i),
  T('art', 'চারু ও কারুকলা', 'Arts & Crafts', '🎨', P.purple, 'polo', 'palette quill bulb leaf book ruler', ['রং · রেখা', '· কল্পনা'], 'আপনার ক্লাসই এক শিল্প!', /\barts?\b|drawing|চারু/i),
  T('gk', 'সাধারণ জ্ঞান', 'General Knowledge', '💡', P.amber, 'polo', 'bulb globe map ? parliament scroll', ['জানার আছে', 'অনেক কিছু!'], 'চলন্ত বিশ্বকোষ, আপনি!', /general knowledge|\bgk\b|\bbcs\b|সাধারণ জ্ঞান/i),
];

/** Best guess from the names of the courses taught. More specific subjects win over broad ones. */
export const guessTheme = (names: string[]): Theme => {
  const broad = ['science', 'math'];
  const score = (th: Theme) => names.filter(n => th.match.test(n)).length - (broad.includes(th.id) ? 0.5 : 0);
  return THEMES.reduce((best, th) => (score(th) > Math.max(0, score(best)) ? th : best), THEMES[0]);
};
