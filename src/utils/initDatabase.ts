import { databaseService } from '@/services/databaseService';

export async function initializeDatabase() {
  try {
    console.log('🔄 Initializing database...');
    
    // Test connection first
    const isConnected = await databaseService.testConnection();
    if (!isConnected) {
      console.warn('⚠️ Database connection failed - running in offline mode');
      return false;
    }
    
    // Initialize tables and default data
    await databaseService.initializeTables();
    
    console.log('✅ Database initialized successfully');
    return true;
  } catch (error) {
    console.warn('⚠️ Database initialization failed - running in offline mode:', error);
    return false;
  }
}

// Don't initialize database automatically - let components handle it
// initializeDatabase();