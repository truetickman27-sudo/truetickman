export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatar?: string;
  bio?: string;
  favoriteEmotions: string[];
  joinedAt: string;
  lastActive: string;
  preferences: {
    theme: 'light' | 'dark' | 'auto';
    notifications: boolean;
    publicProfile: boolean;
    showEmotions: boolean;
  };
  stats: {
    messagesCount: number;
    roomsJoined: number;
    emotionsShared: Record<string, number>;
  };
}

export interface CreateProfileData {
  username: string;
  displayName: string;
  bio?: string;
  avatar?: string;
}

class UserProfileService {
  private currentProfile: UserProfile | null = null;
  private profiles: Record<string, UserProfile> = {};

  constructor() {
    this.loadProfiles();
  }

  // Load profiles from localStorage
  private loadProfiles(): void {
    try {
      const savedProfiles = localStorage.getItem('moodweave-user-profiles');
      if (savedProfiles) {
        this.profiles = JSON.parse(savedProfiles);
      }

      const currentProfileId = localStorage.getItem('moodweave-current-profile');
      if (currentProfileId && this.profiles[currentProfileId]) {
        this.currentProfile = this.profiles[currentProfileId];
        // Update last active
        this.currentProfile.lastActive = new Date().toISOString();
        this.saveProfiles();
      }
    } catch (error) {
      console.error('Failed to load user profiles:', error);
      this.profiles = {};
      this.currentProfile = null;
    }
  }

  // Save profiles to localStorage
  private saveProfiles(): void {
    try {
      localStorage.setItem('moodweave-user-profiles', JSON.stringify(this.profiles));
      if (this.currentProfile) {
        localStorage.setItem('moodweave-current-profile', this.currentProfile.id);
      }
    } catch (error) {
      console.error('Failed to save user profiles:', error);
    }
  }

  // Create a new user profile
  async createProfile(data: CreateProfileData): Promise<UserProfile> {
    // Check if username already exists
    const existingProfile = Object.values(this.profiles).find(
      profile => profile.username.toLowerCase() === data.username.toLowerCase()
    );

    if (existingProfile) {
      throw new Error('Username already exists');
    }

    const profile: UserProfile = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      username: data.username.trim(),
      displayName: data.displayName.trim(),
      bio: data.bio?.trim() || '',
      avatar: data.avatar || this.generateAvatar(data.username),
      favoriteEmotions: [],
      joinedAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      preferences: {
        theme: 'auto',
        notifications: true,
        publicProfile: true,
        showEmotions: true
      },
      stats: {
        messagesCount: 0,
        roomsJoined: 0,
        emotionsShared: {}
      }
    };

    this.profiles[profile.id] = profile;
    this.currentProfile = profile; // Set as current profile
    this.saveProfiles();

    return profile;
  }

  // Login with existing profile
  async loginProfile(username: string): Promise<UserProfile> {
    const profile = Object.values(this.profiles).find(
      p => p.username.toLowerCase() === username.toLowerCase()
    );

    if (!profile) {
      throw new Error('Profile not found');
    }

    this.currentProfile = profile;
    this.currentProfile.lastActive = new Date().toISOString();
    this.saveProfiles();

    return profile;
  }

  // Switch to a different profile
  async switchProfile(profileId: string): Promise<UserProfile> {
    const profile = this.profiles[profileId];
    if (!profile) {
      throw new Error('Profile not found');
    }

    this.currentProfile = profile;
    this.currentProfile.lastActive = new Date().toISOString();
    this.saveProfiles();

    return profile;
  }

  // Get current active profile
  getCurrentProfile(): UserProfile | null {
    return this.currentProfile;
  }

  // Get all profiles (for profile switching)
  getAllProfiles(): UserProfile[] {
    return Object.values(this.profiles).sort((a, b) => 
      new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime()
    );
  }

  // Update current profile
  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    if (!this.currentProfile) {
      throw new Error('No active profile');
    }

    // Don't allow changing ID or username through this method
    const { id, username, ...allowedUpdates } = updates;

    this.currentProfile = {
      ...this.currentProfile,
      ...allowedUpdates,
      lastActive: new Date().toISOString()
    };

    this.profiles[this.currentProfile.id] = this.currentProfile;
    this.saveProfiles();

    return this.currentProfile;
  }

  // Update profile stats
  async updateStats(updates: Partial<UserProfile['stats']>): Promise<void> {
    if (!this.currentProfile) return;

    this.currentProfile.stats = {
      ...this.currentProfile.stats,
      ...updates
    };

    this.profiles[this.currentProfile.id] = this.currentProfile;
    this.saveProfiles();
  }

  // Track message sent
  async trackMessage(emotion?: string): Promise<void> {
    if (!this.currentProfile) return;

    this.currentProfile.stats.messagesCount++;
    
    if (emotion) {
      this.currentProfile.stats.emotionsShared[emotion] = 
        (this.currentProfile.stats.emotionsShared[emotion] || 0) + 1;
    }

    this.currentProfile.lastActive = new Date().toISOString();
    this.profiles[this.currentProfile.id] = this.currentProfile;
    this.saveProfiles();
  }

  // Track room joined
  async trackRoomJoined(): Promise<void> {
    if (!this.currentProfile) return;

    this.currentProfile.stats.roomsJoined++;
    this.currentProfile.lastActive = new Date().toISOString();
    this.profiles[this.currentProfile.id] = this.currentProfile;
    this.saveProfiles();
  }

  // Delete profile
  async deleteProfile(profileId: string): Promise<void> {
    if (this.currentProfile?.id === profileId) {
      this.currentProfile = null;
      localStorage.removeItem('moodweave-current-profile');
    }

    delete this.profiles[profileId];
    this.saveProfiles();
  }

  // Logout current profile
  logout(): void {
    this.currentProfile = null;
    localStorage.removeItem('moodweave-current-profile');
  }

  // Generate a simple avatar based on username
  private generateAvatar(username: string): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    
    const colorIndex = username.length % colors.length;
    const initials = username.slice(0, 2).toUpperCase();
    
    return `data:image/svg+xml,${encodeURIComponent(`
      <svg width="40" height="40" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="20" fill="${colors[colorIndex]}"/>
        <text x="20" y="26" text-anchor="middle" fill="white" font-family="Arial" font-size="14" font-weight="bold">${initials}</text>
      </svg>
    `)}`;
  }

  // Check if username is available
  async isUsernameAvailable(username: string): Promise<boolean> {
    return !Object.values(this.profiles).some(
      profile => profile.username.toLowerCase() === username.toLowerCase()
    );
  }

  // Get profile by username (for mentions, etc.)
  getProfileByUsername(username: string): UserProfile | null {
    return Object.values(this.profiles).find(
      profile => profile.username.toLowerCase() === username.toLowerCase()
    ) || null;
  }

  // Get user's display name for chat
  getDisplayName(): string {
    return this.currentProfile?.displayName || this.currentProfile?.username || 'Anonymous';
  }

  // Get user's avatar for chat
  getAvatar(): string {
    return this.currentProfile?.avatar || this.generateAvatar('Anonymous');
  }

  // Check if user is logged in
  isLoggedIn(): boolean {
    return this.currentProfile !== null;
  }

  // Get profile summary for UI
  getProfileSummary(): { username: string; displayName: string; avatar: string; stats: UserProfile['stats'] } | null {
    if (!this.currentProfile) return null;

    return {
      username: this.currentProfile.username,
      displayName: this.currentProfile.displayName,
      avatar: this.currentProfile.avatar || this.generateAvatar(this.currentProfile.username),
      stats: this.currentProfile.stats
    };
  }
}

export const userProfileService = new UserProfileService();