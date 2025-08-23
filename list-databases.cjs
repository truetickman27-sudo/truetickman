const { Client, Databases } = require('node-appwrite');

const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('68a37e9d0029be8228eb')
  .setKey('standard_0c240d9b7c65d262cac57d94bf7bf2791b13dd8109dd28a912ded13d340e580d972609c079bd7865124b4092f6950c86cda8bbffa95d68576fedd4ba1a3ae3dfadb9bf193c47a335ec576c4e1cb7ccf7068e1830c1b6872b83b8d73d363f0e1f07e884017f96787bde90b1fb903ec30228573ab7fbcb28a4f04662cc711f6b0e');

const databases = new Databases(client);

async function listDatabases() {
  try {
    console.log('📋 Listing available databases...\n');
    
    const result = await databases.list();
    console.log(`Found ${result.databases.length} databases:`);
    
    if (result.databases.length === 0) {
      console.log('❌ No databases found');
      console.log('💡 You need to create a database first in the Appwrite console');
      console.log('🌐 Go to: https://cloud.appwrite.io/console/project-68a37e9d0029be8228eb/databases');
    } else {
      result.databases.forEach((db, index) => {
        console.log(`${index + 1}. ${db.name} (ID: ${db.$id})`);
        console.log(`   Created: ${new Date(db.$createdAt).toLocaleString()}`);
        console.log(`   Updated: ${new Date(db.$updatedAt).toLocaleString()}\n`);
      });
      
      console.log('💡 Use one of these database IDs in your configuration');
    }
    
  } catch (error) {
    console.error('❌ Failed to list databases:', error.message);
    
    if (error.message.includes('missing scope')) {
      console.log('\n🔧 API Key Issue:');
      console.log('   Your API key needs "databases.read" scope');
      console.log('   Go to Appwrite Console → Settings → API Keys');
      console.log('   Create a new key with all scopes or add missing scopes');
    }
  }
}

listDatabases();