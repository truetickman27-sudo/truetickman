const { Client, Databases } = require('node-appwrite');

// Initialize Appwrite client
const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('68a37e9d0029be8228eb')
  .setKey('standard_0c240d9b7c65d262cac57d94bf7bf2791b13dd8109dd28a912ded13d340e580d972609c079bd7865124b4092f6950c86cda8bbffa95d68576fedd4ba1a3ae3dfadb9bf193c47a335ec576c4e1cb7ccf7068e1830c1b6872b83b8d73d363f0e1f07e884017f96787bde90b1fb903ec30228573ab7fbcb28a4f04662cc711f6b0e');

const databases = new Databases(client);
const DATABASE_ID = '68a37ebb001258d93242';
const COLLECTIONS = {
  JOURNALS: 'journals',
  STORIES: 'stories'
};

async function checkDatabaseContents() {
  console.log('🔍 Checking Database Contents...\n');

  try {
    // Check journals collection
    console.log('📝 Checking Journals Collection:');
    const journals = await databases.listDocuments(DATABASE_ID, COLLECTIONS.JOURNALS);
    console.log(`   Found ${journals.documents.length} journal entries`);
    
    if (journals.documents.length > 0) {
      console.log('   Recent journals:');
      journals.documents.slice(0, 3).forEach((journal, index) => {
        console.log(`   ${index + 1}. "${journal.title}" by ${journal.userName}`);
        console.log(`      Emotion: ${journal.emotion}, Mood: ${journal.mood}`);
        console.log(`      Created: ${new Date(journal.createdAt).toLocaleString()}`);
        console.log(`      Private: ${journal.isPrivate ? 'Yes' : 'No'}`);
        console.log('');
      });
    } else {
      console.log('   ❌ No journal entries found');
    }

    // Check stories collection
    console.log('\n📚 Checking Stories Collection:');
    const stories = await databases.listDocuments(DATABASE_ID, COLLECTIONS.STORIES);
    console.log(`   Found ${stories.documents.length} stories`);
    
    if (stories.documents.length > 0) {
      console.log('   Recent stories:');
      stories.documents.slice(0, 3).forEach((story, index) => {
        console.log(`   ${index + 1}. "${story.title}" by ${story.userName}`);
        console.log(`      Genre: ${story.genre}, Emotion: ${story.emotion}`);
        console.log(`      Published: ${story.isPublished ? 'Yes' : 'No'}`);
        console.log(`      Likes: ${story.likes}, Views: ${story.views}`);
        console.log(`      Created: ${new Date(story.createdAt).toLocaleString()}`);
        console.log('');
      });
    } else {
      console.log('   ❌ No stories found');
    }

    // Summary
    console.log('\n📊 Database Summary:');
    console.log(`   📝 Total Journals: ${journals.documents.length}`);
    console.log(`   📚 Total Stories: ${stories.documents.length}`);
    console.log(`   📱 Database ID: ${DATABASE_ID}`);
    
    if (journals.documents.length === 0 && stories.documents.length === 0) {
      console.log('\n⚠️  Database is empty - this could mean:');
      console.log('   1. Users haven\'t created content yet');
      console.log('   2. The app isn\'t connecting to Appwrite properly');
      console.log('   3. There might be a configuration issue');
      
      console.log('\n🔧 To test, try:');
      console.log('   1. Visit: https://truetickman.web.app/journal');
      console.log('   2. Create a test journal entry');
      console.log('   3. Visit: https://truetickman.web.app/stories');
      console.log('   4. Create a test story');
      console.log('   5. Run this script again to verify storage');
    } else {
      console.log('\n✅ Data is being stored successfully!');
      console.log('   Your Appwrite integration is working properly.');
    }

  } catch (error) {
    console.error('❌ Failed to check database contents:', error.message);
    
    if (error.message.includes('Database not found')) {
      console.log('\n🔧 Database Issue:');
      console.log('   The database ID might be incorrect');
      console.log('   Current ID:', DATABASE_ID);
    } else if (error.message.includes('Collection not found')) {
      console.log('\n🔧 Collection Issue:');
      console.log('   Collections might not be created properly');
      console.log('   Run setup-appwrite.cjs again');
    }
  }
}

// Run the check
checkDatabaseContents();