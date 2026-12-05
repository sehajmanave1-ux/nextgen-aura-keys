const COMMON_WORDS: string[] = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
  'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other',
  'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
  'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
  'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us',
  'hello', 'hey', 'hi', 'thanks', 'thank', 'please', 'sorry', 'great', 'awesome',
  'amazing', 'cool', 'nice', 'love', 'blur', 'keyboard', 'glass', 'frosted',
  'window', 'screen', 'theme', 'dark', 'light', 'color', 'tint', 'opacity',
  'border', 'settings', 'typing', 'swipe', 'cursor', 'clipboard', 'emoji',
  'message', 'chat', 'photo', 'scroll', 'scrolling', 'behind', 'through',
  'android', 'mobile', 'phone', 'layout', 'design', 'contrast', 'smooth',
  'fast', 'clean', 'sharp', 'bright', 'sunset', 'alpine', 'kyoto', 'lantern',
  'morning', 'evening', 'night', 'tonight', 'today', 'tomorrow', 'yesterday',
  'meeting', 'studio', 'coffee', 'sketch', 'prototype', 'testing', 'check',
  'looks', 'feels', 'really', 'very', 'much', 'more', 'better', 'best',
  'working', 'works', 'ready', 'done', 'almost', 'around', 'before', 'later',
  'soon', 'sure', 'okay', 'yeah', 'yes', 'maybe', 'probably', 'definitely',
  'actually', 'seriously', 'literally', 'exactly', 'basically', 'honestly',
  'send', 'sent', 'receive', 'received', 'believe', 'separate', 'calendar',
  'friend', 'friends', 'until', 'always', 'never', 'often', 'sometimes',
  'because', 'though', 'through', 'thought', 'enough', 'where', 'while',
  'start', 'started', 'starting', 'update', 'updated', 'version', 'sample',
  'feature', 'features', 'option', 'options', 'change', 'changed', 'switch',
  'toggle', 'slider', 'radius', 'number', 'numbers', 'symbol', 'symbols',
  'letter', 'letters', 'word', 'words', 'space', 'spacebar', 'delete',
  'backspace', 'enter', 'return', 'shift', 'caps', 'sound', 'volume',
  'haptic', 'vibration', 'delay', 'height', 'short', 'tall', 'normal',
  'dictionary', 'personal', 'suggest', 'suggestion', 'suggestions', 'correct',
  'autocorrect', 'feedback', 'preview', 'wallpaper', 'background', 'surface',
  'transparent', 'translucent', 'opaque', 'fallback', 'adaptive', 'dynamic',
  'weather', 'rain', 'music', 'camera', 'picture', 'image', 'link', 'share',
  'project', 'github', 'code', 'build', 'app', 'application', 'interface',
  'touch', 'tap', 'hold', 'drag', 'press', 'quick', 'easy', 'simple',
  'going', 'coming', 'getting', 'making', 'taking', 'looking', 'feeling',
  'trying', 'using', 'adding', 'saving', 'pinned', 'copied', 'pasted',
  'here', 'there', 'right', 'left', 'down', 'next', 'last', 'same', 'such',
  'each', 'every', 'both', 'few', 'many', 'several', 'someone', 'something',
  'everything', 'anything', 'nothing', 'everyone', 'anyone', 'home', 'office',
  'place', 'world', 'life', 'week', 'month', 'hour', 'minute', 'second',
  'wait', 'keep', 'help', 'talk', 'call', 'text', 'read', 'write', 'typed',
  'type', 'open', 'close', 'show', 'hide', 'turn', 'move', 'play', 'stop',
];

const COMMON_TYPOS: Record<string, string> = {
  teh: 'the',
  hte: 'the',
  adn: 'and',
  taht: 'that',
  tath: 'that',
  wiht: 'with',
  wtih: 'with',
  woudl: 'would',
  coudl: 'could',
  shoudl: 'should',
  recieve: 'receive',
  seperate: 'separate',
  occured: 'occurred',
  definately: 'definitely',
  untill: 'until',
  becuase: 'because',
  beacuse: 'because',
  freind: 'friend',
  beleive: 'believe',
  calender: 'calendar',
  tommorow: 'tomorrow',
  tomorow: 'tomorrow',
  mesage: 'message',
  keybord: 'keyboard',
  keybaord: 'keyboard',
  blure: 'blur',
  scrol: 'scroll',
  thnaks: 'thanks',
  thx: 'thanks',
  helo: 'hello',
  helllo: 'hello',
  im: "I'm",
  ive: "I've",
  dont: "don't",
  cant: "can't",
  wont: "won't",
  didnt: "didn't",
  isnt: "isn't",
  youre: "you're",
  theyre: "they're",
  thats: "that's",
  whats: "what's",
};

const BIGRAMS: Record<string, string[]> = {
  how: ['are', 'is', 'was'],
  what: ['is', 'are', 'do'],
  thank: ['you', 'goodness', 'everyone'],
  thanks: ['for', 'so', 'again'],
  good: ['morning', 'night', 'idea'],
  on: ['my', 'the', 'your'],
  my: ['way', 'phone', 'keyboard'],
  let: ['me', 'us', 'know'],
  i: ['am', 'think', 'love'],
  "i'm": ['on', 'testing', 'going'],
  looks: ['great', 'awesome', 'clean'],
  feels: ['smooth', 'great', 'super'],
  just: ['tested', 'sent', 'checked'],
  try: ['scrolling', 'typing', 'switching'],
  behind: ['the', 'this', 'everything'],
  the: ['keyboard', 'blur', 'chat'],
  blur: ['radius', 'strength', 'effect'],
};

const OFFENSIVE_WORDS = new Set([
  'damn', 'hell', 'crap', 'idiot', 'stupid', 'dumb', 'sucks', 'trash',
]);

function editDistance(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 2) return 99;
  const dp: number[][] = Array.from({ length: la + 1 }, () => Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[la][lb];
}

export interface PredictionResult {
  suggestions: string[];
  autoCorrectCandidate: string | null;
  activeWord: string;
  wordStartIndex: number;
}

const COMMON_WORD_SET = new Set(COMMON_WORDS);

export function getPredictions(
  textBeforeCursor: string,
  personalDictionary: string[],
  blockOffensiveWords: boolean
): PredictionResult {
  const match = textBeforeCursor.match(/([A-Za-z']+)$/);
  const activeWord = match ? match[1] : '';
  const wordStartIndex = match ? textBeforeCursor.length - activeWord.length : textBeforeCursor.length;

  const extraPersonal = personalDictionary.filter((w) => !COMMON_WORD_SET.has(w.toLowerCase()));
  const combinedVocab = [...extraPersonal, ...COMMON_WORDS].filter(
    (w) => !blockOffensiveWords || !OFFENSIVE_WORDS.has(w.toLowerCase())
  );

  // If no active word, return contextual next-word predictions
  if (!activeWord) {
    const prevTokens = textBeforeCursor.trim().toLowerCase().split(/\s+/);
    const lastToken = prevTokens[prevTokens.length - 1]?.replace(/[^a-z']/g, '') ?? '';
    const nextChoices = BIGRAMS[lastToken] ?? ['Hey', 'The', 'Looks'];
    return {
      suggestions: nextChoices.slice(0, 3),
      autoCorrectCandidate: null,
      activeWord: '',
      wordStartIndex,
    };
  }

  const lower = activeWord.toLowerCase();
  const isCapitalized = activeWord[0] === activeWord[0].toUpperCase() && activeWord[0] !== activeWord[0].toLowerCase();
  const formatCase = (word: string) =>
    isCapitalized && word[0] !== 'I' ? word[0].toUpperCase() + word.slice(1) : word;

  // Direct typo lookup
  const directTypo = COMMON_TYPOS[lower];

  // Prefix matches
  const prefixMatches = combinedVocab.filter((w) => w.toLowerCase().startsWith(lower));

  // Fuzzy matches if word length >= 2
  const fuzzyMatches =
    lower.length >= 2
      ? combinedVocab
          .map((w) => ({ word: w, dist: editDistance(lower, w.toLowerCase()) }))
          .filter((entry) => entry.dist > 0 && entry.dist <= (lower.length <= 4 ? 1 : 2))
          .sort((a, b) => a.dist - b.dist)
          .map((entry) => entry.word)
      : [];

  const exactMatch = combinedVocab.find((w) => w.toLowerCase() === lower);

  let autoCorrectCandidate: string | null = null;
  if (directTypo && (!blockOffensiveWords || !OFFENSIVE_WORDS.has(directTypo.toLowerCase()))) {
    autoCorrectCandidate = formatCase(directTypo);
  } else if (!exactMatch && lower.length >= 3 && fuzzyMatches.length > 0) {
    autoCorrectCandidate = formatCase(fuzzyMatches[0]);
  }

  const ordered: string[] = [];
  const pushUnique = (candidate: string) => {
    const formatted = formatCase(candidate);
    if (!ordered.some((existing) => existing.toLowerCase() === formatted.toLowerCase())) {
      ordered.push(formatted);
    }
  };

  if (exactMatch) {
    pushUnique(exactMatch);
  } else if (autoCorrectCandidate) {
    pushUnique(autoCorrectCandidate);
  } else {
    pushUnique(activeWord);
  }

  for (const w of prefixMatches) {
    if (ordered.length >= 3) break;
    pushUnique(w);
  }

  for (const w of fuzzyMatches) {
    if (ordered.length >= 3) break;
    pushUnique(w);
  }

  // Ensure 3 slots when possible
  if (ordered.length < 3 && !ordered.includes(activeWord)) {
    ordered.push(activeWord);
  }

  return {
    suggestions: ordered.slice(0, 3),
    autoCorrectCandidate,
    activeWord,
    wordStartIndex,
  };
}
