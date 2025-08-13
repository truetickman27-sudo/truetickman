import { Pool } from 'pg';

// Database configuration
const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_KCVaAf5o7YqH@ep-raspy-sound-admzy7ri-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  ssl: {
    rejectUnauthorized: false
  }
});

// Database types
export interface DbMessage {
  id: string;
  room_name: string;
  user_name: string;
  message_text: string;
  emotion?: string;
  is_bot: boolean;
  created_at: string;
}

export interface DbRoom {
  id: string;
  name: string;
  description?: string;
  created_by: string;
  is_custom: boolean;
  created_at: string;
}

export interface DbRoomStats {
  room_name: string;
  user_count: number;
  last_activity: string;
}

export interface DbMoodEntry {
  id: string;
  user_name: string;
  emotion: string;
  confidence: number;
  message_text: string;
  source: 'chat' | 'detector' | 'manual';
  created_at: string;
}

export interface DbDailyMoodSummary {
  user_name: string;
  date: string;
  dominant_emotion: string;
  emotion_counts: Record<string, number>;
  total_entries: number;
  average_confidence: number;
  mood_score: number; // -1 to 1 scale
}

class DatabaseService {
  // Initialize database tables
  async initializeTables() {
    const client = await pool.connect();
    try {
      // Create rooms table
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
      await client.query(`
        CREATE TABLE IF NOT EXISTS room_stats (
          room_name VARCHAR(100) PRIMARY KEY,
          user_count INTEGER DEFAULT 0,
          last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (room_name) REFERENCES rooms(name) ON DELETE CASCADE
        )
      `);

      // Create mood_entries table for tracking all emotion detections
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

      // Create daily_mood_summary table for aggregated daily analytics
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

      // Create indexes for better query performance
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

      // Insert default emotion rooms if they don't exist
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

      console.log('Database tables initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Room operations
  async createRoom(room: Omit<DbRoom, 'created_at'>): Promise<DbRoom> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        INSERT INTO rooms (id, name, description, created_by, is_custom)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `, [room.id, room.name, room.description, room.created_by, room.is_custom]);

      // Initialize room stats
      await client.query(`
        INSERT INTO room_stats (room_name, user_count)
        VALUES ($1, 1)
      `, [room.name]);

      return result.rows[0];
    } catch (error) {
      console.error('Error creating room:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getRooms(): Promise<DbRoom[]> {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM rooms ORDER BY is_custom, created_at');
      return result.rows;
    } catch (error) {
      console.error('Error fetching rooms:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteRoom(roomName: string): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('DELETE FROM rooms WHERE name = $1 AND is_custom = true', [roomName]);
    } catch (error) {
      console.error('Error deleting room:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Message operations
  async createMessage(message: Omit<DbMessage, 'created_at'>): Promise<DbMessage> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        INSERT INTO messages (id, room_name, user_name, message_text, emotion, is_bot)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [
        message.id,
        message.room_name,
        message.user_name,
        message.message_text,
        message.emotion,
        message.is_bot
      ]);

      // Update room stats
      await this.updateRoomActivity(message.room_name);

      return result.rows[0];
    } catch (error) {
      console.error('Error creating message:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getMessages(roomName: string, limit: number = 50): Promise<DbMessage[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT * FROM messages 
        WHERE room_name = $1 
        ORDER BY created_at DESC 
        LIMIT $2
      `, [roomName, limit]);
      
      return result.rows.reverse(); // Return in chronological order
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Room stats operations
  async getRoomStats(): Promise<Record<string, DbRoomStats>> {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT * FROM room_stats');
      const stats: Record<string, DbRoomStats> = {};
      
      result.rows.forEach(row => {
        stats[row.room_name] = {
          room_name: row.room_name,
          user_count: row.user_count,
          last_activity: row.last_activity
        };
      });
      
      return stats;
    } catch (error) {
      console.error('Error fetching room stats:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async updateRoomActivity(roomName: string): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query(`
        UPDATE room_stats 
        SET last_activity = CURRENT_TIMESTAMP 
        WHERE room_name = $1
      `, [roomName]);
    } catch (error) {
      console.error('Error updating room activity:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async joinRoom(roomName: string): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query(`
        UPDATE room_stats 
        SET user_count = user_count + 1, last_activity = CURRENT_TIMESTAMP 
        WHERE room_name = $1
      `, [roomName]);
    } catch (error) {
      console.error('Error joining room:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async leaveRoom(roomName: string): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query(`
        UPDATE room_stats 
        SET user_count = GREATEST(user_count - 1, 0)
        WHERE room_name = $1
      `, [roomName]);
    } catch (error) {
      console.error('Error leaving room:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Cleanup old messages (optional - for performance)
  async cleanupOldMessages(daysOld: number = 7): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query(`
        DELETE FROM messages 
        WHERE created_at < NOW() - INTERVAL '${daysOld} days'
      `);
    } catch (error) {
      console.error('Error cleaning up old messages:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Test connection
  async testConnection(): Promise<boolean> {
    try {
      const client = await pool.connect();
      await client.query('SELECT 1');
      client.release();
      return true;
    } catch (error) {
      console.error('Database connection failed:', error);
      return false;
    }
  }

  // Mood tracking operations
  async createMoodEntry(entry: Omit<DbMoodEntry, 'created_at'>): Promise<DbMoodEntry> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        INSERT INTO mood_entries (id, user_name, emotion, confidence, message_text, source)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [
        entry.id,
        entry.user_name,
        entry.emotion,
        entry.confidence,
        entry.message_text,
        entry.source
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('Error creating mood entry:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getMoodEntries(userName: string, days: number = 7): Promise<DbMoodEntry[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT * FROM mood_entries 
        WHERE user_name = $1 
        AND created_at >= NOW() - INTERVAL '${days} days'
        ORDER BY created_at DESC
      `, [userName]);
      
      return result.rows;
    } catch (error) {
      console.error('Error fetching mood entries:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getDailyMoodSummary(userName: string, date: string): Promise<DbDailyMoodSummary | null> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT * FROM daily_mood_summary 
        WHERE user_name = $1 AND date = $2
      `, [userName, date]);
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error fetching daily mood summary:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async generateDailyMoodSummary(userName: string, date: string): Promise<DbDailyMoodSummary> {
    const client = await pool.connect();
    try {
      // Get all mood entries for the day
      const entriesResult = await client.query(`
        SELECT emotion, confidence FROM mood_entries 
        WHERE user_name = $1 
        AND DATE(created_at) = $2
      `, [userName, date]);

      const entries = entriesResult.rows;
      
      if (entries.length === 0) {
        throw new Error('No mood entries found for this date');
      }

      // Calculate emotion counts and statistics
      const emotionCounts: Record<string, number> = {};
      let totalConfidence = 0;
      
      entries.forEach(entry => {
        emotionCounts[entry.emotion] = (emotionCounts[entry.emotion] || 0) + 1;
        totalConfidence += parseFloat(entry.confidence);
      });

      // Find dominant emotion
      const dominantEmotion = Object.keys(emotionCounts).reduce((a, b) => 
        emotionCounts[a] > emotionCounts[b] ? a : b
      );

      // Calculate mood score (-1 to 1 scale)
      const positiveEmotions = ['happy', 'excited', 'grateful', 'love', 'calm'];
      const negativeEmotions = ['sad', 'angry', 'fear', 'confused'];
      
      let moodScore = 0;
      Object.keys(emotionCounts).forEach(emotion => {
        const count = emotionCounts[emotion];
        if (positiveEmotions.includes(emotion)) {
          moodScore += count * 0.2;
        } else if (negativeEmotions.includes(emotion)) {
          moodScore -= count * 0.2;
        }
      });
      
      // Normalize mood score to -1 to 1 range
      moodScore = Math.max(-1, Math.min(1, moodScore / entries.length));

      const summary = {
        user_name: userName,
        date,
        dominant_emotion: dominantEmotion,
        emotion_counts: emotionCounts,
        total_entries: entries.length,
        average_confidence: totalConfidence / entries.length,
        mood_score: moodScore
      };

      // Insert or update daily summary
      await client.query(`
        INSERT INTO daily_mood_summary 
        (user_name, date, dominant_emotion, emotion_counts, total_entries, average_confidence, mood_score)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_name, date) 
        DO UPDATE SET 
          dominant_emotion = EXCLUDED.dominant_emotion,
          emotion_counts = EXCLUDED.emotion_counts,
          total_entries = EXCLUDED.total_entries,
          average_confidence = EXCLUDED.average_confidence,
          mood_score = EXCLUDED.mood_score,
          created_at = CURRENT_TIMESTAMP
      `, [
        summary.user_name,
        summary.date,
        summary.dominant_emotion,
        JSON.stringify(summary.emotion_counts),
        summary.total_entries,
        summary.average_confidence,
        summary.mood_score
      ]);

      return summary;
    } catch (error) {
      console.error('Error generating daily mood summary:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getWeeklyMoodTrend(userName: string): Promise<DbDailyMoodSummary[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT * FROM daily_mood_summary 
        WHERE user_name = $1 
        AND date >= CURRENT_DATE - INTERVAL '7 days'
        ORDER BY date DESC
      `, [userName]);
      
      return result.rows;
    } catch (error) {
      console.error('Error fetching weekly mood trend:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getEmotionStats(userName: string, days: number = 30): Promise<Record<string, number>> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT emotion, COUNT(*) as count 
        FROM mood_entries 
        WHERE user_name = $1 
        AND created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY emotion
        ORDER BY count DESC
      `, [userName]);
      
      const stats: Record<string, number> = {};
      result.rows.forEach(row => {
        stats[row.emotion] = parseInt(row.count);
      });
      
      return stats;
    } catch (error) {
      console.error('Error fetching emotion stats:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Close pool (for cleanup)
  async close(): Promise<void> {
    await pool.end();
  }
}

export const databaseService = new DatabaseService();