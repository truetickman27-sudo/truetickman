// Database initialization script
// Run this to create all required tables in your PostgreSQL database

const { Pool } = require('pg');

// Database configuration - update with your actual connection string
const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_KCVaAf5o7YqH@ep-raspy-sound-admzy7ri-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  ssl: {
    rejectUnauthorized: false
  }
});

async function initializeDatabase() {
  console.log('🚀 Initializing TrueEmotion MoodWeave Database...\n');
  
  const client = await pool.connect();
  
  try {
    // Create rooms table
    console.log('📋 Creating rooms table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        created_by VARCHAR(100) NOT NULL,
        is_custom BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create messages table
    console.log('💬 Creating messages table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id VARCHAR(255) PRIMARY KEY,
        room_name VARCHAR(100) NOT NULL,
        user_name VARCHAR(100) NOT NULL,
        message_text TEXT NOT NULL,
        emotion VARCHAR(50),
        is_bot BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_name) REFERENCES rooms(name) ON DELETE CASCADE
      )
    `);

    // Create room_stats table
    console.log('📊 Creating room_stats table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS room_stats (
        room_name VARCHAR(100) PRIMARY KEY,
        user_count INTEGER DEFAULT 0,
        last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_name) REFERENCES rooms(name) ON DELETE CASCADE
      )
    `);

    // Create mood_entries table
    console.log('😊 Creating mood_entries table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS mood_entries (
        id VARCHAR(255) PRIMARY KEY,
        user_name VARCHAR(100) NOT NULL,
        emotion VARCHAR(50) NOT NULL,
        confidence DECIMAL(3,2) NOT NULL,
        message_text TEXT,
        source VARCHAR(20) DEFAULT 'detector',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create daily_mood_summary table
    console.log('📈 Creating daily_mood_summary table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS daily_mood_summary (
        user_name VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        dominant_emotion VARCHAR(50) NOT NULL,
        emotion_counts JSONB NOT NULL,
        total_entries INTEGER NOT NULL,
        average_confidence DECIMAL(3,2) NOT NULL,
        mood_score DECIMAL(3,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_name, date)
      )
    `);

    // Create user_profiles table
    console.log('👤 Creating user_profiles table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        id VARCHAR(255) PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        display_name VARCHAR(150) NOT NULL,
        avatar TEXT,
        bio TEXT,
        favorite_emotions JSONB DEFAULT '[]',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        preferences JSONB DEFAULT '{"theme": "auto", "notifications": true, "publicProfile": true, "showEmotions": true}',
        stats JSONB DEFAULT '{"messagesCount": 0, "roomsJoined": 0, "emotionsShared": {}}'
      )
    `);

    // Create indexes for better query performance
    console.log('🔍 Creating database indexes...');
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_mood_entries_user_date 
      ON mood_entries (user_name, DATE(created_at))
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_mood_entries_emotion 
      ON mood_entries (emotion)
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_daily_mood_user_date 
      ON daily_mood_summary (user_name, date DESC)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_profiles_username 
      ON user_profiles (username)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_profiles_last_active 
      ON user_profiles (last_active DESC)
    `);

    // Insert default emotion rooms
    console.log('🎭 Creating default emotion rooms...');
    const emotionRooms = [
      'happy', 'sad', 'angry', 'fear', 'surprise', 
      'love', 'calm', 'excited', 'grateful', 'confused'
    ];

    for (const emotion of emotionRooms) {
      await client.query(`
        INSERT INTO rooms (id, name, description, created_by, is_custom)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (name) DO NOTHING
      `, [
        `emotion_${emotion}`,
        emotion,
        `Emotion-based room for ${emotion} feelings`,
        'system',
        false
      ]);

      // Initialize room stats
      await client.query(`
        INSERT INTO room_stats (room_name, user_count, last_activity)
        VALUES ($1, $2, CURRENT_TIMESTAMP)
        ON CONFLICT (room_name) DO NOTHING
      `, [emotion, Math.floor(Math.random() * 15) + 3]);
    }

    console.log('\n✅ Database initialization completed successfully!');
    console.log('\n📋 Tables created:');
    console.log('   • rooms - Chat room definitions');
    console.log('   • messages - Chat messages');
    console.log('   • room_stats - Room activity statistics');
    console.log('   • mood_entries - Emotion detection logs');
    console.log('   • daily_mood_summary - Daily mood analytics');
    console.log('   • user_profiles - User profile data');
    console.log('\n🔍 Indexes created for optimal performance');
    console.log('🎭 Default emotion rooms populated');
    console.log('\n🎉 Your TrueEmotion MoodWeave database is ready!');

  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Test database connection
async function testConnection() {
  console.log('🔌 Testing database connection...');
  
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('✅ Database connection successful!');
    console.log(`📅 Server time: ${result.rows[0].now}`);
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

// Main execution
async function main() {
  try {
    const connected = await testConnection();
    
    if (!connected) {
      console.log('\n💡 Please check your database connection string and try again.');
      process.exit(1);
    }

    await initializeDatabase();
    
  } catch (error) {
    console.error('\n❌ Initialization failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = { initializeDatabase, testConnection };