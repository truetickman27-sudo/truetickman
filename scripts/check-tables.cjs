// Check if database tables exist
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_KCVaAf5o7YqH@ep-raspy-sound-admzy7ri-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  ssl: {
    rejectUnauthorized: false
  }
});

async function checkTables() {
  console.log('🔍 Checking TrueEmotion database tables...\n');
  
  const client = await pool.connect();
  
  try {
    // Check which tables exist
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    const tables = result.rows.map(row => row.table_name);
    
    console.log('📋 Existing tables:');
    tables.forEach(table => {
      console.log(`   ✅ ${table}`);
    });

    // Check specifically for user_profiles table
    const requiredTables = [
      'rooms',
      'messages', 
      'room_stats',
      'mood_entries',
      'daily_mood_summary',
      'user_profiles'
    ];

    console.log('\n🎯 Required tables status:');
    requiredTables.forEach(table => {
      const exists = tables.includes(table);
      console.log(`   ${exists ? '✅' : '❌'} ${table} ${exists ? '(exists)' : '(missing)'}`);
    });

    // If user_profiles table exists, show its structure
    if (tables.includes('user_profiles')) {
      console.log('\n👤 user_profiles table structure:');
      const columnsResult = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = 'user_profiles' 
        ORDER BY ordinal_position
      `);

      columnsResult.rows.forEach(col => {
        console.log(`   • ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? '(NOT NULL)' : '(nullable)'}`);
      });

      // Check if there are any existing profiles
      const profilesResult = await client.query('SELECT COUNT(*) as count FROM user_profiles');
      const profileCount = parseInt(profilesResult.rows[0].count);
      console.log(`\n📊 Existing profiles: ${profileCount}`);
    }

    const missingTables = requiredTables.filter(table => !tables.includes(table));
    
    if (missingTables.length === 0) {
      console.log('\n🎉 All required tables exist! Database is ready.');
    } else {
      console.log(`\n⚠️  Missing tables: ${missingTables.join(', ')}`);
      console.log('💡 Run "node scripts/init-database.cjs" to create missing tables.');
    }

  } catch (error) {
    console.error('❌ Error checking tables:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

checkTables();