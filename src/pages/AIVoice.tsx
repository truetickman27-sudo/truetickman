import AIVoiceAssistant from '@/components/AIVoiceAssistant';
import Layout from '@/components/Layout';

const AIVoice = () => {
  return (
    <Layout showMovingEmojis={true}>
      <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
        <AIVoiceAssistant />
      </div>
    </Layout>
  );
};

export default AIVoice;