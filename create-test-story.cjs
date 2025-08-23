const { Client, Databases, ID } = require('node-appwrite');

const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('68a37e9d0029be8228eb');

const databases = new Databases(client);
const DATABASE_ID = '68a37ebb001258d93242';

async function createTestStory() {
  console.log('📚 Creating Test Story...\n');

  try {
    const storyData = {
      title: 'The Digital Emotion',
      content: `In a world where emotions could be digitized and stored in the cloud, Maya discovered an app called TrueEmotion. 

As she wrote her first journal entry, she felt a strange connection to others who had shared their feelings in this digital space. The app didn't just store her words - it captured the essence of her emotions, creating a tapestry of human experience that spanned across the globe.

"This is more than just an app," Maya whispered to herself as she watched her mood rating of 8 appear on the screen. "This is a revolution in how we understand ourselves."

She decided to write a story about her experience, hoping others would find the same peace and connection she had discovered. The story would be her gift to the TrueEmotion community - a testament to the power of shared human experience in the digital age.`,
      summary: 'A story about discovering emotional connection through a digital journaling app',
      emotion: 'inspired',
      genre: 'science-fiction',
      tags: ['technology', 'emotions', 'connection', 'future'],
      isPublished: true,
      likes: 0,
      views: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      userId: 'user-123',
      userName: 'Maya Chen',
      coverImage: ''
    };

    const storyResult = await databases.createDocument(
      DATABASE_ID,
      'stories',
      ID.unique(),
      storyData
    );

    console.log('✅ Story created successfully!');
    console.log('   ID:', storyResult.$id);
    console.log('   Title:', storyResult.title);
    console.log('   Genre:', storyResult.genre);
    console.log('   Author:', storyResult.userName);
    console.log('   Published:', storyResult.isPublished ? 'Yes' : 'No');

  } catch (error) {
    console.error('❌ Story creation failed:', error.message);
  }
}

createTestStory();