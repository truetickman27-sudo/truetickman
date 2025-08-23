import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  User,
  Plus,
  LogIn,
  LogOut,
  Trash2,
  Users,
  MessageCircle,
  Heart,
  Calendar,
  Edit3,
  Check,
  X
} from "lucide-react";
import { userProfileService, type UserProfile, type CreateProfileData } from "@/services/userProfileService";

interface ProfileManagerProps {
  onProfileChange?: (profile: UserProfile | null) => void;
}

const ProfileManager = ({ onProfileChange }: ProfileManagerProps) => {
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showProfileList, setShowProfileList] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [formData, setFormData] = useState<CreateProfileData>({
    username: '',
    displayName: '',
    bio: ''
  });

  // Load initial data
  useEffect(() => {
    loadProfileData(false); // Don't trigger callback on initial load
  }, []);

  const loadProfileData = async (triggerCallback = false) => {
    const profile = userProfileService.getCurrentProfile();
    const profiles = await userProfileService.getAllProfiles();

    setCurrentProfile(profile);
    setAllProfiles(profiles);

    if (onProfileChange && triggerCallback) {
      onProfileChange(profile);
    }
  };

  const handleCreateProfile = async () => {
    if (!formData.username.trim() || !formData.displayName.trim()) {
      toast({
        title: "Missing Information",
        description: "Username and display name are required"
      });
      return;
    }

    setIsLoading(true);
    try {
      const newProfile = await userProfileService.createProfile(formData);
      setCurrentProfile(newProfile);
      setShowCreateForm(false);
      setFormData({ username: '', displayName: '', bio: '' });
      await loadProfileData(true); // Trigger callback for profile creation

      toast({
        title: "Profile Created! 🎉",
        description: `Welcome ${newProfile.displayName}! Your profile is ready.`
      });
    } catch (error) {
      toast({
        title: "Failed to create profile",
        description: error instanceof Error ? error.message : "Please try again"
      });
    } finally {
      setIsLoading(false);
    }
  };



  const handleSwitchProfile = async (profileId: string) => {
    setIsLoading(true);
    try {
      const profile = await userProfileService.switchProfile(profileId);
      setCurrentProfile(profile);
      setShowProfileList(false);
      await loadProfileData(true); // Trigger callback for profile switch

      toast({
        title: "Profile switched",
        description: `Now using ${profile.displayName}'s profile`
      });
    } catch (error) {
      toast({
        title: "Failed to switch profile",
        description: "Please try again"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    userProfileService.logout();
    setCurrentProfile(null);
    loadProfileData(true); // Trigger callback for logout

    toast({
      title: "Logged out",
      description: "You've been logged out successfully"
    });
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (!confirm("Are you sure you want to delete this profile? This action cannot be undone.")) {
      return;
    }

    try {
      await userProfileService.deleteProfile(profileId);
      loadProfileData(true); // Trigger callback for profile deletion

      toast({
        title: "Profile deleted",
        description: "Profile has been permanently deleted"
      });
    } catch (error) {
      toast({
        title: "Failed to delete profile",
        description: "Please try again"
      });
    }
  };

  const handleUpdateProfile = async () => {
    if (!currentProfile) return;

    setIsLoading(true);
    try {
      await userProfileService.updateProfile({
        displayName: formData.displayName,
        bio: formData.bio
      });

      setShowEditProfile(false);
      loadProfileData(false); // Don't trigger callback for profile update (just UI changes)

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully"
      });
    } catch (error) {
      toast({
        title: "Failed to update profile",
        description: "Please try again"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startEditProfile = () => {
    if (currentProfile) {
      setFormData({
        username: currentProfile.username,
        displayName: currentProfile.displayName,
        bio: currentProfile.bio || ''
      });
      setShowEditProfile(true);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };



  // If no profile is active, show login/create options
  if (!currentProfile) {
    return (
      <div className="space-y-4">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Welcome to TrueEmotion
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Create a profile or login to start sharing your emotions and connecting with others.
            </p>

            <div className="flex gap-2">
              <Button
                onClick={() => setShowCreateForm(true)}
                className="flex-1"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Profile
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowProfileList(true)}
                className="flex-1"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Login
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Create Profile Form */}
        {showCreateForm && (
          <Card className="glass-card border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Create New Profile
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCreateForm(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Username *</label>
                <Input
                  placeholder="Choose a unique username"
                  value={formData.username}
                  onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                  maxLength={20}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Display Name *</label>
                <Input
                  placeholder="How others will see you"
                  value={formData.displayName}
                  onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                  maxLength={30}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Bio (Optional)</label>
                <Textarea
                  placeholder="Tell others about yourself..."
                  value={formData.bio}
                  onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                  maxLength={150}
                  rows={3}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleCreateProfile}
                  disabled={isLoading || !formData.username.trim() || !formData.displayName.trim()}
                  className="flex-1"
                >
                  {isLoading ? "Creating..." : "Create Profile"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Profile List for Login */}
        {showProfileList && (
          <Card className="glass-card border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Select Profile
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowProfileList(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {allProfiles.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No profiles found. Create your first profile!
                </p>
              ) : (
                allProfiles.map((profile) => (
                  <div
                    key={profile.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={profile.avatar}
                        alt={profile.displayName}
                        className="w-10 h-10 rounded-full"
                      />
                      <div>
                        <div className="font-medium">{profile.displayName}</div>
                        <div className="text-sm text-muted-foreground">@{profile.username}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleSwitchProfile(profile.id)}
                        disabled={isLoading}
                      >
                        <LogIn className="w-4 h-4 mr-1" />
                        Login
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteProfile(profile.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // If profile is active, show profile info and management
  return (
    <div className="space-y-4">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={currentProfile.avatar}
                alt={currentProfile.displayName}
                className="w-10 h-10 rounded-full"
              />
              <div>
                <div className="font-medium">{currentProfile.displayName}</div>
                <div className="text-sm text-muted-foreground">@{currentProfile.username}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={startEditProfile}
              >
                <Edit3 className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowProfileList(true)}
              >
                <Users className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentProfile.bio && (
            <p className="text-sm text-muted-foreground">{currentProfile.bio}</p>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                <MessageCircle className="w-4 h-4" />
                Messages
              </div>
              <div className="text-lg font-semibold">{currentProfile.stats.messagesCount}</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                Rooms
              </div>
              <div className="text-lg font-semibold">{currentProfile.stats.roomsJoined}</div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                <Heart className="w-4 h-4" />
                Emotions
              </div>
              <div className="text-lg font-semibold">
                {Object.keys(currentProfile.stats.emotionsShared).length}
              </div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                Joined
              </div>
              <div className="text-sm font-semibold">{formatDate(currentProfile.joinedAt)}</div>
            </div>
          </div>

          {Object.keys(currentProfile.stats.emotionsShared).length > 0 && (
            <div>
              <div className="text-sm font-medium mb-2">Top Emotions</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(currentProfile.stats.emotionsShared)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 5)
                  .map(([emotion, count]) => (
                    <Badge key={emotion} variant="secondary" className="text-xs">
                      {emotion} ({count})
                    </Badge>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Profile Form */}
      {showEditProfile && (
        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5" />
                Edit Profile
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowEditProfile(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Display Name</label>
              <Input
                value={formData.displayName}
                onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                maxLength={30}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Bio</label>
              <Textarea
                value={formData.bio}
                onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                maxLength={150}
                rows={3}
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleUpdateProfile}
                disabled={isLoading}
                className="flex-1"
              >
                <Check className="w-4 h-4 mr-2" />
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowEditProfile(false)}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profile List for Switching */}
      {showProfileList && (
        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Switch Profile
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowProfileList(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {allProfiles.map((profile) => (
              <div
                key={profile.id}
                className={`flex items-center justify-between p-3 rounded-lg border ${profile.id === currentProfile.id
                  ? 'border-primary bg-primary/5'
                  : 'hover:bg-muted/50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={profile.avatar}
                    alt={profile.displayName}
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <div className="font-medium">{profile.displayName}</div>
                    <div className="text-sm text-muted-foreground">@{profile.username}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {profile.id === currentProfile.id ? (
                    <Badge variant="default">Current</Badge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleSwitchProfile(profile.id)}
                      disabled={isLoading}
                    >
                      Switch
                    </Button>
                  )}
                  {profile.id !== currentProfile.id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteProfile(profile.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-2 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowProfileList(false);
                  setShowCreateForm(true);
                }}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProfileManager;