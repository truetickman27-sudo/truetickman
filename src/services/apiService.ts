// API service to communicate with the backend server

const API_BASE_URL = 'http://localhost:3001/api';

export interface ApiMessage {
  id: string;
  room_name: string;
  user_name: string;
  message_text: string;
  emotion?: string;
  is_bot: boolean;
  created_at: string;
}

export interface ApiRoom {
  id: string;
  name: string;
  description?: string;
  created_by: string;
  is_custom: boolean;
  created_at: string;
}

export interface ApiRoomStats {
  userCount: number;
  lastActivity: string;
}

export interface ApiJournalEntry {
  id: string;
  user_name: string;
  title: string;
  content: string;
  emotion?: string;
  confidence?: number;
  mood_score?: number;
  tags?: string[];
  is_private: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiStory {
  id: string;
  user_name: string;
  emotion: string;
  text: string;
  likes: number;
  created_at: string;
  comment_count: number;
  comments: ApiStoryComment[];
}

export interface ApiStoryComment {
  id: string;
  story_id: string;
  user_name: string;
  text: string;
  created_at: string;
}

class ApiService {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  // Test API connection
  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch (error) {
      console.error('API connection test failed:', error);
      return false;
    }
  }

  // Test database connection through API
  async testDatabaseConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/db/test`);
      const data = await response.json();
      return data.connected;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  }

  // Room operations
  async getRooms(): Promise<{ emotionRooms: ApiRoom[], customRooms: ApiRoom[] }> {
    const response = await fetch(`${this.baseUrl}/rooms`);
    if (!response.ok) throw new Error('Failed to fetch rooms');
    return await response.json();
  }

  async createRoom(name: string, description: string, createdBy: string): Promise<ApiRoom> {
    const response = await fetch(`${this.baseUrl}/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description, createdBy })
    });
    if (!response.ok) throw new Error('Failed to create room');
    return await response.json();
  }

  async deleteRoom(roomName: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/rooms/${encodeURIComponent(roomName)}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete room');
  }

  // Message operations
  async getMessages(roomName: string, limit: number = 50): Promise<ApiMessage[]> {
    const response = await fetch(`${this.baseUrl}/rooms/${encodeURIComponent(roomName)}/messages?limit=${limit}`);
    if (!response.ok) throw new Error('Failed to fetch messages');
    return await response.json();
  }

  async sendMessage(roomName: string, user: string, text: string, emotion?: string, isBot: boolean = false): Promise<ApiMessage> {
    const response = await fetch(`${this.baseUrl}/rooms/${encodeURIComponent(roomName)}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user, text, emotion, isBot })
    });
    if (!response.ok) throw new Error('Failed to send message');
    return await response.json();
  }

  // Room stats operations
  async getRoomStats(): Promise<Record<string, ApiRoomStats>> {
    const response = await fetch(`${this.baseUrl}/room-stats`);
    if (!response.ok) throw new Error('Failed to fetch room stats');
    return await response.json();
  }

  async joinRoom(roomName: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/rooms/${encodeURIComponent(roomName)}/join`, {
      method: 'POST'
    });
    if (!response.ok) throw new Error('Failed to join room');
  }

  // Journal operations
  async getJournalEntries(userName: string, limit: number = 50, offset: number = 0): Promise<ApiJournalEntry[]> {
    const response = await fetch(`${this.baseUrl}/journal/${encodeURIComponent(userName)}?limit=${limit}&offset=${offset}`);
    if (!response.ok) throw new Error('Failed to fetch journal entries');
    return await response.json();
  }

  async createJournalEntry(
    userName: string,
    title: string,
    content: string,
    emotion?: string,
    confidence?: number,
    moodScore?: number,
    tags?: string[],
    isPrivate: boolean = true
  ): Promise<ApiJournalEntry> {
    const response = await fetch(`${this.baseUrl}/journal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName,
        title,
        content,
        emotion,
        confidence,
        moodScore,
        tags,
        isPrivate
      })
    });
    if (!response.ok) throw new Error('Failed to create journal entry');
    return await response.json();
  }

  async updateJournalEntry(
    id: string,
    title: string,
    content: string,
    emotion?: string,
    confidence?: number,
    moodScore?: number,
    tags?: string[],
    isPrivate: boolean = true
  ): Promise<ApiJournalEntry> {
    const response = await fetch(`${this.baseUrl}/journal/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        content,
        emotion,
        confidence,
        moodScore,
        tags,
        isPrivate
      })
    });
    if (!response.ok) throw new Error('Failed to update journal entry');
    return await response.json();
  }

  async deleteJournalEntry(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/journal/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete journal entry');
  }

  async getJournalEntriesByEmotion(userName: string, emotion: string, limit: number = 20): Promise<ApiJournalEntry[]> {
    const response = await fetch(`${this.baseUrl}/journal/${encodeURIComponent(userName)}/emotion/${encodeURIComponent(emotion)}?limit=${limit}`);
    if (!response.ok) throw new Error('Failed to fetch journal entries by emotion');
    return await response.json();
  }

  async searchJournalEntries(userName: string, query?: string, tags?: string[], limit: number = 20): Promise<ApiJournalEntry[]> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (tags && tags.length > 0) {
      tags.forEach(tag => params.append('tags', tag));
    }
    params.append('limit', limit.toString());

    const response = await fetch(`${this.baseUrl}/journal/${encodeURIComponent(userName)}/search?${params}`);
    if (!response.ok) throw new Error('Failed to search journal entries');
    return await response.json();
  }

  // Stories operations
  async getStories(limit: number = 50, offset: number = 0): Promise<ApiStory[]> {
    const response = await fetch(`${this.baseUrl}/stories?limit=${limit}&offset=${offset}`);
    if (!response.ok) throw new Error('Failed to fetch stories');
    return await response.json();
  }

  async createStory(userName: string, emotion: string, text: string): Promise<ApiStory> {
    const response = await fetch(`${this.baseUrl}/stories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName, emotion, text })
    });
    if (!response.ok) throw new Error('Failed to create story');
    return await response.json();
  }

  async likeStory(storyId: string, userName: string): Promise<ApiStory> {
    const response = await fetch(`${this.baseUrl}/stories/${storyId}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName })
    });
    if (!response.ok) throw new Error('Failed to like story');
    return await response.json();
  }

  async addStoryComment(storyId: string, userName: string, text: string): Promise<ApiStoryComment> {
    const response = await fetch(`${this.baseUrl}/stories/${storyId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName, text })
    });
    if (!response.ok) throw new Error('Failed to add comment');
    return await response.json();
  }

  async getUserLikedStories(userName: string): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/stories/liked/${encodeURIComponent(userName)}`);
    if (!response.ok) throw new Error('Failed to fetch liked stories');
    return await response.json();
  }

  async deleteStory(storyId: string, userName: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/stories/${storyId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName })
    });
    if (!response.ok) throw new Error('Failed to delete story');
  }
}

export const apiService = new ApiService();