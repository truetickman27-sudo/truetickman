import FirebaseChat from '@/components/FirebaseChat';
import Layout from '@/components/Layout';

const Chat = () => {
  return (
    <Layout showMovingEmojis={true}>
      <FirebaseChat />
    </Layout>
  );
};

export default Chat;
