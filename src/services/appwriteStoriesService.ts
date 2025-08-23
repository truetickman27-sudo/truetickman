import { databases, DATABASE_ID, COLLECTIONS, generateId } from '../config/appwrite';
import { Query, type Models } from 'appwrite';

export interface Story extends Models.Document {
  title: string;
  content: string;
  summary: string;
  emotion: string;
  genre: string;
  tags: string[];
  isPublished: boolean;
  likes: number;
  views: number;
  createdAt: string;
  updatedAt: string;
  userId?: string;
  userName: string;
  coverImage?: string;
}

export interface StoryStats {
  totalStories: number;
  publishedStories: number;
  totalViews: number;
  totalLikes: number;
  topGenres: { genre: string; count: number }[];
  topEmotions: { emotion: string; count: number }[];
}

class AppwriteStoriesService {
  
  // Create a new story
  async createStory(story: Omit<Story, keyof Models.Document | 'createdAt' | 'updatedAt' | 'likes' | 'views'>): Promise<Story> {
    try {
      console.log('📚 Creating story in Appwrite...');
      
      const now = new Date().toISOString();
      const storyData = {
        ...story,
        likes: 0,
        views: 0,
        createdAt: now,
        updatedAt: now
      };

      const response = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        generateId(),
        storyData
      );

      console.log('✅ Story created:', (response as any).$id);
      return response as unknown as Story;
    } catch (error) {
      console.error('❌ Failed to create story:', error);
      throw error;
    }
  }

  // Get all stories for a user
  async getUserStories(userId?: string, limit: number = 50): Promise<Story[]> {
    try {
      console.log('📖 Fetching user stories from Appwrite...');
      
      const queries = [
        Query.orderDesc('createdAt'),
        Query.limit(limit)
      ];

      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        queries
      );

      console.log(`✅ Fetched ${response.documents.length} user stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to fetch user stories:', error);
      throw error;
    }
  }

  // Get published stories (for public viewing)
  async getPublishedStories(limit: number = 20): Promise<Story[]> {
    try {
      console.log('🌍 Fetching published stories...');
      
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        [
          Query.equal('isPublished', true),
          Query.orderDesc('createdAt'),
          Query.limit(limit)
        ]
      );

      console.log(`✅ Fetched ${response.documents.length} published stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to fetch published stories:', error);
      throw error;
    }
  }

  // Get trending stories (most liked/viewed)
  async getTrendingStories(limit: number = 10): Promise<Story[]> {
    try {
      console.log('🔥 Fetching trending stories...');
      
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        [
          Query.equal('isPublished', true),
          Query.orderDesc('likes'),
          Query.limit(limit)
        ]
      );

      console.log(`✅ Fetched ${response.documents.length} trending stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to fetch trending stories:', error);
      throw error;
    }
  }

  // Get a single story by ID
  async getStory(storyId: string): Promise<Story> {
    try {
      console.log('📖 Fetching story:', storyId);
      
      const response = await databases.getDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId
      );

      // Increment view count
      await this.incrementViews(storyId);

      console.log('✅ Story fetched');
      return response as unknown as Story;
    } catch (error) {
      console.error('❌ Failed to fetch story:', error);
      throw error;
    }
  }

  // Update a story
  async updateStory(storyId: string, updates: Partial<Story>): Promise<Story> {
    try {
      console.log('📝 Updating story:', storyId);
      
      // Build sanitized payload: remove Appwrite system fields ($*) not allowed in DataWithoutDocumentKeys
      const raw: Record<string, unknown> = { ...updates, updatedAt: new Date().toISOString() };
      const updateData = Object.fromEntries(
        Object.entries(raw).filter(([key, value]) => !key.startsWith('$') && value !== undefined)
      );

      const response = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId,
        updateData
      );

      console.log('✅ Story updated');
      return response as unknown as Story;
    } catch (error) {
      console.error('❌ Failed to update story:', error);
      throw error;
    }
  }

  // Delete a story
  async deleteStory(storyId: string): Promise<void> {
    try {
      console.log('🗑️ Deleting story:', storyId);
      
      await databases.deleteDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId
      );

      console.log('✅ Story deleted');
    } catch (error) {
      console.error('❌ Failed to delete story:', error);
      throw error;
    }
  }

  // Search stories
  async searchStories(searchTerm: string): Promise<Story[]> {
    try {
      console.log('🔍 Searching stories:', searchTerm);
      
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        [
          Query.equal('isPublished', true),
          Query.search('title', searchTerm),
          Query.orderDesc('createdAt'),
          Query.limit(20)
        ]
      );

      console.log(`✅ Found ${response.documents.length} matching stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to search stories:', error);
      throw error;
    }
  }

  // Get stories by genre
  async getStoriesByGenre(genre: string, limit: number = 20): Promise<Story[]> {
    try {
      console.log('📚 Fetching stories by genre:', genre);
      
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        [
          Query.equal('isPublished', true),
          Query.equal('genre', genre),
          Query.orderDesc('createdAt'),
          Query.limit(limit)
        ]
      );

      console.log(`✅ Found ${response.documents.length} ${genre} stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to fetch stories by genre:', error);
      throw error;
    }
  }

  // Get stories by emotion
  async getStoriesByEmotion(emotion: string, limit: number = 20): Promise<Story[]> {
    try {
      console.log('😊 Fetching stories by emotion:', emotion);
      
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        [
          Query.equal('isPublished', true),
          Query.equal('emotion', emotion),
          Query.orderDesc('createdAt'),
          Query.limit(limit)
        ]
      );

      console.log(`✅ Found ${response.documents.length} ${emotion} stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to fetch stories by emotion:', error);
      throw error;
    }
  }

  // Like a story
  async likeStory(storyId: string): Promise<void> {
    try {
      console.log('❤️ Liking story:', storyId);
      
      // Get current story to increment likes
      const story = await databases.getDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId
      );

      await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId,
        {
          likes: ((story as any).likes || 0) + 1
        }
      );

      console.log('✅ Story liked');
    } catch (error) {
      console.error('❌ Failed to like story:', error);
      throw error;
    }
  }

  // Increment view count
  private async incrementViews(storyId: string): Promise<void> {
    try {
      const story = await databases.getDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId
      );

      await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        storyId,
        {
          views: ((story as any).views || 0) + 1
        }
      );
    } catch (error) {
      console.error('❌ Failed to increment views:', error);
    }
  }

  // Get story statistics
  async getStoryStats(userId?: string): Promise<StoryStats> {
    try {
      console.log('📊 Calculating story statistics...');
      
      const queries = [Query.limit(1000)]; // Get more stories for stats
      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        queries
      );

      const stories = response.documents as unknown as Story[];
      
      // Calculate statistics
      const totalStories = stories.length;
      const publishedStories = stories.filter(story => story.isPublished).length;
      const totalViews = stories.reduce((sum, story) => sum + (story.views || 0), 0);
      const totalLikes = stories.reduce((sum, story) => sum + (story.likes || 0), 0);

      // Count genres
      const genreCounts: Record<string, number> = {};
      stories.forEach(story => {
        if (story.genre) {
          genreCounts[story.genre] = (genreCounts[story.genre] || 0) + 1;
        }
      });

      const topGenres = Object.entries(genreCounts)
        .map(([genre, count]) => ({ genre, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Count emotions
      const emotionCounts: Record<string, number> = {};
      stories.forEach(story => {
        if (story.emotion) {
          emotionCounts[story.emotion] = (emotionCounts[story.emotion] || 0) + 1;
        }
      });

      const topEmotions = Object.entries(emotionCounts)
        .map(([emotion, count]) => ({ emotion, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      const stats: StoryStats = {
        totalStories,
        publishedStories,
        totalViews,
        totalLikes,
        topGenres,
        topEmotions
      };

      console.log('✅ Story statistics calculated:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Failed to calculate story statistics:', error);
      throw error;
    }
  }

  // Get recent stories
  async getRecentStories(limit: number = 10): Promise<Story[]> {
    try {
      console.log('🕒 Fetching recent stories...');
      
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.STORIES,
        [
          Query.equal('isPublished', true),
          Query.orderDesc('createdAt'),
          Query.limit(limit)
        ]
      );

      console.log(`✅ Fetched ${response.documents.length} recent stories`);
      return response.documents as unknown as Story[];
    } catch (error) {
      console.error('❌ Failed to fetch recent stories:', error);
      throw error;
    }
  }
}

export const appwriteStoriesService = new AppwriteStoriesService();