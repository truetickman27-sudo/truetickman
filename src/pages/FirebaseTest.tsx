import React from 'react';
import FirebaseTestComponent from '../components/FirebaseTestComponent';
import Layout from '@/components/Layout';

const FirebaseTest: React.FC = () => {
  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-8">
        <div className="container mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              🔥 Firebase Realtime Database Test
            </h1>
            <p className="text-gray-600">
              Test Firebase connectivity and real-time messaging functionality
            </p>
          </div>
          
          <FirebaseTestComponent />
        </div>
      </div>
    </Layout>
  );
};

export default FirebaseTest;