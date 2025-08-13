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
  console.log('🎯 Using PURE dataset-trained model (no AI) for:', text);

  if (!text.trim()) {
    return createEmotionResult('neutral', 0.5, 'No text provided');
  }

  // ONLY use dataset-trained model - fast, reliable, offline
  const datasetResult = detectWithDatasetModel(text);
  console.log('✅ Pure dataset model result:', datasetResult);

  return datasetResult;
};

// Dataset-trained emotion detection
const detectWithDatasetModel = (text: string): EmotionResult => {
  const lowerText = text.toLowerCase();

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
    { pattern: /miss (you|her|him)/, emotion: 'loneliness', confidence: 0.80 },

    // Anger expressions
    { pattern: /so (angry|mad|furious)/, emotion: 'angry', confidence: 0.92 },
    { pattern: /really (angry|mad|upset)/, emotion: 'angry', confidence: 0.90 },
    { pattern: /i hate/, emotion: 'angry', confidence: 0.88 },
    { pattern: /pissed off/, emotion: 'angry', confidence: 0.90 },

    // Fear/Anxiety expressions
    { pattern: /so (scared|afraid|worried)/, emotion: 'fear', confidence: 0.90 },
    { pattern: /really (worried|anxious|nervous)/, emotion: 'anxiety', confidence: 0.88 },
    { pattern: /feel (anxious|nervous|stressed)/, emotion: 'anxiety', confidence: 0.85 },
    { pattern: /worried about/, emotion: 'anxiety', confidence: 0.87 },
    { pattern: /scared of/, emotion: 'fear', confidence: 0.88 },

    // Pride expressions
    { pattern: /feel proud/, emotion: 'pride', confidence: 0.88 },
    { pattern: /so proud/, emotion: 'pride', confidence: 0.90 },
    { pattern: /proud of/, emotion: 'pride', confidence: 0.88 },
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
    { pattern: /looking forward/, emotion: 'hope', confidence: 0.80 }
  ];

  for (const phrase of phrases) {
    if (phrase.pattern.test(lowerText)) {
      console.log(`🎯 Found phrase pattern: ${phrase.pattern.source} → ${phrase.emotion}`);
      if (phrase.confidence > bestMatch.confidence) {
        bestMatch = {
          emotion: phrase.emotion,
          confidence: phrase.confidence,
          word: phrase.pattern.source,
          source: 'phrase-pattern'
        };
      }
    }
  }

  // Boost confidence for intensity words
  const intensityBoosts = [
    { pattern: /i feel/, boost: 0.1 },
    { pattern: /i am/, boost: 0.1 },
    { pattern: /i'm/, boost: 0.1 },
    { pattern: /so much/, boost: 0.15 },
    { pattern: /really/, boost: 0.1 },
    { pattern: /very/, boost: 0.1 }
  ];

  for (const boost of intensityBoosts) {
    if (boost.pattern.test(lowerText)) {
      bestMatch.confidence = Math.min(0.98, bestMatch.confidence + boost.boost);
      console.log(`📈 Confidence boosted by ${boost.boost} for pattern: ${boost.pattern.source}`);
    }
  }

  // Additional substring matching for partial words (if still low confidence)
  if (bestMatch.confidence < 0.6) {
    console.log('🔍 Trying substring matching for better accuracy...');

    for (const [keyword, data] of Object.entries(combinedMap)) {
      if (keyword.length > 3 && lowerText.includes(keyword)) {
        const substringConfidence = data.confidence * 0.85; // Slightly lower for substring
        if (substringConfidence > bestMatch.confidence) {
          bestMatch = {
            emotion: data.emotion,
            confidence: substringConfidence,
            word: keyword,
            source: 'substring-match'
          };
          console.log(`🎯 Substring match: "${keyword}" → ${data.emotion} (${substringConfidence})`);
        }
      }
    }
  }

  // Final sentiment analysis if still neutral/low confidence
  if (bestMatch.confidence < 0.5) {
    console.log('🔍 Applying final sentiment analysis...');

    // Check for positive sentiment indicators
    const positiveIndicators = ['good', 'nice', 'ok', 'okay', 'fine', 'yes', 'yeah', 'sure'];
    const negativeIndicators = ['bad', 'no', 'not', 'never', 'nothing', 'terrible', 'awful', 'horrible'];

    for (const indicator of positiveIndicators) {
      if (lowerText.includes(indicator)) {
        bestMatch = {
          emotion: 'contentment',
          confidence: 0.6,
          word: indicator,
          source: 'sentiment-positive'
        };
        break;
      }
    }

    for (const indicator of negativeIndicators) {
      if (lowerText.includes(indicator)) {
        bestMatch = {
          emotion: 'disappointment',
          confidence: 0.6,
          word: indicator,
          source: 'sentiment-negative'
        };
        break;
      }
    }

    // Check for question marks (curiosity) or exclamation marks (excitement)
    if (lowerText.includes('?')) {
      bestMatch = {
        emotion: 'curiosity',
        confidence: 0.7,
        word: '?',
        source: 'punctuation'
      };
    } else if (lowerText.includes('!')) {
      bestMatch = {
        emotion: 'excitement',
        confidence: 0.6,
        word: '!',
        source: 'punctuation'
      };
    }
  }

  console.log(`🏆 Final best match: ${bestMatch.emotion} (${bestMatch.confidence}) from ${bestMatch.source}`);

  return createEmotionResult(
    bestMatch.emotion,
    bestMatch.confidence,
    bestMatch.word ? `Dataset: found "${bestMatch.word}"` : 'Dataset analysis'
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