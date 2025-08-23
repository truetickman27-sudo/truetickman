import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  MessageCircle, 
  Users, 
  Heart, 
  Calendar,
  TrendingUp,
  Award,
  Clock
} from "lucide-react";
import { userProfileService, type UserProfile } from "@/services/userProfileService";
import ProfileManager from "@/components/ProfileManager";
import Layout from "@/components/Layout";

const Profile = () => {
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    const profile = userProfileService.getCurrentProfile();
    const profiles = await userProfileService.getAllProfiles();
    
    setCurrentProfile(profile);
    setAllProfiles(profiles);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    if (diffInHours < 48) return 'Yesterday';
    return formatDate(dateString);
  };

  const getTopEmotions = (emotions: Record<string, number>) => {
    return Object.entries(emotions)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10);
  };

  const getTotalEmotions = (emotions: Record<string, number>) => {
    return Object.values(emotions).reduce((sum, count) => sum + count, 0);
  };

  const getEmotionPercentage = (count: number, total: number) => {
    return total > 0 ? Math.round((count / total) * 100) : 0;
  };

  const emotionEmojis: Record<string, string> = {
    happy: "😄",
    sad: "😢",
    angry: "😡",
    fear: "😨",
    surprise: "😲",
    love: "😍",
    calm: "😌",
    excited: "🤩",
    grateful: "🙏",
    confused: "🤔",
    neutral: "😐"
  };

  return (
    <Layout>
      <section className="container mx-auto py-16 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">User Profiles</h1>
        <p className="text-muted-foreground">
          Manage your profile and track your emotional journey
        </p>
      </div>

      {/* Profile Management */}
      <ProfileManager onProfileChange={setCurrentProfile} />

      {/* Detailed Profile Stats */}
      {currentProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile Overview */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Profile Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <img
                  src={currentProfile.avatar}
                  alt={currentProfile.displayName}
                  className="w-16 h-16 rounded-full"
                />
                <div className="flex-1">
                  <h3 className="text-xl font-semibold">{currentProfile.displayName}</h3>
                  <p className="text-muted-foreground">@{currentProfile.username}</p>
                  {currentProfile.bio && (
                    <p className="text-sm mt-2">{currentProfile.bio}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                    <Calendar className="w-4 h-4" />
                    Joined
                  </div>
                  <div className="font-semibold">{formatDate(currentProfile.joinedAt)}</div>
                </div>
                
                <div className="text-center p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                    <Clock className="w-4 h-4" />
                    Last Active
                  </div>
                  <div className="font-semibold">{formatRelativeTime(currentProfile.lastActive)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Activity Stats */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Activity Stats
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                    <MessageCircle className="w-4 h-4" />
                    Messages
                  </div>
                  <div className="text-2xl font-bold text-blue-600">{currentProfile.stats.messagesCount}</div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                    <Users className="w-4 h-4" />
                    Rooms
                  </div>
                  <div className="text-2xl font-bold text-green-600">{currentProfile.stats.roomsJoined}</div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                    <Heart className="w-4 h-4" />
                    Emotions
                  </div>
                  <div className="text-2xl font-bold text-purple-600">
                    {getTotalEmotions(currentProfile.stats.emotionsShared)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Emotion Breakdown */}
          {Object.keys(currentProfile.stats.emotionsShared).length > 0 && (
            <Card className="glass-card lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  Emotion Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {getTopEmotions(currentProfile.stats.emotionsShared).map(([emotion, count]) => {
                    const total = getTotalEmotions(currentProfile.stats.emotionsShared);
                    const percentage = getEmotionPercentage(count, total);
                    
                    return (
                      <div key={emotion} className="flex items-center gap-3">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-lg">
                            {emotionEmojis[emotion] || '😐'}
                          </span>
                          <span className="font-medium capitalize">{emotion}</span>
                          <Badge variant="secondary" className="text-xs">
                            {count} times
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-primary to-primary/80 transition-all duration-300"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground min-w-0">
                            {percentage}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* All Profiles Overview */}
      {allProfiles.length > 1 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              All Profiles ({allProfiles.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allProfiles.map((profile) => (
                <div
                  key={profile.id}
                  className={`p-4 rounded-lg border ${
                    profile.id === currentProfile?.id 
                      ? 'border-primary bg-primary/5' 
                      : 'border-muted hover:border-muted-foreground/50'
                  } transition-colors`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <img
                      src={profile.avatar}
                      alt={profile.displayName}
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{profile.displayName}</div>
                      <div className="text-sm text-muted-foreground truncate">@{profile.username}</div>
                    </div>
                    {profile.id === currentProfile?.id && (
                      <Badge variant="default" className="text-xs">Current</Badge>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-sm font-semibold">{profile.stats.messagesCount}</div>
                      <div className="text-xs text-muted-foreground">Messages</div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{profile.stats.roomsJoined}</div>
                      <div className="text-xs text-muted-foreground">Rooms</div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold">
                        {getTotalEmotions(profile.stats.emotionsShared)}
                      </div>
                      <div className="text-xs text-muted-foreground">Emotions</div>
                    </div>
                  </div>
                  
                  <div className="mt-3 text-xs text-muted-foreground">
                    Last active: {formatRelativeTime(profile.lastActive)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Getting Started */}
      {!currentProfile && (
        <Card className="glass-card border-primary/20">
          <CardContent className="text-center py-8">
            <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Create Your Profile</h3>
            <p className="text-muted-foreground mb-4">
              Start tracking your emotional journey and connect with others in a meaningful way.
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>✨ Track your emotions and messages</p>
              <p>🔒 Privacy-first with session-only storage</p>
              <p>👥 Multiple profiles on the same device</p>
              <p>📊 Detailed statistics and insights</p>
            </div>
          </CardContent>
        </Card>
      )}
      </section>
    </Layout>
  );
};

export default Profile;