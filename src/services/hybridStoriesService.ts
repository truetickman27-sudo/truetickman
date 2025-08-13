import { apiService, type ApiStory, type ApiStoryComment } from './apiService';

export interface HybridStory {
  id: string;
  userName: string;
  emotion: string;
  text: string;
  likes: number;
  createdAt: string;
  comments: HybridStoryComment[];
}

export interface HybridStoryComment {
  id: string;
  storyId: string;
  userName: string;
  text: string;
  createdAt: string;
}

class HybridStoriesService {
  private apiAvailable = false;
  private apiInitialized = false;

  // Initialize API connection
  async initializeApi(): Promise<boolean> {
    if (this.apiInitialized) return this.apiAvailable;
    
    try {
      // Test API connection first
      const apiConnected = await apiService.testConnection();
      if (!apiConnected) {
        console.log('⚠️ API server not available - using localStorage for stories');
        this.apiAvailable = false;
        this.apiInitialized = true;
        return false;
      }

      // Test database connection through API
      const dbConnected = await apiService.testDatabaseConnection();
      if (dbConnected) {
        this.apiAvailable = true;
        console.log('✅ Stories database connected via API!');
      } else {
        this.apiAvailable = false;
        console.log('⚠️ Stories database connection failed - using localStorage');
      }
    } catch (error) {
      console.log('⚠️ Stories API connection failed - using localStorage:', error);
      this.apiAvailable = false;
    }
    
    this.apiInitialized = true;
    return this.apiAvailable;
  }

  // Get stories from API or localStorage
  async getStories(limit: number = 50, offset: number = 0): Promise<HybridStory[]> {
    await this.initializeApi();
    
    if (this.apiAvailable) {
      try {
        const stories = await apiService.getStories(limit, offset);
        return stories.map(this.convertApiToHybrid);
      } catch (error) {
        console.error('API getStories failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.getLocalStories(limit, offset);
  }

  // Create story via API or localStorage
  async createStory(userName: string, emotion: string, text: string): Promise<HybridStory> {
    await this.initializeApi();
    
    if (this.apiAvailable) {
      try {
        const story = await apiService.createStory(userName, emotion, text);
        return this.convertApiToHybrid(story);
      } catch (error) {
        console.error('API createStory failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.createLocalStory(userName, emotion, text);
  }

  // Like story via API or localStorage
  async likeStory(storyId: string, userName: string): Promise<HybridStory> {
    if (this.apiAvailable) {
      try {
        const story = await apiService.likeStory(storyId, userName);
        return this.convertApiToHybrid(story);
      } catch (error) {
        console.error('API likeStory failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.likeLocalStory(storyId, userName);
  }

  // Add comment via API or localStorage
  async addComment(storyId: string, userName: string, text: string): Promise<HybridStoryComment> {
    if (this.apiAvailable) {
      try {
        const comment = await apiService.addStoryComment(storyId, userName, text);
        return this.convertApiCommentToHybrid(comment);
      } catch (error) {
        console.error('API addStoryComment failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.addLocalComment(storyId, userName, text);
  }

  // Get user's liked stories
  async getUserLikedStories(userName: string): Promise<string[]> {
    if (this.apiAvailable) {
      try {
        return await apiService.getUserLikedStories(userName);
      } catch (error) {
        console.error('API getUserLikedStories failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    return this.getLocalUserLikedStories(userName);
  }

  // Delete story via API or localStorage
  async deleteStory(storyId: string, userName: string): Promise<void> {
    if (this.apiAvailable) {
      try {
        await apiService.deleteStory(storyId, userName);
        return;
      } catch (error) {
        console.error('API deleteStory failed, falling back to localStorage:', error);
        this.apiAvailable = false;
      }
    }
    
    // Fallback to localStorage
    this.deleteLocalStory(storyId, userName);
  }

  // Check if API is available
  isDatabaseAvailable(): boolean {
    return this.apiAvailable;
  }

  // Helper methods for localStorage fallback
  private getLocalStories(limit: number, offset: number): HybridStory[] {
    try {
      const stories = JSON.parse(localStorage.getItem('EMOTI_STORIES') || '[]');
      return stories
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(offset, offset + limit);
    } catch (error) {
      console.error('Error reading local stories:', error);
      return [];
    }
  }

  private createLocalStory(userName: string, emotion: string, text: string): HybridStory {
    const story: HybridStory = {
      id: Math.random().toString(36).slice(2),
      userName,
      emotion,
      text: text.trim(),
      likes: 0,
      createdAt: new Date().toISOString(),
      comments: []
    };

    const stories = this.getLocalStories(1000, 0);
    stories.unshift(story);
    
    // Keep only last 200 stories to prevent storage bloat
    if (stories.length > 200) {
      stories.splice(200);
    }
    
    localStorage.setItem('EMOTI_STORIES', JSON.stringify(stories));
    return story;
  }

  private likeLocalStory(storyId: string, userName: string): HybridStory {
    const stories = this.getLocalStories(1000, 0);
    const storyIndex = stories.findIndex(story => story.id === storyId);
    
    if (storyIndex === -1) {
      throw new Error('Story not found');
    }

    // Check if user already liked this story
    const likedStories = this.getLocalUserLikedStories(userName);
    if (likedStories.includes(storyId)) {
      throw new Error('Story already liked by this user');
    }

    // Update story likes
    stories[storyIndex].likes += 1;
    localStorage.setItem('EMOTI_STORIES', JSON.stringify(stories));

    // Update user's liked stories
    likedStories.push(storyId);
    localStorage.setItem(`EMOTI_LIKED_${userName}`, JSON.stringify(likedStories));

    return stories[storyIndex];
  }

  private addLocalComment(storyId: string, userName: string, text: string): HybridStoryComment {
    const stories = this.getLocalStories(1000, 0);
    const storyIndex = stories.findIndex(story => story.id === storyId);
    
    if (storyIndex === -1) {
      throw new Error('Story not found');
    }

    const comment: HybridStoryComment = {
      id: Math.random().toString(36).slice(2),
      storyId,
      userName,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    stories[storyIndex].comments.push(comment);
    localStorage.setItem('EMOTI_STORIES', JSON.stringify(stories));

    return comment;
  }

  private getLocalUserLikedStories(userName: string): string[] {
    try {
      return JSON.parse(localStorage.getItem(`EMOTI_LIKED_${userName}`) || '[]');
    } catch (error) {
      console.error('Error reading local liked stories:', error);
      return [];
    }
  }

  private deleteLocalStory(storyId: string, userName: string): void {
    const stories = this.getLocalStories(1000, 0);
    const storyIndex = stories.findIndex(story => story.id === storyId);
    
    if (storyIndex === -1) {
      throw new Error('Story not found');
    }

    // Check if the story belongs to the user
    if (stories[storyIndex].userName !== userName) {
      throw new Error('You can only delete your own stories');
    }

    // Remove the story
    stories.splice(storyIndex, 1);
    localStorage.setItem('EMOTI_STORIES', JSON.stringify(stories));

    // Remove from user's liked stories if they liked it
    const likedStories = this.getLocalUserLikedStories(userName);
    const likedIndex = likedStories.indexOf(storyId);
    if (likedIndex > -1) {
      likedStories.splice(likedIndex, 1);
      localStorage.setItem(`EMOTI_LIKED_${userName}`, JSON.stringify(likedStories));
    }
  }

  private convertApiToHybrid(apiStory: ApiStory): HybridStory {
    return {
      id: apiStory.id,
      userName: apiStory.user_name,
      emotion: apiStory.emotion,
      text: apiStory.text,
      likes: apiStory.likes,
      createdAt: apiStory.created_at,
      comments: apiStory.comments.map(this.convertApiCommentToHybrid)
    };
  }

  private convertApiCommentToHybrid(apiComment: ApiStoryComment): HybridStoryComment {
    return {
      id: apiComment.id,
      storyId: apiComment.story_id,
      userName: apiComment.user_name,
      text: apiComment.text,
      createdAt: apiComment.created_at
    };
  }
}

export const hybridStoriesService = new HybridStoriesService();