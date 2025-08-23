import AppwriteJournal from '@/components/AppwriteJournal';
import Layout from '@/components/Layout';

const Journal = () => {
  return (
    <Layout showMovingEmojis={true}>
      <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
        <AppwriteJournal />
      </div>
    </Layout>
  );
};

export default Journal;
