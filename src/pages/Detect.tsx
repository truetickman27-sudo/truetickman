import EmotionDetector from '@/components/EmotionDetector';
import Layout from '@/components/Layout';

const Detect = () => {
  return (
    <Layout showMovingEmojis={true}>
      <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-600 mb-3 sm:mb-4">🧠 Emotion Detection</h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
            AI-powered emotion analysis from your text input
          </p>
        </div>
        
        <EmotionDetector />
      </div>
    </Layout>
  );
};

export default Detect;
