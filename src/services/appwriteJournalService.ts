import { databases, DATABASE_ID, COLLECTIONS, generateId } from '../config/appwrite';
import { Query, type Models } from 'appwrite';

export interface JournalEntry extends Models.Document {
  title: string;
  content: string;
  emotion?: string;
  mood: number; // 1-10 scale
  tags: string[];
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  userId?: string;
  userName: string;
}

export interface JournalStats {
  totalEntries: number;
  averageMood: number;
  topEmotions: { emotion: string; count: number }[];
  entriesThisWeek: number;
  entriesThisMonth: number;
}

class AppwriteJournalService {

  // Create a new journal entry
  async createEntry(entry: Omit<JournalEntry, keyof Models.Document | 'createdAt' | 'updatedAt'>): Promise<JournalEntry> {
    try {
      console.log('📝 Creating journal entry in Appwrite...');

      const now = new Date().toISOString();
      const journalData = {
        ...entry,
        createdAt: now,
        updatedAt: now
      };

      const response = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        generateId(),
        journalData
      );

      console.log('✅ Journal entry created:', (response as any).$id);
      return response as unknown as JournalEntry;
    } catch (error) {
      console.error('❌ Failed to create journal entry:', error);
      throw error;
    }
  }

  // Get all journal entries for a user
  async getEntries(userId?: string, limit: number = 50): Promise<JournalEntry[]> {
    try {
      console.log('📖 Fetching journal entries from Appwrite...');

      const queries = [
        Query.orderDesc('createdAt'),
        Query.limit(limit)
      ];

      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        queries
      );

      console.log(`✅ Fetched ${response.documents.length} journal entries`);
      return response.documents as unknown as JournalEntry[];
    } catch (error) {
      console.error('❌ Failed to fetch journal entries:', error);
      throw error;
    }
  }

  // Get public journal entries (for community sharing)
  async getPublicEntries(limit: number = 20): Promise<JournalEntry[]> {
    try {
      console.log('🌍 Fetching public journal entries...');

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        [
          Query.equal('isPrivate', false),
          Query.orderDesc('createdAt'),
          Query.limit(limit)
        ]
      );

      console.log(`✅ Fetched ${response.documents.length} public journal entries`);
      return response.documents as unknown as JournalEntry[];
    } catch (error) {
      console.error('❌ Failed to fetch public journal entries:', error);
      throw error;
    }
  }

  // Update a journal entry
  async updateEntry(entryId: string, updates: Partial<JournalEntry>): Promise<JournalEntry> {
    try {
      console.log('📝 Updating journal entry:', entryId);

      // Sanitize payload: drop Appwrite system fields ($*) and undefined values
      const raw: Record<string, unknown> = { ...updates, updatedAt: new Date().toISOString() };
      const updateData = Object.fromEntries(
        Object.entries(raw).filter(([key, value]) => !key.startsWith('$') && value !== undefined)
      );

      const response = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        entryId,
        updateData
      );

      console.log('✅ Journal entry updated');
      return response as unknown as JournalEntry;
    } catch (error) {
      console.error('❌ Failed to update journal entry:', error);
      throw error;
    }
  }

  // Delete a journal entry
  async deleteEntry(entryId: string): Promise<void> {
    try {
      console.log('🗑️ Deleting journal entry:', entryId);

      await databases.deleteDocument(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        entryId
      );

      console.log('✅ Journal entry deleted');
    } catch (error) {
      console.error('❌ Failed to delete journal entry:', error);
      throw error;
    }
  }

  // Search journal entries
  async searchEntries(searchTerm: string, userId?: string): Promise<JournalEntry[]> {
    try {
      console.log('🔍 Searching journal entries:', searchTerm);

      const queries = [
        Query.search('content', searchTerm),
        Query.orderDesc('createdAt'),
        Query.limit(20)
      ];

      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        queries
      );

      console.log(`✅ Found ${response.documents.length} matching entries`);
      return response.documents as unknown as JournalEntry[];
    } catch (error) {
      console.error('❌ Failed to search journal entries:', error);
      throw error;
    }
  }

  // Get journal entries by emotion
  async getEntriesByEmotion(emotion: string, userId?: string): Promise<JournalEntry[]> {
    try {
      console.log('😊 Fetching entries by emotion:', emotion);

      const queries = [
        Query.equal('emotion', emotion),
        Query.orderDesc('createdAt'),
        Query.limit(20)
      ];

      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        queries
      );

      console.log(`✅ Found ${response.documents.length} ${emotion} entries`);
      return response.documents as unknown as JournalEntry[];
    } catch (error) {
      console.error('❌ Failed to fetch entries by emotion:', error);
      throw error;
    }
  }

  // Get journal statistics
  async getJournalStats(userId?: string): Promise<JournalStats> {
    try {
      console.log('📊 Calculating journal statistics...');

      const queries = [Query.limit(1000)]; // Get more entries for stats
      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        queries
      );

      const entries = response.documents as unknown as JournalEntry[];

      // Calculate statistics
      const totalEntries = entries.length;
      const averageMood = entries.length > 0
        ? entries.reduce((sum, entry) => sum + entry.mood, 0) / entries.length
        : 0;

      // Count emotions
      const emotionCounts: Record<string, number> = {};
      entries.forEach(entry => {
        if (entry.emotion) {
          emotionCounts[entry.emotion] = (emotionCounts[entry.emotion] || 0) + 1;
        }
      });

      const topEmotions = Object.entries(emotionCounts)
        .map(([emotion, count]) => ({ emotion, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Count recent entries
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const entriesThisWeek = entries.filter(entry =>
        new Date(entry.createdAt) > oneWeekAgo
      ).length;

      const entriesThisMonth = entries.filter(entry =>
        new Date(entry.createdAt) > oneMonthAgo
      ).length;

      const stats: JournalStats = {
        totalEntries,
        averageMood: Math.round(averageMood * 10) / 10,
        topEmotions,
        entriesThisWeek,
        entriesThisMonth
      };

      console.log('✅ Journal statistics calculated:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Failed to calculate journal statistics:', error);
      throw error;
    }
  }

  // Get entries from a specific date range
  async getEntriesByDateRange(startDate: string, endDate: string, userId?: string): Promise<JournalEntry[]> {
    try {
      console.log('📅 Fetching entries by date range:', startDate, 'to', endDate);

      const queries = [
        Query.greaterThanEqual('createdAt', startDate),
        Query.lessThanEqual('createdAt', endDate),
        Query.orderDesc('createdAt'),
        Query.limit(100)
      ];

      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        queries
      );

      console.log(`✅ Found ${response.documents.length} entries in date range`);
      return response.documents as unknown as JournalEntry[];
    } catch (error) {
      console.error('❌ Failed to fetch entries by date range:', error);
      throw error;
    }
  }

  // Export journal entries as JSON
  async exportEntries(userId?: string): Promise<JournalEntry[]> {
    try {
      console.log('📤 Exporting journal entries...');

      const queries = [Query.limit(1000)]; // Export up to 1000 entries
      if (userId) {
        queries.push(Query.equal('userId', userId));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.JOURNALS,
        queries
      );

      console.log(`✅ Exported ${response.documents.length} journal entries`);
      return response.documents as unknown as JournalEntry[];
    } catch (error) {
      console.error('❌ Failed to export journal entries:', error);
      throw error;
    }
  }
}

export const appwriteJournalService = new AppwriteJournalService();