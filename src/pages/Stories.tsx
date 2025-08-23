import AppwriteStories from '@/components/AppwriteStories';
import Layout from '@/components/Layout';

const Stories = () => {
  return (
    <Layout showMovingEmojis={true}>
      <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
        <AppwriteStories />
      </div>
    </Layout>
  );
};

export default Stories;
