/**
 * MoodWeave API Server
 * 
 * Provides REST API endpoints for:
 * - Emotion-based chat rooms with real-time messaging
 * - Journal entries with emotion detection and mood analytics
 * - User mood tracking and social features
 * 
 * Database: PostgreSQL with Neon hosting
 * Features: CORS enabled, automatic emotion detection, hybrid storage fallback
 */
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const app = express();
const PORT = process.env.PORT || 3001;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Test database connection
async function initializeDatabase() {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to Neon PostgreSQL database');

    // Create tables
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

    await client.query(`
      CREATE TABLE IF NOT EXISTS room_stats (
        room_name VARCHAR(100) PRIMARY KEY,
        user_count INTEGER DEFAULT 0,
        last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_name) REFERENCES rooms(name) ON DELETE CASCADE
      )
    `);

    // Create journal_entries table
    await client.query(`
      CREATE TABLE IF NOT EXISTS journal_entries (
        id VARCHAR(255) PRIMARY KEY,
        user_name VARCHAR(100) NOT NULL,
        title VARCHAR(200) NOT NULL,
        content TEXT NOT NULL,
        emotion VARCHAR(50),
        confidence DECIMAL(3,2),
        mood_score DECIMAL(3,2),
        tags TEXT[],
        is_private BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create stories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS stories (
        id VARCHAR(255) PRIMARY KEY,
        user_name VARCHAR(100) NOT NULL,
        emotion VARCHAR(50) NOT NULL,
        text TEXT NOT NULL,
        likes INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create story_comments table
    await client.query(`
      CREATE TABLE IF NOT EXISTS story_comments (
        id VARCHAR(255) PRIMARY KEY,
        story_id VARCHAR(255) NOT NULL,
        user_name VARCHAR(100) NOT NULL,
        text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE
      )
    `);

    // Create story_likes table to track who liked what
    await client.query(`
      CREATE TABLE IF NOT EXISTS story_likes (
        id VARCHAR(255) PRIMARY KEY,
        story_id VARCHAR(255) NOT NULL,
        user_name VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE,
        UNIQUE(story_id, user_name)
      )
    `);

    // Create indexes for better query performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date 
      ON journal_entries (user_name, created_at DESC)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_journal_entries_emotion 
      ON journal_entries (emotion)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_journal_entries_tags 
      ON journal_entries USING GIN (tags)
    `);

    // Create indexes for stories
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_stories_created_at 
      ON stories (created_at DESC)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_stories_likes 
      ON stories (likes DESC)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_stories_emotion 
      ON stories (emotion)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_story_comments_story_id 
      ON story_comments (story_id)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_story_likes_story_id 
      ON story_likes (story_id)
    `);

    // Insert default emotion rooms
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

      await client.query(`
        INSERT INTO room_stats (room_name, user_count, last_activity)
        VALUES ($1, $2, CURRENT_TIMESTAMP)
        ON CONFLICT (room_name) DO NOTHING
      `, [emotion, Math.floor(Math.random() * 15) + 3]);
    }

    // Insert sample stories for demonstration
    const sampleStories = [
      {
        id: 'story_1',
        user_name: 'Sarah',
        emotion: 'happy',
        text: 'Just got promoted at work! All those late nights finally paid off. Feeling grateful for this opportunity to grow.',
        likes: 12
      },
      {
        id: 'story_2',
        user_name: 'Mike',
        emotion: 'calm',
        text: 'Spent the morning meditating by the lake. The stillness of the water helped me find peace within myself.',
        likes: 8
      },
      {
        id: 'story_3',
        user_name: 'Emma',
        emotion: 'excited',
        text: 'Starting my first day at the animal shelter tomorrow! Can\'t wait to help all those furry friends find their forever homes.',
        likes: 15
      },
      {
        id: 'story_4',
        user_name: 'Alex',
        emotion: 'grateful',
        text: 'My neighbor brought me soup when I was sick. Small acts of kindness like this restore my faith in humanity.',
        likes: 9
      },
      {
        id: 'story_5',
        user_name: 'Jordan',
        emotion: 'love',
        text: 'Watching my daughter take her first steps today. These precious moments make all the sleepless nights worth it.',
        likes: 18
      },
      {
        id: 'story_6',
        user_name: 'Taylor',
        emotion: 'sad',
        text: 'Missing my grandmother today. She would have loved to see the garden blooming this spring.',
        likes: 6
      },
      {
        id: 'story_7',
        user_name: 'Casey',
        emotion: 'surprise',
        text: 'My friends threw me a surprise birthday party! I thought they forgot, but they were planning this for weeks.',
        likes: 11
      },
      {
        id: 'story_8',
        user_name: 'Riley',
        emotion: 'fear',
        text: 'Starting therapy next week. Nervous but hopeful that this will help me work through my anxiety.',
        likes: 7
      }
    ];

    for (const story of sampleStories) {
      await client.query(`
        INSERT INTO stories (id, user_name, emotion, text, likes, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW() - INTERVAL '${Math.floor(Math.random() * 7)} days')
        ON CONFLICT (id) DO NOTHING
      `, [story.id, story.user_name, story.emotion, story.text, story.likes]);
    }

    // Insert sample comments for some stories
    const sampleComments = [
      { story_id: 'story_1', user_name: 'Alex', text: 'Congratulations! You deserve this!' },
      { story_id: 'story_1', user_name: 'Emma', text: 'So happy for you! 🎉' },
      { story_id: 'story_2', user_name: 'Sarah', text: 'That sounds so peaceful. I need to try meditation.' },
      { story_id: 'story_3', user_name: 'Jordan', text: 'You\'re going to do amazing work there!' },
      { story_id: 'story_5', user_name: 'Casey', text: 'Such a beautiful moment ❤️' },
      { story_id: 'story_5', user_name: 'Taylor', text: 'Treasure these milestones!' },
      { story_id: 'story_6', user_name: 'Riley', text: 'Sending you love. She\'s watching over the garden.' },
      { story_id: 'story_7', user_name: 'Mike', text: 'What great friends you have!' }
    ];

    for (const comment of sampleComments) {
      const commentId = `comment_${Math.random().toString(36).slice(2)}`;
      await client.query(`
        INSERT INTO story_comments (id, story_id, user_name, text, created_at)
        VALUES ($1, $2, $3, $4, NOW() - INTERVAL '${Math.floor(Math.random() * 3)} days')
      `, [commentId, comment.story_id, comment.user_name, comment.text]);
    }

    client.release();
    console.log('✅ Database tables initialized with sample data');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
  }
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'MoodWeave API Server is running' });
});

// Test database connection
app.get('/api/db/test', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time');
    client.release();
    res.json({ connected: true, time: result.rows[0].current_time });
  } catch (error) {
    res.status(500).json({ connected: false, error: error.message });
  }
});

// Get all rooms
app.get('/api/rooms', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT * FROM rooms ORDER BY is_custom, created_at');
    client.release();

    const emotionRooms = result.rows.filter(room => !room.is_custom);
    const customRooms = result.rows.filter(room => room.is_custom);

    res.json({ emotionRooms, customRooms });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new room
app.post('/api/rooms', async (req, res) => {
  try {
    const { name, description, createdBy } = req.body;
    const id = Math.random().toString(36).slice(2);

    const client = await pool.connect();
    const result = await client.query(`
      INSERT INTO rooms (id, name, description, created_by, is_custom)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [id, name, description, createdBy, true]);

    // Initialize room stats
    await client.query(`
      INSERT INTO room_stats (room_name, user_count)
      VALUES ($1, 1)
    `, [name]);

    client.release();
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a room
app.delete('/api/rooms/:name', async (req, res) => {
  try {
    const { name } = req.params;

    const client = await pool.connect();
    await client.query('DELETE FROM rooms WHERE name = $1 AND is_custom = true', [name]);
    client.release();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get messages for a room
app.get('/api/rooms/:name/messages', async (req, res) => {
  try {
    const { name } = req.params;
    const limit = parseInt(req.query.limit?.toString() || '50') || 50;

    const client = await pool.connect();
    const result = await client.query(`
      SELECT * FROM messages 
      WHERE room_name = $1 
      ORDER BY created_at DESC 
      LIMIT $2
    `, [name, limit]);

    client.release();
    res.json(result.rows.reverse()); // Return in chronological order
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Send a message
app.post('/api/rooms/:name/messages', async (req, res) => {
  try {
    const { name } = req.params;
    const { user, text, emotion, isBot } = req.body;
    const id = Math.random().toString(36).slice(2);

    const client = await pool.connect();
    const result = await client.query(`
      INSERT INTO messages (id, room_name, user_name, message_text, emotion, is_bot)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [id, name, user, text, emotion, isBot || false]);

    // Update room activity
    await client.query(`
      UPDATE room_stats 
      SET last_activity = CURRENT_TIMESTAMP 
      WHERE room_name = $1
    `, [name]);

    client.release();
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get room stats
app.get('/api/room-stats', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT * FROM room_stats');
    client.release();

    const stats = {};
    result.rows.forEach(row => {
      stats[row.room_name] = {
        userCount: row.user_count,
        lastActivity: row.last_activity
      };
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Join a room (update user count)
app.post('/api/rooms/:name/join', async (req, res) => {
  try {
    const { name } = req.params;

    const client = await pool.connect();
    await client.query(`
      UPDATE room_stats 
      SET user_count = user_count + 1, last_activity = CURRENT_TIMESTAMP 
      WHERE room_name = $1
    `, [name]);
    client.release();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Journal API endpoints

// Get journal entries for a user
app.get('/api/journal/:userName', async (req, res) => {
  try {
    const { userName } = req.params;
    const limit = parseInt(req.query.limit?.toString() || '50') || 50;
    const offset = parseInt(req.query.offset?.toString() || '0') || 0;

    const client = await pool.connect();
    const result = await client.query(`
      SELECT * FROM journal_entries 
      WHERE user_name = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `, [userName, limit, offset]);

    client.release();
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new journal entry
app.post('/api/journal', async (req, res) => {
  try {
    const { userName, title, content, emotion, confidence, moodScore, tags, isPrivate } = req.body;
    const id = Math.random().toString(36).slice(2);

    const client = await pool.connect();
    const result = await client.query(`
      INSERT INTO journal_entries 
      (id, user_name, title, content, emotion, confidence, mood_score, tags, is_private)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [id, userName, title, content, emotion, confidence, moodScore, tags, isPrivate]);

    client.release();
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a journal entry
app.put('/api/journal/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, emotion, confidence, moodScore, tags, isPrivate } = req.body;

    const client = await pool.connect();
    const result = await client.query(`
      UPDATE journal_entries 
      SET title = $1, content = $2, emotion = $3, confidence = $4, 
          mood_score = $5, tags = $6, is_private = $7, updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING *
    `, [title, content, emotion, confidence, moodScore, tags, isPrivate, id]);

    client.release();

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a journal entry
app.delete('/api/journal/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const client = await pool.connect();
    const result = await client.query('DELETE FROM journal_entries WHERE id = $1', [id]);
    client.release();

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get journal entries by emotion
app.get('/api/journal/:userName/emotion/:emotion', async (req, res) => {
  try {
    const { userName, emotion } = req.params;
    const limit = parseInt(req.query.limit?.toString() || '20') || 20;

    const client = await pool.connect();
    const result = await client.query(`
      SELECT * FROM journal_entries 
      WHERE user_name = $1 AND emotion = $2
      ORDER BY created_at DESC 
      LIMIT $3
    `, [userName, emotion, limit]);

    client.release();
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Search journal entries
app.get('/api/journal/:userName/search', async (req, res) => {
  try {
    const { userName } = req.params;
    const { q, tags } = req.query;
    const limit = parseInt(String(req.query.limit || '20')) || 20;

    let query = `
      SELECT * FROM journal_entries 
      WHERE user_name = $1
    `;
    const params = [userName];
    let paramCount = 1;

    if (q && typeof q === 'string') {
      paramCount++;
      query += ` AND (title ILIKE $${paramCount} OR content ILIKE $${paramCount})`;
      params.push(`%${q}%`);
    }

    if (tags) {
      paramCount++;
      query += ` AND tags && $${paramCount}`;
      let tagArray;
      if (Array.isArray(tags)) {
        tagArray = tags.map(tag => String(tag));
      } else {
        tagArray = [String(tags)];
      }
      params.push(tagArray);
    }

    paramCount++;
    query += ` ORDER BY created_at DESC LIMIT $${paramCount}`;
    params.push(limit);

    const client = await pool.connect();
    const result = await client.query(query, params);
    client.release();

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Stories API endpoints

// Get all stories with comments and likes
app.get('/api/stories', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit?.toString() || '50') || 50;
    const offset = parseInt(req.query.offset?.toString() || '0') || 0;

    const client = await pool.connect();
    
    // Get stories with comment counts
    const storiesResult = await client.query(`
      SELECT s.*, 
             COALESCE(comment_counts.comment_count, 0) as comment_count
      FROM stories s
      LEFT JOIN (
        SELECT story_id, COUNT(*) as comment_count
        FROM story_comments
        GROUP BY story_id
      ) comment_counts ON s.id = comment_counts.story_id
      ORDER BY s.created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    // Get comments for each story
    const storyIds = storiesResult.rows.map(story => story.id);
    let commentsResult = { rows: [] };
    
    if (storyIds.length > 0) {
      commentsResult = await client.query(`
        SELECT * FROM story_comments 
        WHERE story_id = ANY($1)
        ORDER BY created_at ASC
      `, [storyIds]);
    }

    client.release();

    // Combine stories with their comments
    const stories = storiesResult.rows.map(story => ({
      ...story,
      comments: commentsResult.rows.filter(comment => comment.story_id === story.id)
    }));

    res.json(stories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new story
app.post('/api/stories', async (req, res) => {
  try {
    const { userName, emotion, text } = req.body;
    const id = Math.random().toString(36).slice(2);

    const client = await pool.connect();
    const result = await client.query(`
      INSERT INTO stories (id, user_name, emotion, text)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [id, userName, emotion, text]);

    client.release();
    res.json({ ...result.rows[0], comments: [], comment_count: 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Like a story
app.post('/api/stories/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    const { userName } = req.body;
    const likeId = Math.random().toString(36).slice(2);

    const client = await pool.connect();
    
    // Check if user already liked this story
    const existingLike = await client.query(
      'SELECT id FROM story_likes WHERE story_id = $1 AND user_name = $2',
      [id, userName]
    );

    if (existingLike.rows.length > 0) {
      client.release();
      return res.status(400).json({ error: 'Story already liked by this user' });
    }

    // Add like
    await client.query(`
      INSERT INTO story_likes (id, story_id, user_name)
      VALUES ($1, $2, $3)
    `, [likeId, id, userName]);

    // Update story likes count
    const result = await client.query(`
      UPDATE stories 
      SET likes = likes + 1 
      WHERE id = $1
      RETURNING *
    `, [id]);

    client.release();

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Story not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add comment to a story
app.post('/api/stories/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const { userName, text } = req.body;
    const commentId = Math.random().toString(36).slice(2);

    const client = await pool.connect();
    const result = await client.query(`
      INSERT INTO story_comments (id, story_id, user_name, text)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [commentId, id, userName, text]);

    client.release();
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's liked stories
app.get('/api/stories/liked/:userName', async (req, res) => {
  try {
    const { userName } = req.params;

    const client = await pool.connect();
    const result = await client.query(`
      SELECT story_id FROM story_likes WHERE user_name = $1
    `, [userName]);

    client.release();
    res.json(result.rows.map(row => row.story_id));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a story
app.delete('/api/stories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userName } = req.body; // Only allow users to delete their own stories

    const client = await pool.connect();
    
    // Check if the story exists and belongs to the user
    const storyCheck = await client.query(
      'SELECT user_name FROM stories WHERE id = $1',
      [id]
    );

    if (storyCheck.rows.length === 0) {
      client.release();
      return res.status(404).json({ error: 'Story not found' });
    }

    if (storyCheck.rows[0].user_name !== userName) {
      client.release();
      return res.status(403).json({ error: 'You can only delete your own stories' });
    }

    // Delete the story (comments and likes will be deleted automatically due to CASCADE)
    const result = await client.query('DELETE FROM stories WHERE id = $1', [id]);
    client.release();

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Story not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 MoodWeave API Server running on port ${PORT}`);
  await initializeDatabase();
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down server...');
  await pool.end();
  process.exit(0);
});