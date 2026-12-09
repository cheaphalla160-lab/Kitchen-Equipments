export type KitchenWord = 'bowl' | 'plate' | 'glass' | 'cup' | 'bottle';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY';

export type HintMode = 'picture_only' | 'show_word';

export interface WordMetadata {
  word: KitchenWord;
  label: string;
  phonetic: string;
  meaningZh: string;
  sentence: string;
  accentHex: string;
  surfaceHex: string;
  borderHex: string;
  textHex: string;
  keyShortcut: string;
}

export const KITCHEN_WORDS: WordMetadata[] = [
  {
    word: 'bowl',
    label: 'bowl',
    phonetic: '/boʊl/',
    meaningZh: '碗',
    sentence: 'A round bowl for warm soup.',
    accentHex: '#EA580C',
    surfaceHex: '#FFF7ED',
    borderHex: '#FDBA74',
    textHex: '#9A3412',
    keyShortcut: '1',
  },
  {
    word: 'plate',
    label: 'plate',
    phonetic: '/pleɪt/',
    meaningZh: '盘子',
    sentence: 'A flat plate for dinner.',
    accentHex: '#059669',
    surfaceHex: '#ECFDF5',
    borderHex: '#6EE7B7',
    textHex: '#065F46',
    keyShortcut: '2',
  },
  {
    word: 'glass',
    label: 'glass',
    phonetic: '/ɡlæs/',
    meaningZh: '玻璃杯',
    sentence: 'A tall glass of fresh water.',
    accentHex: '#0284C7',
    surfaceHex: '#F0F9FF',
    borderHex: '#7DD3FC',
    textHex: '#075985',
    keyShortcut: '3',
  },
  {
    word: 'cup',
    label: 'cup',
    phonetic: '/kʌp/',
    meaningZh: '茶杯',
    sentence: 'A cozy cup with a handle.',
    accentHex: '#D97706',
    surfaceHex: '#FFFBEB',
    borderHex: '#FCD34D',
    textHex: '#92400E',
    keyShortcut: '4',
  },
  {
    word: 'bottle',
    label: 'bottle',
    phonetic: '/ˈbɑːtəl/',
    meaningZh: '瓶子',
    sentence: 'A tall bottle with a cap.',
    accentHex: '#7C3AED',
    surfaceHex: '#F5F3FF',
    borderHex: '#C4B5FD',
    textHex: '#5B21B6',
    keyShortcut: '5',
  },
];

export const WORD_META_MAP: Record<KitchenWord, WordMetadata> = KITCHEN_WORDS.reduce(
  (acc, item) => {
    acc[item.word] = item;
    return acc;
  },
  {} as Record<KitchenWord, WordMetadata>,
);

export interface FallingItem {
  id: string;
  word: KitchenWord;
  variant: number;
  xPct: number;
  yPct: number;
  speedPctPerSec: number;
  swayPhase: number;
  status: 'falling' | 'counter' | 'held' | 'sorted';
  caughtMidAir: boolean;
}

export interface LeaderboardEntry {
  id: string;
  studentName: string;
  score: number;
  sortedCount: number;
  totalItems: number;
  accuracyPct: number;
  timeLeft: number;
  hintMode: HintMode;
  createdAt: string;
}

export interface RoundFeedback {
  id: number;
  type: 'correct' | 'wrong' | 'pickup';
  word: KitchenWord;
  message: string;
  pointsDelta?: number;
}
