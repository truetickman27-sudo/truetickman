import { apiService, type ApiJournalEntry } from './apiService';
import { detectEmotion } from './emotionService';

export interface HybridJournalEntry {
  id: string;
  userName: string;
  title: string;
  content: string;
  emotion?: string;
  confidence?: number;
  moodScore?: number;
  tags?: string[];
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

class HybridJournalService {
  private apiAvailable = false;
  private apiInitialized = false;

  // Initialize API connection
  async initializeApi(): Promise<boolean> {
    if (this.apiInitialized) return this.apiAvailable;
    
    try {
      // Test API connection first
      const apiConnected = await apiService.testConnection();
      if (!apiConnected) {
        console.log('⚠️ API server not available - using localStorage for journal');
        this.apiAvailable = false;
        this.apiInitialized = true;
        return false;
      }

      // Test database connection through API
      const dbConnected = await apiService.testDatabaseConnection();
      if (dbConnected) {
        this.apiAvailable = true;
        console.log('✅ Journal database connected via API!');
      } else {
        this.apiAvailable = false;
        console.log('⚠️ Journal database connection failed - using localStorage');
      }
    } catch (error) {
      console.log('⚠️ Journal API connection failed - using localStorage:', error);
      this.apiAvailable = false;
    }
    
    this.apiInitialized = true;
    return this.apiAvailable;
  }

  // Get journal entries from API or localStorage
  async getJournalEntries(userName: string, limit: number = 50, offset: number = 0): Promise<HybridJournalEntry[]> {
    console.log('🔍 Getting journal entries for:', userName);
    await this.initializeApi();
    
    console.log('📡 API available:', this.apiAvailable);
    
    if (this.apiAvailable) {
      try {
        console.log('🌐 Fetching from API...');
        const entries = await apiService.getJournalEntries(userName, limit, offset);
        console.log('✅ API returned', entries.length, 'entries');
        const hybridEntries = entries.map(this.convertApiToHybrid);
        console.log('🔄 Converted to hybrid format:', hybridEntries.length, 'entries');
        return hybridEntries;
      } catch (error) {
        console.error('API getJournalEntries failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    console.log('💾 Falling back to localStorage...');
    const localEntries = this.getLocalJournalEntries(userName, limit, offset);
    console.log('📁 Local storage returned', localEntries.length, 'entries');
    return localEntries;
  }

  // Create journal entry via API or localStorage
  async createJournalEntry(
    userName: string,
    title: string,
    content: string,
    tags?: string[],
    isPrivate: boolean = true
  ): Promise<HybridJournalEntry> {
    await this.initializeApi();
    
    // Detect emotion in the content
    const emotionResult = await detectEmotion(content);
    const emotion = emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined;
    const confidence = emotionResult.confidence;
    
    // Calculate mood score (-1 to 1 scale)
    const moodScore = this.calculateMoodScore(emotion, confidence);
    
    if (this.apiAvailable) {
      try {
        const entry = await apiService.createJournalEntry(
          userName,
          title,
          content,
          emotion,
          confidence,
          moodScore,
          tags,
          isPrivate
        );
        return this.convertApiToHybrid(entry);
      } catch (error) {
        console.error('API createJournalEntry failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.createLocalJournalEntry(userName, title, content, emotion, confidence, moodScore, tags, isPrivate);
  }

  // Update journal entry via API or localStorage
  async updateJournalEntry(
    id: string,
    title: string,
    content: string,
    tags?: string[],
    isPrivate: boolean = true
  ): Promise<HybridJournalEntry> {
    // Detect emotion in the updated content
    const emotionResult = await detectEmotion(content);
    const emotion = emotionResult.confidence > 0.6 ? emotionResult.emotion : undefined;
    const confidence = emotionResult.confidence;
    const moodScore = this.calculateMoodScore(emotion, confidence);
    
    if (this.apiAvailable) {
      try {
        const entry = await apiService.updateJournalEntry(
          id,
          title,
          content,
          emotion,
          confidence,
          moodScore,
          tags,
          isPrivate
        );
        return this.convertApiToHybrid(entry);
      } catch (error) {
        console.error('API updateJournalEntry failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.updateLocalJournalEntry(id, title, content, emotion, confidence, moodScore, tags, isPrivate);
  }

  // Delete journal entry via API or localStorage
  async deleteJournalEntry(id: string): Promise<void> {
    if (this.apiAvailable) {
      try {
        await apiService.deleteJournalEntry(id);
        return;
      } catch (error) {
        console.error('API deleteJournalEntry failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    this.deleteLocalJournalEntry(id);
  }

  // Search journal entries
  async searchJournalEntries(userName: string, query?: string, tags?: string[], limit: number = 20): Promise<HybridJournalEntry[]> {
    if (this.apiAvailable) {
      try {
        const entries = await apiService.searchJournalEntries(userName, query, tags, limit);
        return entries.map(this.convertApiToHybrid);
      } catch (error) {
        console.error('API searchJournalEntries failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage search
    return this.searchLocalJournalEntries(userName, query, tags, limit);
  }

  // Get entries by emotion
  async getJournalEntriesByEmotion(userName: string, emotion: string, limit: number = 20): Promise<HybridJournalEntry[]> {
    if (this.apiAvailable) {
      try {
        const entries = await apiService.getJournalEntriesByEmotion(userName, emotion, limit);
        return entries.map(this.convertApiToHybrid);
      } catch (error) {
        console.error('API getJournalEntriesByEmotion failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.getLocalJournalEntriesByEmotion(userName, emotion, limit);
  }

  // Check if API is available
  isDatabaseAvailable(): boolean {
    return this.apiAvailable;
  }

  // Helper methods for localStorage fallback
  private getLocalJournalEntries(userName: string, limit: number, offset: number): HybridJournalEntry[] {
    try {
      const entries = JSON.parse(localStorage.getItem(`journal_${userName}`) || '[]');
      return entries
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(offset, offset + limit);
    } catch (error) {
      console.error('Error reading local journal entries:', error);
      return [];
    }
  }

  private createLocalJournalEntry(
    userName: string,
    title: string,
    content: string,
    emotion?: string,
    confidence?: number,
    moodScore?: number,
    tags?: string[],
    isPrivate: boolean = true
  ): HybridJournalEntry {
    const entry: HybridJournalEntry = {
      id: Math.random().toString(36).slice(2),
      userName,
      title,
      content,
      emotion,
      confidence,
      moodScore,
      tags: tags || [],
      isPrivate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const entries = this.getLocalJournalEntries(userName, 1000, 0);
    entries.unshift(entry);
    
    // Keep only last 100 entries to prevent storage bloat
    if (entries.length > 100) {
      entries.splice(100);
    }
    
    localStorage.setItem(`journal_${userName}`, JSON.stringify(entries));
    return entry;
  }

  private updateLocalJournalEntry(
    id: string,
    title: string,
    content: string,
    emotion?: string,
    confidence?: number,
    moodScore?: number,
    tags?: string[],
    isPrivate: boolean = true
  ): HybridJournalEntry {
    const entries = this.getLocalJournalEntries('', 1000, 0); // Get all entries
    const entryIndex = entries.findIndex(entry => entry.id === id);
    
    if (entryIndex === -1) {
      throw new Error('Journal entry not found');
    }

    const updatedEntry: HybridJournalEntry = {
      ...entries[entryIndex],
      title,
      content,
      emotion,
      confidence,
      moodScore,
      tags: tags || [],
      isPrivate,
      updatedAt: new Date().toISOString()
    };

    entries[entryIndex] = updatedEntry;
    localStorage.setItem(`journal_${updatedEntry.userName}`, JSON.stringify(entries));
    
    return updatedEntry;
  }

  private deleteLocalJournalEntry(id: string): void {
    // Find the entry across all users (since we don't know the userName)
    const allKeys = Object.keys(localStorage).filter(key => key.startsWith('journal_'));
    
    for (const key of allKeys) {
      try {
        const entries = JSON.parse(localStorage.getItem(key) || '[]');
        const filteredEntries = entries.filter((entry: any) => entry.id !== id);
        
        if (filteredEntries.length !== entries.length) {
          localStorage.setItem(key, JSON.stringify(filteredEntries));
          break;
        }
      } catch (error) {
        console.error('Error deleting local journal entry:', error);
      }
    }
  }

  private searchLocalJournalEntries(userName: string, query?: string, tags?: string[], limit: number = 20): HybridJournalEntry[] {
    const entries = this.getLocalJournalEntries(userName, 1000, 0);
    
    let filtered = entries;
    
    if (query) {
      const searchTerm = query.toLowerCase();
      filtered = filtered.filter(entry => 
        entry.title.toLowerCase().includes(searchTerm) ||
        entry.content.toLowerCase().includes(searchTerm)
      );
    }
    
    if (tags && tags.length > 0) {
      filtered = filtered.filter(entry => 
        entry.tags && entry.tags.some(tag => tags.includes(tag))
      );
    }
    
    return filtered.slice(0, limit);
  }

  private getLocalJournalEntriesByEmotion(userName: string, emotion: string, limit: number): HybridJournalEntry[] {
    const entries = this.getLocalJournalEntries(userName, 1000, 0);
    return entries
      .filter(entry => entry.emotion === emotion)
      .slice(0, limit);
  }

  private calculateMoodScore(emotion?: string, confidence?: number): number {
    if (!emotion || !confidence) return 0;
    
    const positiveEmotions = ['happy', 'excited', 'grateful', 'love', 'calm'];
    const negativeEmotions = ['sad', 'angry', 'fear', 'confused'];
    
    let baseScore = 0;
    if (positiveEmotions.includes(emotion)) {
      baseScore = 0.7;
    } else if (negativeEmotions.includes(emotion)) {
      baseScore = -0.7;
    }
    
    return baseScore * confidence;
  }

  private convertApiToHybrid(apiEntry: ApiJournalEntry): HybridJournalEntry {
    return {
      id: apiEntry.id,
      userName: apiEntry.user_name,
      title: apiEntry.title,
      content: apiEntry.content,
      emotion: apiEntry.emotion,
      confidence: apiEntry.confidence,
      moodScore: apiEntry.mood_score,
      tags: apiEntry.tags || [],
      isPrivate: apiEntry.is_private,
      createdAt: apiEntry.created_at,
      updatedAt: apiEntry.updated_at
    };
  }
}

export const hybridJournalService = new HybridJournalService();