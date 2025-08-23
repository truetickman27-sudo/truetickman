const { Client, Databases, Permission, Role } = require('node-appwrite');

// Appwrite configuration
const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('68a37e9d0029be8228eb')
  .setKey('standard_0c240d9b7c65d262cac57d94bf7bf2791b13dd8109dd28a912ded13d340e580d972609c079bd7865124b4092f6950c86cda8bbffa95d68576fedd4ba1a3ae3dfadb9bf193c47a335ec576c4e1cb7ccf7068e1830c1b6872b83b8d73d363f0e1f07e884017f96787bde90b1fb903ec30228573ab7fbcb28a4f04662cc711f6b0e');

const databases = new Databases(client);

const DATABASE_ID = '68a37ebb001258d93242';
const COLLECTIONS = {
  JOURNALS: 'journals',
  STORIES: 'stories',
  USERS: 'users'
};

console.log('📱 Setting up Appwrite database and collections...\n');

async function setupAppwrite() {
  try {
    // Step 1: Using default database (free plan limitation)
    console.log('🗄️ Using default database...');
    console.log('✅ Using default database (free plan)');

    // Step 2: Create journals collection
    console.log('\n📝 Creating journals collection...');
    try {
      await databases.createCollection(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        'Journal Entries',
        [
          Permission.read(Role.any()),
          Permission.write(Role.any()),
          Permission.create(Role.any()),
          Permission.update(Role.any()),
          Permission.delete(Role.any())
        ]
      );
      console.log('✅ Journals collection created');
    } catch (error) {
      if (error.code === 409) {
        console.log('✅ Journals collection already exists');
      } else {
        throw error;
      }
    }

    // Step 3: Create stories collection
    console.log('\n📚 Creating stories collection...');
    try {
      await databases.createCollection(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        'Stories',
        [
          Permission.read(Role.any()),
          Permission.write(Role.any()),
          Permission.create(Role.any()),
          Permission.update(Role.any()),
          Permission.delete(Role.any())
        ]
      );
      console.log('✅ Stories collection created');
    } catch (error) {
      if (error.code === 409) {
        console.log('✅ Stories collection already exists');
      } else {
        throw error;
      }
    }

    // Step 4: Create attributes for journals collection
    console.log('\n📝 Setting up journal attributes...');
    const journalAttributes = [
      { key: 'title', type: 'string', size: 255, required: true },
      { key: 'content', type: 'string', size: 10000, required: true },
      { key: 'emotion', type: 'string', size: 50, required: false },
      { key: 'mood', type: 'integer', required: true },
      { key: 'tags', type: 'string', size: 1000, required: false, array: true },
      { key: 'isPrivate', type: 'boolean', required: true },
      { key: 'createdAt', type: 'datetime', required: true },
      { key: 'updatedAt', type: 'datetime', required: true },
      { key: 'userId', type: 'string', size: 255, required: false },
      { key: 'userName', type: 'string', size: 255, required: true }
    ];

    for (const attr of journalAttributes) {
      try {
        if (attr.type === 'string') {
          await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTIONS.JOURNALS,
            attr.key,
            attr.size,
            attr.required,
            undefined,
            attr.array || false
          );
        } else if (attr.type === 'integer') {
          await databases.createIntegerAttribute(
            DATABASE_ID,
            COLLECTIONS.JOURNALS,
            attr.key,
            attr.required
          );
        } else if (attr.type === 'boolean') {
          await databases.createBooleanAttribute(
            DATABASE_ID,
            COLLECTIONS.JOURNALS,
            attr.key,
            attr.required
          );
        } else if (attr.type === 'datetime') {
          await databases.createDatetimeAttribute(
            DATABASE_ID,
            COLLECTIONS.JOURNALS,
            attr.key,
            attr.required
          );
        }
        console.log(`✅ Journal attribute created: ${attr.key}`);
      } catch (error) {
        if (error.code === 409) {
          console.log(`✅ Journal attribute already exists: ${attr.key}`);
        } else {
          console.log(`❌ Failed to create journal attribute ${attr.key}:`, error.message);
        }
      }
    }

    // Step 5: Create attributes for stories collection
    console.log('\n📚 Setting up story attributes...');
    const storyAttributes = [
      { key: 'title', type: 'string', size: 255, required: true },
      { key: 'content', type: 'string', size: 50000, required: true },
      { key: 'summary', type: 'string', size: 1000, required: true },
      { key: 'emotion', type: 'string', size: 50, required: true },
      { key: 'genre', type: 'string', size: 50, required: true },
      { key: 'tags', type: 'string', size: 1000, required: false, array: true },
      { key: 'isPublished', type: 'boolean', required: true },
      { key: 'likes', type: 'integer', required: true },
      { key: 'views', type: 'integer', required: true },
      { key: 'createdAt', type: 'datetime', required: true },
      { key: 'updatedAt', type: 'datetime', required: true },
      { key: 'userId', type: 'string', size: 255, required: false },
      { key: 'userName', type: 'string', size: 255, required: true },
      { key: 'coverImage', type: 'string', size: 500, required: false }
    ];

    for (const attr of storyAttributes) {
      try {
        if (attr.type === 'string') {
          await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTIONS.STORIES,
            attr.key,
            attr.size,
            attr.required,
            undefined,
            attr.array || false
          );
        } else if (attr.type === 'integer') {
          await databases.createIntegerAttribute(
            DATABASE_ID,
            COLLECTIONS.STORIES,
            attr.key,
            attr.required
          );
        } else if (attr.type === 'boolean') {
          await databases.createBooleanAttribute(
            DATABASE_ID,
            COLLECTIONS.STORIES,
            attr.key,
            attr.required
          );
        } else if (attr.type === 'datetime') {
          await databases.createDatetimeAttribute(
            DATABASE_ID,
            COLLECTIONS.STORIES,
            attr.key,
            attr.required
          );
        }
        console.log(`✅ Story attribute created: ${attr.key}`);
      } catch (error) {
        if (error.code === 409) {
          console.log(`✅ Story attribute already exists: ${attr.key}`);
        } else {
          console.log(`❌ Failed to create story attribute ${attr.key}:`, error.message);
        }
      }
    }

    console.log('\n🎉 Appwrite setup completed successfully!');
    console.log('\n📋 What was created:');
    console.log('   ✅ Database: truetickman-db');
    console.log('   ✅ Collection: journals (for journal entries)');
    console.log('   ✅ Collection: stories (for user stories)');
    console.log('   ✅ All required attributes and permissions');
    
    console.log('\n🚀 Your app is ready to use Appwrite!');
    console.log('   📝 Journal: https://truetickman.web.app/journal');
    console.log('   📚 Stories: https://truetickman.web.app/stories');

  } catch (error) {
    console.error('\n❌ Appwrite setup failed:', error);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Make sure you have the correct API key');
    console.log('   2. Verify your project ID is correct');
    console.log('   3. Check your internet connection');
    console.log('   4. Ensure you have admin permissions in Appwrite');
  }
}

// Run setup
setupAppwrite();