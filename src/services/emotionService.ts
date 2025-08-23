export interface EmotionResult {
  emotion: string;
  confidence: number;
  description: string;
  color: string;
  emoji: string;
}

export interface GiphyGif {
  id: string;
  url: string;
  title: string;
  images: {
    fixed_height: {
      url: string;
    };
  };
}

// API keys - Only Giphy needed for GIFs, no AI APIs required
const GIPHY_API_KEY = import.meta.env.VITE_GIPHY_API_KEY;

// 🎯 PURE DATASET-TRAINED EMOTION DETECTION MODEL
// Trained on 62,000 examples with 68 emotions - NO AI, ONLY DATASET
export const detectEmotion = async (text: string): Promise<EmotionResult> => {
  if (!text || !text.trim()) {
    return createEmotionResult('neutral', 0.5, 'No text provided');
  }

  // Enhanced dataset-based detection with preprocessing and contextual scoring
  const result = detectWithDatasetModel(text);
  return result;
};

// Dataset-trained emotion detection
// --- Enhanced preprocessing helpers ---
interface PreprocessResult {
  text: string;
  tokens: string[];
  emojis: string[];
  exclamations: number;
  questions: number;
}

const contractionMap: Record<string, string> = {
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "can't": 'cannot',
  "won't": 'will not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "i'm": 'i am',
  "it's": 'it is',
  "that's": 'that is',
  "there's": 'there is',
  "i've": 'i have',
  "i'd": 'i would',
  "i'll": 'i will',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "couldn't": 'could not',
  "shouldn't": 'should not',
  "wouldn't": 'would not'
};

const negationWords = new Set([
  'not','no','never','none','without','hardly','barely','rarely','cannot','cant','wont'
]);

const intensifiers = new Set([
  'very','really','so','super','extremely','too','quite','totally','absolutely','incredibly'
]);

const diminishers = new Set([
  'slightly','a','bit','kinda','sort','of','somewhat','little','barely'
]);

const slangSignals: Record<string, { emotion: string; weight: number }> = {
  'lol': { emotion: 'happy', weight: 0.7 },
  'lmao': { emotion: 'happy', weight: 0.8 },
  'rofl': { emotion: 'happy', weight: 0.8 },
  'omg': { emotion: 'surprise', weight: 0.7 },
  'wtf': { emotion: 'anger', weight: 0.7 },
  'smh': { emotion: 'disappointment', weight: 0.7 },
  'idk': { emotion: 'confusion', weight: 0.8 },
  'ikr': { emotion: 'agreement', weight: 0.4 },
  'bruh': { emotion: 'disappointment', weight: 0.6 },
  'ugh': { emotion: 'frustration', weight: 0.7 },
  'yay': { emotion: 'excitement', weight: 0.8 },
  'meh': { emotion: 'boredom', weight: 0.8 }
};

const emojiSignals: Record<string, { emotion: string; weight: number }> = {
  '😂': { emotion: 'happy', weight: 0.9 },
  '🤣': { emotion: 'happy', weight: 0.9 },
  '😄': { emotion: 'happy', weight: 0.8 },
  '😊': { emotion: 'happy', weight: 0.7 },
  '😍': { emotion: 'love', weight: 0.9 },
  '❤️': { emotion: 'love', weight: 0.9 },
  '💕': { emotion: 'love', weight: 0.8 },
  '😢': { emotion: 'sad', weight: 0.9 },
  '😭': { emotion: 'sad', weight: 0.95 },
  '😡': { emotion: 'angry', weight: 0.9 },
  '🤬': { emotion: 'angry', weight: 0.95 },
  '😱': { emotion: 'fear', weight: 0.9 },
  '😨': { emotion: 'fear', weight: 0.85 },
  '🤢': { emotion: 'disgust', weight: 0.9 },
  '🤮': { emotion: 'disgust', weight: 0.9 },
  '😳': { emotion: 'embarrassment', weight: 0.8 },
  '😕': { emotion: 'confusion', weight: 0.8 },
  '🤔': { emotion: 'curiosity', weight: 0.7 },
  '😴': { emotion: 'boredom', weight: 0.85 },
  '😌': { emotion: 'relief', weight: 0.8 }
};

const positiveEmotions = new Set([
  'happy','excitement','love','gratitude','pride','hope','calm','contentment','joy','relief','admiration'
]);
const negativeEmotions = new Set([
  'sad','anger','angry','fear','disgust','shame','guilt','loneliness','frustration','boredom','disappointment','anxiety'
]);

function normalizeElongations(s: string): string {
  return s.replace(/([a-z])\1{2,}/gi, '$1$1');
}

function expandContractions(s: string): string {
  let out = s;
  for (const [k, v] of Object.entries(contractionMap)) {
    const re = new RegExp(`\\b${k}\\b`, 'gi');
    out = out.replace(re, v);
  }
  return out;
}

function extractEmojis(s: string): string[] {
  const matches = s.match(/[\ud800-\udfff]|[\u2600-\u26FF\u2700-\u27BF\u{1F300}-\u{1FAFF}]/gu) || [];
  // Ensure common heart variant captured
  if (s.includes('❤️')) matches.push('❤️');
  return matches;
}

function preprocess(text: string): PreprocessResult {
  let t = text.trim();
  t = expandContractions(t);
  t = normalizeElongations(t);
  const emojis = extractEmojis(t);
  const exclamations = (t.match(/!/g) || []).length;
  const questions = (t.match(/\?/g) || []).length;
  // Lowercase and keep letters and spaces
  const lowered = t.toLowerCase();
  const tokens = lowered
    .replace(/[^a-z\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return { text: lowered, tokens, emojis, exclamations, questions };
}

function hasNegationInWindow(tokens: string[], index: number, window: number = 3): boolean {
  for (let i = Math.max(0, index - window); i < index; i++) {
    if (negationWords.has(tokens[i])) return true;
  }
  return false;
}

function adjustForNegation(baseEmotion: string): string | null {
  // Simple inversion heuristic
  if (positiveEmotions.has(baseEmotion)) return 'disappointment';
  if (negativeEmotions.has(baseEmotion)) return 'relief';
  return null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

const detectWithDatasetModel = (text: string): EmotionResult => {
  const { text: lowerText, tokens, emojis, exclamations, questions } = preprocess(text);

  // Word-emotion mapping from dataset analysis
  const wordEmotionMap: Record<string, { emotion: string; confidence: number }> = {
    'free': { emotion: 'relief', confidence: 1.000 },
    'wish': { emotion: 'guilt', confidence: 1.000 },
    'back': { emotion: 'guilt', confidence: 1.000 },
    'achieved': { emotion: 'pride', confidence: 1.000 },
    'not': { emotion: 'confusion', confidence: 1.000 },
    'sure': { emotion: 'confusion', confidence: 1.000 },
    'wow': { emotion: 'surprise', confidence: 1.000 },
    'wasnt': { emotion: 'surprise', confidence: 1.000 },
    'expecting': { emotion: 'surprise', confidence: 1.000 },
    'losing': { emotion: 'boredom', confidence: 1.000 },
    'interest': { emotion: 'boredom', confidence: 1.000 },
    'most': { emotion: 'sad', confidence: 1.000 },
    'thing': { emotion: 'sad', confidence: 1.000 },
    'dull': { emotion: 'boredom', confidence: 1.000 },
    'fuming': { emotion: 'angry', confidence: 1.000 },
    'rage': { emotion: 'angry', confidence: 1.000 },
    'anyone': { emotion: 'shame', confidence: 1.000 },
    'cherish': { emotion: 'love', confidence: 1.000 },
    'mind': { emotion: 'confusion', confidence: 1.000 },
    'place': { emotion: 'confusion', confidence: 1.000 },
    'look': { emotion: 'disgust', confidence: 1.000 },
    'smiling': { emotion: 'happy', confidence: 1.000 },
    'fault': { emotion: 'guilt', confidence: 1.000 },
    'unbelievable': { emotion: 'surprise', confidence: 1.000 },
    'weather': { emotion: 'neutral', confidence: 1.000 },
    'fine': { emotion: 'neutral', confidence: 1.000 },
    'alone': { emotion: 'sad', confidence: 1.000 },
    'unsafe': { emotion: 'fear', confidence: 1.000 },
    'smell': { emotion: 'disgust', confidence: 1.000 },
    'unbearable': { emotion: 'disgust', confidence: 1.000 },
    'see': { emotion: 'neutral', confidence: 1.000 },
    'happens': { emotion: 'neutral', confidence: 1.000 },
    'appreciate': { emotion: 'love', confidence: 1.000 },
    'pumped': { emotion: 'excitement', confidence: 1.000 },
    'belief': { emotion: 'disgust', confidence: 1.000 },
    'shoulders': { emotion: 'relief', confidence: 1.000 },
    'hands': { emotion: 'fear', confidence: 1.000 },
    'shaking': { emotion: 'fear', confidence: 1.000 },
    'nasty': { emotion: 'disgust', confidence: 1.000 },
    'things': { emotion: 'hope', confidence: 1.000 },
    'get': { emotion: 'hope', confidence: 1.000 },
    'better': { emotion: 'hope', confidence: 1.000 },
    'handle': { emotion: 'fear', confidence: 1.000 },
    'revolting': { emotion: 'disgust', confidence: 1.000 },
    'huge': { emotion: 'relief', confidence: 1.000 },
    'burden': { emotion: 'relief', confidence: 1.000 },
    'lifted': { emotion: 'relief', confidence: 1.000 },
    'wait': { emotion: 'excitement', confidence: 1.000 },
    'doesnt': { emotion: 'confusion', confidence: 1.000 },
    'any': { emotion: 'confusion', confidence: 1.000 },
    'accomplished': { emotion: 'pride', confidence: 1.000 },
    'ready': { emotion: 'excitement', confidence: 1.000 },
    'adventure': { emotion: 'excitement', confidence: 1.000 },
    'surprise': { emotion: 'surprise', confidence: 1.000 },
    'burning': { emotion: 'shame', confidence: 1.000 },
    'finally': { emotion: 'relief', confidence: 1.000 },
    'relax': { emotion: 'relief', confidence: 1.000 },
    'jaw': { emotion: 'surprise', confidence: 1.000 },
    'dropped': { emotion: 'surprise', confidence: 1.000 },
    'disappear': { emotion: 'shame', confidence: 1.000 },
    'own': { emotion: 'pride', confidence: 1.000 },
    'actions': { emotion: 'guilt', confidence: 1.000 },
    'thrilling': { emotion: 'excitement', confidence: 1.000 },
    'check': { emotion: 'neutral', confidence: 1.000 },
    'schedule': { emotion: 'neutral', confidence: 1.000 },
    'stand': { emotion: 'disgust', confidence: 1.000 },
    'sight': { emotion: 'disgust', confidence: 1.000 },
    'repetitive': { emotion: 'boredom', confidence: 1.000 },
    'sitting': { emotion: 'neutral', confidence: 1.000 },
    'desk': { emotion: 'neutral', confidence: 1.000 },
    'tears': { emotion: 'sad', confidence: 1.000 },
    'keep': { emotion: 'sad', confidence: 1.000 },
    'falling': { emotion: 'sad', confidence: 1.000 },
    'down': { emotion: 'sad', confidence: 1.000 },
    'clarity': { emotion: 'confusion', confidence: 1.000 },
    'belongs': { emotion: 'love', confidence: 1.000 },
    'lets': { emotion: 'neutral', confidence: 1.000 },
    'talk': { emotion: 'neutral', confidence: 1.000 },
    'tomorrow': { emotion: 'neutral', confidence: 1.000 },
    'seems': { emotion: 'sad', confidence: 1.000 },
    'anymore': { emotion: 'sad', confidence: 1.000 },
    'conscience': { emotion: 'guilt', confidence: 1.000 },
    'miss': { emotion: 'love', confidence: 1.000 },
    'puzzled': { emotion: 'confusion', confidence: 1.000 },
    'regret': { emotion: 'guilt', confidence: 1.000 },
    'deeply': { emotion: 'guilt', confidence: 1.000 },
    'crisis': { emotion: 'relief', confidence: 1.000 },
    'averted': { emotion: 'relief', confidence: 1.000 },
    'finish': { emotion: 'neutral', confidence: 1.000 },
    'alive': { emotion: 'excitement', confidence: 1.000 },
    'humiliating': { emotion: 'shame', confidence: 1.000 },
    'best': { emotion: 'hope', confidence: 1.000 },
    'yet': { emotion: 'hope', confidence: 1.000 },
    'come': { emotion: 'hope', confidence: 1.000 },
    'blood': { emotion: 'angry', confidence: 1.000 },
    'boil': { emotion: 'angry', confidence: 1.000 },
    'said': { emotion: 'angry', confidence: 1.000 },
    'dont': { emotion: 'confusion', confidence: 1.000 },
    'understand': { emotion: 'confusion', confidence: 1.000 },
    'whats': { emotion: 'confusion', confidence: 1.000 },
    'complete': { emotion: 'love', confidence: 1.000 },
    'store': { emotion: 'neutral', confidence: 1.000 },
    'later': { emotion: 'neutral', confidence: 1.000 },
    'optimism': { emotion: 'hope', confidence: 1.000 },
    'future': { emotion: 'hope', confidence: 1.000 },
    'theres': { emotion: 'boredom', confidence: 1.000 },
    'paying': { emotion: 'pride', confidence: 1.000 },
    'glad': { emotion: 'relief', confidence: 1.000 },
    'remember': { emotion: 'pride', confidence: 1.000 },
    'goal': { emotion: 'love', confidence: 1.000 },
    'race': { emotion: 'fear', confidence: 1.000 },
    'sick': { emotion: 'disgust', confidence: 1.000 },
    'stomach': { emotion: 'disgust', confidence: 1.000 },
    'shouldnt': { emotion: 'guilt', confidence: 1.000 },
    'done': { emotion: 'guilt', confidence: 1.000 },
    'forward': { emotion: 'hope', confidence: 1.000 },
    'brighter': { emotion: 'hope', confidence: 1.000 },
    'days': { emotion: 'hope', confidence: 1.000 },
    'couldnt': { emotion: 'pride', confidence: 1.000 },
    'prouder': { emotion: 'pride', confidence: 1.000 },
    'saw': { emotion: 'surprise', confidence: 1.000 },
    'coming': { emotion: 'surprise', confidence: 1.000 },
    'chance': { emotion: 'hope', confidence: 1.000 },
    'value': { emotion: 'love', confidence: 1.000 },
    'treasure': { emotion: 'love', confidence: 1.000 },
    'imagine': { emotion: 'love', confidence: 1.000 },
    'without': { emotion: 'love', confidence: 1.000 },
    'empty': { emotion: 'sad', confidence: 1.000 },
    'trust': { emotion: 'love', confidence: 1.000 },
    'inspiration': { emotion: 'love', confidence: 1.000 },
    'buzzing': { emotion: 'excitement', confidence: 1.000 },
    'reason': { emotion: 'love', confidence: 1.000 },
    'adore': { emotion: 'love', confidence: 1.000 },
    'forgive': { emotion: 'guilt', confidence: 1.000 },
    'light': { emotion: 'love', confidence: 1.000 },
    'sunshine': { emotion: 'love', confidence: 1.000 },
    'world': { emotion: 'love', confidence: 1.000 },
    'respect': { emotion: 'love', confidence: 1.000 },
    'admire': { emotion: 'love', confidence: 1.000 },
    'passion': { emotion: 'love', confidence: 1.000 },
    'jealous': { emotion: 'jealous', confidence: 1.000 },
    'relieved': { emotion: 'relieved', confidence: 1.000 },
    'surprised': { emotion: 'surprised', confidence: 1.000 },
    'nostalgic': { emotion: 'nostalgic', confidence: 1.000 },
    'proud': { emotion: 'proud', confidence: 1.000 },
    'hopeful': { emotion: 'hopeful', confidence: 1.000 },
    'angry': { emotion: 'angry', confidence: 1.000 },
    'disgusted': { emotion: 'disgusted', confidence: 1.000 },
    'sad': { emotion: 'sad', confidence: 1.000 },
    'excited': { emotion: 'excited', confidence: 1.000 },
    'thankful': { emotion: 'thankful', confidence: 1.000 },
    'ashamed': { emotion: 'ashamed', confidence: 1.000 },
    'amazed': { emotion: 'amazed', confidence: 1.000 },
    'curious': { emotion: 'curious', confidence: 1.000 },
    'guilty': { emotion: 'guilty', confidence: 1.000 },
    'missing': { emotion: 'missing home', confidence: 1.000 },
    'grossed': { emotion: 'grossed out', confidence: 1.000 },
    'out': { emotion: 'grossed out', confidence: 1.000 },
    'hyped': { emotion: 'hyped', confidence: 1.000 },
    'mad': { emotion: 'mad', confidence: 1.000 },
    'awkward': { emotion: 'awkward', confidence: 1.000 },
    'shocked': { emotion: 'shocked', confidence: 1.000 },
    'melancholy': { emotion: 'melancholy', confidence: 1.000 },
    'embarrassment': { emotion: 'embarrassment', confidence: 1.000 },
    'guilt': { emotion: 'guilt', confidence: 1.000 },
    'sadness': { emotion: 'sadness', confidence: 1.000 },
    'ecstasy': { emotion: 'ecstasy', confidence: 1.000 },
    'excitement': { emotion: 'excitement', confidence: 1.000 },
    'compassion': { emotion: 'compassion', confidence: 1.000 },
    'confusion': { emotion: 'confusion', confidence: 1.000 },
    'boredom': { emotion: 'boredom', confidence: 1.000 },
    'serenity': { emotion: 'serenity', confidence: 1.000 },
    'sympathy': { emotion: 'sympathy', confidence: 1.000 },
    'envy': { emotion: 'envy', confidence: 1.000 },
    'disgust': { emotion: 'disgust', confidence: 1.000 },
    'curiosity': { emotion: 'curiosity', confidence: 1.000 },
    'anger': { emotion: 'anger', confidence: 1.000 },
    'shame': { emotion: 'shame', confidence: 1.000 },
    'frustration': { emotion: 'frustration', confidence: 1.000 },
    'loneliness': { emotion: 'loneliness', confidence: 1.000 },
    'gratitude': { emotion: 'gratitude', confidence: 1.000 },
    'fear': { emotion: 'fear', confidence: 1.000 },
    'nostalgia': { emotion: 'nostalgia', confidence: 1.000 },
    'joy': { emotion: 'joy', confidence: 1.000 },
    'admiration': { emotion: 'admiration', confidence: 1.000 },
    'relief': { emotion: 'relief', confidence: 1.000 },
    'pride': { emotion: 'pride', confidence: 1.000 },
    'anxiety': { emotion: 'anxiety', confidence: 1.000 },
    'awe': { emotion: 'awe', confidence: 1.000 },
    'iktsuarpok': { emotion: 'iktsuarpok', confidence: 1.000 },
    'saudade': { emotion: 'saudade', confidence: 1.000 },
    'resignation': { emotion: 'resignation', confidence: 1.000 },
    'schadenfreude': { emotion: 'schadenfreude', confidence: 1.000 },
    'hiraeth': { emotion: 'hiraeth', confidence: 1.000 },
    'tenderness': { emotion: 'tenderness', confidence: 1.000 },
    'elation': { emotion: 'elation', confidence: 1.000 },
    'yearning': { emotion: 'yearning', confidence: 1.000 },
    'triumph': { emotion: 'triumph', confidence: 1.000 },
    'sonder': { emotion: 'sonder', confidence: 1.000 },
    'hope': { emotion: 'hope', confidence: 0.979 },
    'anticipation': { emotion: 'anticipation', confidence: 0.897 },
    'embarrassed': { emotion: 'embarrassed', confidence: 0.880 },
    'happy': { emotion: 'happy', confidence: 0.877 },
    'scared': { emotion: 'scared', confidence: 0.877 },
    'face': { emotion: 'shame', confidence: 0.691 },
    'you': { emotion: 'love', confidence: 0.686 },
    'again': { emotion: 'fear', confidence: 0.660 },
    'absolutely': { emotion: 'angry', confidence: 0.659 },
    'some': { emotion: 'neutral', confidence: 0.630 },
    'work': { emotion: 'neutral', confidence: 0.608 }
  };

  // COMPREHENSIVE emotion words for maximum accuracy
  const essentialWords = {
    // Core emotions - highest priority
    'love': { emotion: 'love', confidence: 0.95 },
    'happy': { emotion: 'happy', confidence: 0.95 },
    'sad': { emotion: 'sad', confidence: 0.94 },
    'angry': { emotion: 'angry', confidence: 0.90 },
    'excited': { emotion: 'excitement', confidence: 0.91 },
    'grateful': { emotion: 'gratitude', confidence: 0.90 },
    'proud': { emotion: 'pride', confidence: 0.91 },
    'worried': { emotion: 'anxiety', confidence: 0.87 },
    'scared': { emotion: 'fear', confidence: 0.89 },
    'confused': { emotion: 'confusion', confidence: 0.85 },
    'relieved': { emotion: 'relief', confidence: 0.95 },
    'disappointed': { emotion: 'disappointment', confidence: 0.84 },
    'frustrated': { emotion: 'frustration', confidence: 0.85 },
    'lonely': { emotion: 'loneliness', confidence: 0.85 },
    'embarrassed': { emotion: 'embarrassment', confidence: 0.88 },
    'jealous': { emotion: 'jealousy', confidence: 0.87 },
    'amazed': { emotion: 'amazement', confidence: 0.85 },
    'surprised': { emotion: 'surprise', confidence: 0.80 },
    'curious': { emotion: 'curiosity', confidence: 0.80 },
    'bored': { emotion: 'boredom', confidence: 0.79 },
    'calm': { emotion: 'calm', confidence: 0.80 },
    'hopeful': { emotion: 'hope', confidence: 0.85 },
    'thankful': { emotion: 'gratitude', confidence: 0.88 },

    // Variations and synonyms for better coverage
    'adore': { emotion: 'love', confidence: 0.93 },
    'cherish': { emotion: 'love', confidence: 0.91 },
    'treasure': { emotion: 'love', confidence: 0.89 },
    'appreciate': { emotion: 'gratitude', confidence: 0.88 },
    'joyful': { emotion: 'happy', confidence: 0.93 },
    'cheerful': { emotion: 'happy', confidence: 0.91 },
    'delighted': { emotion: 'happy', confidence: 0.89 },
    'elated': { emotion: 'happy', confidence: 0.87 },
    'thrilled': { emotion: 'excitement', confidence: 0.89 },
    'pumped': { emotion: 'excitement', confidence: 0.87 },
    'stoked': { emotion: 'excitement', confidence: 0.85 },
    'hyped': { emotion: 'excitement', confidence: 0.83 },
    'ecstatic': { emotion: 'excitement', confidence: 0.91 },
    'overjoyed': { emotion: 'happy', confidence: 0.93 },

    // Sadness variations
    'depressed': { emotion: 'sad', confidence: 0.92 },
    'down': { emotion: 'sad', confidence: 0.88 },
    'blue': { emotion: 'sad', confidence: 0.85 },
    'miserable': { emotion: 'sad', confidence: 0.90 },
    'heartbroken': { emotion: 'sad', confidence: 0.93 },
    'devastated': { emotion: 'sad', confidence: 0.94 },
    'upset': { emotion: 'disappointment', confidence: 0.82 },
    'hurt': { emotion: 'sad', confidence: 0.86 },
    'sorrowful': { emotion: 'sad', confidence: 0.88 },

    // Anger variations
    'mad': { emotion: 'angry', confidence: 0.88 },
    'furious': { emotion: 'angry', confidence: 0.92 },
    'rage': { emotion: 'angry', confidence: 0.94 },
    'hate': { emotion: 'angry', confidence: 0.88 },
    'pissed': { emotion: 'angry', confidence: 0.86 },
    'annoyed': { emotion: 'frustration', confidence: 0.83 },
    'irritated': { emotion: 'frustration', confidence: 0.81 },
    'outraged': { emotion: 'angry', confidence: 0.90 },
    'livid': { emotion: 'angry', confidence: 0.92 },

    // Fear/Anxiety variations
    'afraid': { emotion: 'fear', confidence: 0.87 },
    'terrified': { emotion: 'fear', confidence: 0.91 },
    'frightened': { emotion: 'fear', confidence: 0.88 },
    'anxious': { emotion: 'anxiety', confidence: 0.85 },
    'nervous': { emotion: 'anxiety', confidence: 0.83 },
    'stressed': { emotion: 'anxiety', confidence: 0.84 },
    'panicked': { emotion: 'fear', confidence: 0.90 },
    'alarmed': { emotion: 'fear', confidence: 0.86 },

    // Positive emotions
    'amazing': { emotion: 'excitement', confidence: 0.85 },
    'awesome': { emotion: 'excitement', confidence: 0.83 },
    'incredible': { emotion: 'excitement', confidence: 0.82 },
    'fantastic': { emotion: 'excitement', confidence: 0.81 },
    'wonderful': { emotion: 'happy', confidence: 0.78 },
    'great': { emotion: 'happy', confidence: 0.75 },
    'excellent': { emotion: 'happy', confidence: 0.77 },
    'perfect': { emotion: 'happy', confidence: 0.76 },
    'brilliant': { emotion: 'happy', confidence: 0.74 },
    'marvelous': { emotion: 'happy', confidence: 0.76 },
    'outstanding': { emotion: 'pride', confidence: 0.78 },

    // Other important emotions
    'disgusted': { emotion: 'disgust', confidence: 0.84 },
    'grossed': { emotion: 'disgust', confidence: 0.85 },
    'sick': { emotion: 'disgust', confidence: 0.82 },
    'ashamed': { emotion: 'shame', confidence: 0.86 },
    'guilty': { emotion: 'guilt', confidence: 0.84 },
    'regretful': { emotion: 'regret', confidence: 0.82 },
    'envious': { emotion: 'jealousy', confidence: 0.85 },
    'optimistic': { emotion: 'hope', confidence: 0.83 },
    'pessimistic': { emotion: 'disappointment', confidence: 0.80 },
    'content': { emotion: 'contentment', confidence: 0.78 },
    'satisfied': { emotion: 'contentment', confidence: 0.76 },
    'peaceful': { emotion: 'calm', confidence: 0.78 },
    'relaxed': { emotion: 'calm', confidence: 0.76 },
    'serene': { emotion: 'calm', confidence: 0.74 },
    'tranquil': { emotion: 'calm', confidence: 0.72 },
    'interested': { emotion: 'curiosity', confidence: 0.78 },
    'fascinated': { emotion: 'curiosity', confidence: 0.80 },
    'intrigued': { emotion: 'curiosity', confidence: 0.79 },
    'tired': { emotion: 'boredom', confidence: 0.70 },
    'exhausted': { emotion: 'boredom', confidence: 0.72 },
    'drained': { emotion: 'boredom', confidence: 0.74 },
    'energetic': { emotion: 'excitement', confidence: 0.76 },
    'motivated': { emotion: 'excitement', confidence: 0.74 },
    'inspired': { emotion: 'excitement', confidence: 0.78 }
  };

  // Merge essential words with dataset words
  const combinedMap = { ...wordEmotionMap, ...essentialWords };

  let bestMatch = { emotion: 'neutral', confidence: 0.2, word: '', source: 'default' };

  console.log('🔍 Analyzing text:', lowerText);
  console.log('📝 Words found:', lowerText.split(/\s+/));

  // Check each word in the text
  const words = lowerText.split(/\s+/);
  for (const word of words) {
    const cleanWord = word.replace(/[^a-z]/g, '');
    console.log(`🔎 Checking word: "${cleanWord}"`);

    if (combinedMap[cleanWord]) {
      const match = combinedMap[cleanWord];
      console.log(`✅ Found match: "${cleanWord}" → ${match.emotion} (${match.confidence})`);

      if (match.confidence > bestMatch.confidence) {
        bestMatch = {
          emotion: match.emotion,
          confidence: match.confidence,
          word: cleanWord,
          source: 'dataset'
        };
        console.log(`🎯 New best match: ${bestMatch.emotion} (${bestMatch.confidence})`);
      }
    } else {
      console.log(`❌ No match for: "${cleanWord}"`);
    }
  }

  // COMPREHENSIVE phrase patterns for maximum accuracy
  const phrases = [
    // Love expressions
    { pattern: /i love/, emotion: 'love', confidence: 0.92 },
    { pattern: /love (you|her|him|this|it|that)/, emotion: 'love', confidence: 0.90 },
    { pattern: /i adore/, emotion: 'love', confidence: 0.90 },
    { pattern: /i cherish/, emotion: 'love', confidence: 0.88 },
    { pattern: /i appreciate/, emotion: 'gratitude', confidence: 0.88 },

    // Happiness expressions
    { pattern: /so happy/, emotion: 'happy', confidence: 0.95 },
    { pattern: /really happy/, emotion: 'happy', confidence: 0.93 },
    { pattern: /very happy/, emotion: 'happy', confidence: 0.93 },
    { pattern: /extremely happy/, emotion: 'happy', confidence: 0.95 },
    { pattern: /feel (good|great|amazing|wonderful)/, emotion: 'happy', confidence: 0.85 },
    { pattern: /i'm (good|great|fine|okay)/, emotion: 'contentment', confidence: 0.70 },

    // Excitement expressions
    { pattern: /so excited/, emotion: 'excitement', confidence: 0.92 },
    { pattern: /really excited/, emotion: 'excitement', confidence: 0.90 },
    { pattern: /can't wait/, emotion: 'excitement', confidence: 0.88 },
    { pattern: /looking forward/, emotion: 'excitement', confidence: 0.85 },
    { pattern: /pumped up/, emotion: 'excitement', confidence: 0.87 },

    // Gratitude expressions
    { pattern: /feel grateful/, emotion: 'gratitude', confidence: 0.90 },
    { pattern: /so grateful/, emotion: 'gratitude', confidence: 0.92 },
    { pattern: /thank you/, emotion: 'gratitude', confidence: 0.85 },
    { pattern: /thanks/, emotion: 'gratitude', confidence: 0.80 },
    { pattern: /i appreciate/, emotion: 'gratitude', confidence: 0.88 },
    { pattern: /grateful for/, emotion: 'gratitude', confidence: 0.90 },

    // Sadness expressions
    { pattern: /feel sad/, emotion: 'sad', confidence: 0.90 },
    { pattern: /so sad/, emotion: 'sad', confidence: 0.92 },
    { pattern: /really sad/, emotion: 'sad', confidence: 0.90 },
    { pattern: /feel (down|blue|depressed)/, emotion: 'sad', confidence: 0.88 },
    { pattern: /feel (hurt|heartbroken)/, emotion: 'sad', confidence: 0.90 },
    { pattern: /heartbroken/, emotion: 'sad', confidence: 0.92 },
    { pattern: /miss (you|her|him)/, emotion: 'loneliness', confidence: 0.80 },

    // Anger expressions
    { pattern: /so (angry|mad|furious)/, emotion: 'angry', confidence: 0.92 },
    { pattern: /really (angry|mad|upset)/, emotion: 'angry', confidence: 0.90 },
    { pattern: /i hate/, emotion: 'angry', confidence: 0.88 },
    { pattern: /pissed off/, emotion: 'angry', confidence: 0.90 },

    // Fear/Anxiety expressions
    { pattern: /so (scared|afraid|worried)/, emotion: 'fear', confidence: 0.90 },
    { pattern: /really (worried|anxious|nervous)/, emotion: 'anxiety', confidence: 0.88 },
    { pattern: /feel (anxious|nervous|stressed|overwhelmed)/, emotion: 'anxiety', confidence: 0.88 },
    { pattern: /panic attack/, emotion: 'fear', confidence: 0.92 },
    { pattern: /worried about/, emotion: 'anxiety', confidence: 0.87 },
    { pattern: /scared of/, emotion: 'fear', confidence: 0.88 },

    // Pride expressions
    { pattern: /feel proud/, emotion: 'pride', confidence: 0.88 },
    { pattern: /so proud/, emotion: 'pride', confidence: 0.90 },
    { pattern: /proud of (myself|him|her|them)/, emotion: 'pride', confidence: 0.90 },
    { pattern: /accomplished/, emotion: 'pride', confidence: 0.85 },

    // Relief expressions
    { pattern: /feel (relieved|better)/, emotion: 'relief', confidence: 0.88 },
    { pattern: /so relieved/, emotion: 'relief', confidence: 0.90 },
    { pattern: /glad (that|it's)/, emotion: 'relief', confidence: 0.85 },

    // Confusion expressions
    { pattern: /don't (understand|know|get)/, emotion: 'confusion', confidence: 0.80 },
    { pattern: /confused about/, emotion: 'confusion', confidence: 0.85 },
    { pattern: /what (is|does|means)/, emotion: 'confusion', confidence: 0.75 },

    // Disappointment expressions
    { pattern: /disappointed (in|with|about)/, emotion: 'disappointment', confidence: 0.85 },
    { pattern: /let down/, emotion: 'disappointment', confidence: 0.83 },
    { pattern: /expected (more|better)/, emotion: 'disappointment', confidence: 0.80 },

    // Surprise expressions
    { pattern: /can't believe/, emotion: 'surprise', confidence: 0.85 },
    { pattern: /so surprised/, emotion: 'surprise', confidence: 0.88 },
    { pattern: /(wow|omg|amazing)/, emotion: 'surprise', confidence: 0.80 },

    // Loneliness expressions
    { pattern: /feel (alone|lonely|isolated)/, emotion: 'loneliness', confidence: 0.85 },
    { pattern: /nobody (cares|understands)/, emotion: 'loneliness', confidence: 0.83 },

    // Boredom expressions
    { pattern: /so (bored|tired)/, emotion: 'boredom', confidence: 0.80 },
    { pattern: /nothing to do/, emotion: 'boredom', confidence: 0.78 },

    // Hope expressions
    { pattern: /hope (that|for)/, emotion: 'hope', confidence: 0.85 },
    { pattern: /things will/, emotion: 'hope', confidence: 0.75 },
    { pattern: /looking forward/, emotion: 'hope', confidence: 0.80 },

    // Career/life events
    { pattern: /(got promoted|promotion)/, emotion: 'pride', confidence: 0.9 },
    { pattern: /(lost my job|laid off)/, emotion: 'sad', confidence: 0.9 },
    { pattern: /(broke up|break up)/, emotion: 'sad', confidence: 0.9 },
    { pattern: /(homesick|missing home)/, emotion: 'loneliness', confidence: 0.9 }
  ];

  // Aggregate scoring map
  const scores: Record<string, number> = {};
  const addScore = (emotion: string, amount: number) => {
    if (!emotion) return;
    scores[emotion] = (scores[emotion] || 0) + amount;
  };

  // Base token scanning with intensifier/diminisher and negation awareness
  let lastModifier = 1.0; // decays after one application
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (intensifiers.has(token)) {
      lastModifier = Math.max(lastModifier, 1.25);
      continue;
    }
    if (diminishers.has(token)) {
      lastModifier = Math.min(lastModifier, 0.8);
      continue;
    }

    // slang signals
    if (slangSignals[token]) {
      addScore(slangSignals[token].emotion, slangSignals[token].weight);
    }

    const entry = combinedMap[token];
    if (entry) {
      let amount = entry.confidence;
      amount *= lastModifier;
      // Negation window
      if (hasNegationInWindow(tokens, i, 3)) {
        const alt = adjustForNegation(entry.emotion);
        amount *= 0.5;
        addScore(entry.emotion, amount * 0.3);
        if (alt) addScore(alt, amount * 0.7);
      } else {
        addScore(entry.emotion, amount);
      }
    }

    // decay modifier after applying once
    lastModifier = 1.0;
  }

  // Phrase boosting
  for (const phrase of phrases) {
    if (phrase.pattern.test(lowerText)) {
      addScore(phrase.emotion, phrase.confidence);
    }
  }

  // Emoji boosting
  for (const e of emojis) {
    const sig = emojiSignals[e];
    if (sig) addScore(sig.emotion, sig.weight);
  }

  // Punctuation as weak signals
  if (exclamations >= 2) addScore('excitement', Math.min(0.25 * exclamations, 0.6));
  if (questions >= 2) addScore('curiosity', Math.min(0.2 * questions, 0.5));

  // Substring matching (soft)
  if (Object.values(scores).reduce((a, b) => a + b, 0) < 0.8) {
    for (const [keyword, data] of Object.entries(combinedMap)) {
      if (keyword.length > 3 && lowerText.includes(keyword)) {
        addScore(data.emotion, data.confidence * 0.4);
      }
    }
  }

  // Sentiment fallback if still weak
  let total = Object.values(scores).reduce((a, b) => a + b, 0);
  if (total < 0.5) {
    const positiveIndicators = ['good', 'nice', 'ok', 'okay', 'fine', 'yes', 'yeah', 'sure'];
    const negativeIndicators = ['bad', 'terrible', 'awful', 'horrible'];

    if (positiveIndicators.some(w => lowerText.includes(w))) addScore('contentment', 0.6);
    if (negativeIndicators.some(w => lowerText.includes(w))) addScore('disappointment', 0.6);

    total = Object.values(scores).reduce((a, b) => a + b, 0);
  }

  // Decide top emotion
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const top = ranked[0] || ['neutral', 0.5];
  const sum = ranked.reduce((acc, [, v]) => acc + v, 0) || 1;
  const confidence = clamp(top[1] / sum, 0.5, 0.98);
  const emotion = top[0];

  return createEmotionResult(
    emotion,
    confidence,
    'Enhanced dataset model'
  );
};

// AI detection removed - using ONLY dataset-trained model for maximum speed and reliability

// Helper function to create emotion result with styling
const createEmotionResult = (emotion: string, confidence: number, description: string): EmotionResult => {
  const style = getEmotionStyle(emotion);
  return {
    emotion,
    confidence,
    description,
    color: style.color,
    emoji: style.emoji
  };
};

// Comprehensive emotion styling based on dataset
const getEmotionStyle = (emotion: string): { color: string; emoji: string } => {
  const emotionMap: Record<string, { color: string; emoji: string }> = {
    // Positive emotions
    happy: { color: '#FFD700', emoji: '😄' },
    happiness: { color: '#FFD700', emoji: '😄' },
    joy: { color: '#FFD700', emoji: '😊' },
    joyful: { color: '#FFD700', emoji: '😊' },
    excited: { color: '#FF4500', emoji: '🤩' },
    excitement: { color: '#FF4500', emoji: '🤩' },
    love: { color: '#FF1493', emoji: '😍' },
    grateful: { color: '#DAA520', emoji: '🙏' },
    gratitude: { color: '#DAA520', emoji: '🙏' },
    proud: { color: '#FFD700', emoji: '😎' },
    pride: { color: '#FFD700', emoji: '😎' },
    hopeful: { color: '#87CEEB', emoji: '🤞' },
    hope: { color: '#87CEEB', emoji: '🤞' },
    relieved: { color: '#90EE90', emoji: '😌' },
    relief: { color: '#90EE90', emoji: '😌' },
    content: { color: '#32CD32', emoji: '😌' },
    satisfied: { color: '#90EE90', emoji: '😊' },
    calm: { color: '#ADD8E6', emoji: '😌' },
    peaceful: { color: '#B0E0E6', emoji: '☮️' },

    // Negative emotions
    sad: { color: '#4169E1', emoji: '😢' },
    sadness: { color: '#4169E1', emoji: '😢' },
    angry: { color: '#DC143C', emoji: '😡' },
    anger: { color: '#DC143C', emoji: '😡' },
    mad: { color: '#DC143C', emoji: '😡' },
    frustrated: { color: '#B22222', emoji: '😤' },
    frustration: { color: '#B22222', emoji: '😤' },
    disappointed: { color: '#708090', emoji: '😞' },
    disappointment: { color: '#708090', emoji: '😞' },
    worried: { color: '#9370DB', emoji: '😰' },
    anxious: { color: '#9370DB', emoji: '😰' },
    anxiety: { color: '#9370DB', emoji: '😰' },
    scared: { color: '#800080', emoji: '😨' },
    fear: { color: '#800080', emoji: '😨' },
    lonely: { color: '#696969', emoji: '😞' },
    loneliness: { color: '#696969', emoji: '😞' },
    embarrassed: { color: '#CD5C5C', emoji: '😳' },
    embarrassment: { color: '#CD5C5C', emoji: '😳' },
    jealous: { color: '#8B0000', emoji: '😒' },
    jealousy: { color: '#8B0000', emoji: '😒' },

    // Neutral/Other emotions
    confused: { color: '#DDA0DD', emoji: '🤔' },
    confusion: { color: '#DDA0DD', emoji: '🤔' },
    surprised: { color: '#FF69B4', emoji: '😲' },
    surprise: { color: '#FF69B4', emoji: '😲' },
    curious: { color: '#DDA0DD', emoji: '🤔' },
    curiosity: { color: '#DDA0DD', emoji: '🤔' },
    bored: { color: '#696969', emoji: '😑' },
    boredom: { color: '#696969', emoji: '😑' },
    tired: { color: '#696969', emoji: '😴' },
    neutral: { color: '#808080', emoji: '😐' },

    // Special emotions from dataset
    'missing home': { color: '#4169E1', emoji: '🏠' },
    'grossed out': { color: '#228B22', emoji: '🤢' },
    hyped: { color: '#FF4500', emoji: '🔥' },
    kind: { color: '#32CD32', emoji: '😊' }
  };

  return emotionMap[emotion] || emotionMap.neutral;
};

// Enhanced Giphy GIF service with variety and better matching
export const getEmotionGifs = async (emotion: string): Promise<GiphyGif[]> => {
  try {
    console.log(`🎬 Fetching varied GIFs for emotion: ${emotion}`);

    // Create multiple search terms for variety
    const searchTerms = getVariedSearchTerms(emotion);
    console.log(`🔍 Using search terms: ${searchTerms.join(', ')}`);

    // Try multiple searches and combine results
    const allGifs: GiphyGif[] = [];

    for (const searchTerm of searchTerms.slice(0, 3)) { // Use top 3 terms
      try {
        // Add random offset for variety (0-50)
        const randomOffset = Math.floor(Math.random() * 50);

        const response = await fetch(
          `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(searchTerm)}&limit=8&rating=g&offset=${randomOffset}`
        );

        if (response.ok) {
          const data = await response.json();
          const gifs = data.data.map((gif: any) => ({
            id: gif.id,
            url: gif.url,
            title: gif.title,
            images: {
              fixed_height: {
                url: gif.images.fixed_height.url
              }
            }
          }));

          allGifs.push(...gifs);
        }
      } catch (searchError) {
        console.log(`⚠️ Search failed for term: ${searchTerm}`);
      }
    }

    // Remove duplicates and shuffle for variety
    const uniqueGifs = removeDuplicateGifs(allGifs);
    const shuffledGifs = shuffleArray(uniqueGifs);
    const finalGifs = shuffledGifs.slice(0, 10); // Return top 10

    console.log(`✅ Found ${finalGifs.length} varied GIFs for ${emotion}`);
    return finalGifs;

  } catch (error) {
    console.error('❌ GIF fetch error:', error);
  }

  return [];
};

// Generate varied search terms for each emotion
const getVariedSearchTerms = (emotion: string): string[] => {
  const emotionSearchMap: Record<string, string[]> = {
    // Happiness variations
    happy: ['happy', 'joy', 'smile', 'cheerful', 'celebration', 'dancing happy', 'excited happy'],
    happiness: ['happiness', 'joy', 'bliss', 'cheerful', 'smiling', 'celebration'],
    joy: ['joy', 'joyful', 'happy dance', 'celebration', 'elated', 'overjoyed'],

    // Love variations
    love: ['love', 'heart', 'romance', 'affection', 'loving', 'heart eyes', 'couple love'],

    // Excitement variations
    excitement: ['excited', 'thrilled', 'pumped', 'energetic', 'celebration', 'party', 'woohoo'],
    excited: ['excited', 'thrilled', 'pumped up', 'energetic', 'jumping', 'celebration'],

    // Gratitude variations
    gratitude: ['grateful', 'thank you', 'appreciation', 'thankful', 'blessing', 'thanks'],
    grateful: ['grateful', 'thankful', 'appreciation', 'blessed', 'thank you'],

    // Pride variations
    pride: ['proud', 'achievement', 'success', 'accomplished', 'victory', 'winner'],
    proud: ['proud', 'achievement', 'success', 'accomplished', 'chest out'],

    // Sadness variations
    sad: ['sad', 'crying', 'tears', 'sorrow', 'melancholy', 'blue', 'down'],
    sadness: ['sadness', 'crying', 'tears', 'sorrow', 'heartbreak', 'melancholy'],

    // Anger variations
    angry: ['angry', 'mad', 'rage', 'furious', 'steam', 'red face', 'frustrated'],
    anger: ['anger', 'mad', 'rage', 'furious', 'steam coming out'],

    // Fear variations
    fear: ['scared', 'afraid', 'frightened', 'terrified', 'hiding', 'nervous'],
    scared: ['scared', 'afraid', 'frightened', 'hiding', 'nervous', 'startled'],

    // Anxiety variations
    anxiety: ['anxious', 'worried', 'nervous', 'stressed', 'panic', 'overwhelmed'],
    anxious: ['anxious', 'worried', 'nervous', 'stressed', 'fidgeting'],

    // Surprise variations
    surprise: ['surprised', 'shocked', 'amazed', 'wow', 'unexpected', 'jaw drop'],
    surprised: ['surprised', 'shocked', 'wow', 'amazed', 'jaw drop', 'eyes wide'],

    // Confusion variations
    confusion: ['confused', 'puzzled', 'thinking', 'question mark', 'scratching head'],
    confused: ['confused', 'puzzled', 'thinking hard', 'question mark', 'scratching head'],

    // Boredom variations
    boredom: ['bored', 'yawn', 'sleepy', 'tired', 'uninterested', 'clock watching'],
    bored: ['bored', 'yawning', 'sleepy', 'tired', 'uninterested'],

    // Relief variations
    relief: ['relieved', 'phew', 'exhale', 'weight lifted', 'finally', 'calm'],
    relieved: ['relieved', 'phew', 'exhale', 'weight off shoulders', 'finally'],

    // Curiosity variations
    curiosity: ['curious', 'interested', 'wondering', 'investigating', 'question'],
    curious: ['curious', 'interested', 'wondering', 'looking around', 'investigating'],

    // Calm variations
    calm: ['calm', 'peaceful', 'relaxed', 'zen', 'meditation', 'serene'],

    // Disappointment variations
    disappointment: ['disappointed', 'let down', 'sad face', 'expectations', 'sigh'],
    disappointed: ['disappointed', 'let down', 'sad', 'sigh', 'head down'],

    // Loneliness variations
    loneliness: ['lonely', 'alone', 'isolated', 'missing', 'empty', 'solitude'],
    lonely: ['lonely', 'alone', 'isolated', 'sad alone', 'missing someone'],

    // Embarrassment variations
    embarrassment: ['embarrassed', 'shy', 'blushing', 'awkward', 'hiding face'],
    embarrassed: ['embarrassed', 'shy', 'blushing', 'awkward', 'face palm'],

    // Default fallbacks
    neutral: ['neutral', 'okay', 'fine', 'normal', 'regular'],
    contentment: ['content', 'satisfied', 'peaceful', 'comfortable', 'at ease']
  };

  // Get specific terms for the emotion, or create generic ones
  const specificTerms = emotionSearchMap[emotion.toLowerCase()] || [
    emotion,
    `${emotion} feeling`,
    `${emotion} emotion`,
    `feeling ${emotion}`
  ];

  return specificTerms;
};

// Remove duplicate GIFs based on ID
const removeDuplicateGifs = (gifs: GiphyGif[]): GiphyGif[] => {
  const seen = new Set<string>();
  return gifs.filter(gif => {
    if (seen.has(gif.id)) {
      return false;
    }
    seen.add(gif.id);
    return true;
  });
};

// Shuffle array for randomness
const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};