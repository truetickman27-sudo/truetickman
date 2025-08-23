import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  User, 
  Plus, 
  LogIn, 
  LogOut, 
  Settings, 
  Users,
  ChevronDown
} from "lucide-react";
import { userProfileService, type UserProfile } from "@/services/userProfileService";
import ProfileManager from "@/components/ProfileManager";
import { toast } from "@/hooks/use-toast";

const Header = () => {
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    const profile = userProfileService.getCurrentProfile();
    const profiles = await userProfileService.getAllProfiles();
    
    setCurrentProfile(profile);
    setAllProfiles(profiles);
  };

  const handleSwitchProfile = async (profileId: string) => {
    setIsLoading(true);
    try {
      const profile = await userProfileService.switchProfile(profileId);
      setCurrentProfile(profile);
      await loadProfileData();
      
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
    loadProfileData();
    
    toast({
      title: "Logged out",
      description: "You've been logged out successfully"
    });
  };

  const handleProfileChange = async (profile: UserProfile | null) => {
    setCurrentProfile(profile);
    await loadProfileData();
    setShowProfileDialog(false);
  };

  return (
    <>
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl sm:text-2xl font-bold text-purple-600">
              <a href="/">MoodWeave</a>
            </h1>
            <nav className="hidden md:flex gap-4 lg:gap-6">
              <a href="/detect" className="text-gray-600 hover:text-purple-600 transition-colors text-sm lg:text-base">Detect</a>
              <a href="/chat" className="text-gray-600 hover:text-purple-600 transition-colors text-sm lg:text-base">Chat</a>
              <a href="/journal" className="text-gray-600 hover:text-purple-600 transition-colors text-sm lg:text-base">Journal</a>
              <a href="/stories" className="text-gray-600 hover:text-purple-600 transition-colors text-sm lg:text-base">Stories</a>
              <a href="/ai-voice" className="text-gray-600 hover:text-purple-600 transition-colors text-sm lg:text-base">AI Voice</a>
              <a href="/profile" className="text-gray-600 hover:text-purple-600 transition-colors text-sm lg:text-base">Profile</a>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Profile Management */}
            {currentProfile ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-1 sm:gap-2 text-sm">
                    <img
                      src={currentProfile.avatar}
                      alt={currentProfile.displayName}
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded-full"
                    />
                    <span className="hidden sm:inline max-w-20 truncate">{currentProfile.displayName}</span>
                    <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <div className="font-medium">{currentProfile.displayName}</div>
                    <div className="text-sm text-muted-foreground">@{currentProfile.username}</div>
                  </div>
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem onClick={() => setShowProfileDialog(true)}>
                    <Settings className="w-4 h-4 mr-2" />
                    Manage Profile
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem asChild>
                    <a href="/profile">
                      <User className="w-4 h-4 mr-2" />
                      View Profile
                    </a>
                  </DropdownMenuItem>
                  
                  {allProfiles.length > 1 && (
                    <>
                      <DropdownMenuSeparator />
                      <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
                        Switch Profile
                      </div>
                      {allProfiles
                        .filter(p => p.id !== currentProfile.id)
                        .slice(0, 3)
                        .map((profile) => (
                          <DropdownMenuItem
                            key={profile.id}
                            onClick={() => handleSwitchProfile(profile.id)}
                            disabled={isLoading}
                          >
                            <img
                              src={profile.avatar}
                              alt={profile.displayName}
                              className="w-4 h-4 rounded-full mr-2"
                            />
                            {profile.displayName}
                          </DropdownMenuItem>
                        ))}
                      {allProfiles.length > 4 && (
                        <DropdownMenuItem onClick={() => setShowProfileDialog(true)}>
                          <Users className="w-4 h-4 mr-2" />
                          View All Profiles
                        </DropdownMenuItem>
                      )}
                    </>
                  )}
                  
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProfileDialog(true)}
                  className="text-xs sm:text-sm px-2 sm:px-3"
                >
                  <LogIn className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  <span className="hidden xs:inline">Login</span>
                </Button>
                <Button
                  size="sm"
                  onClick={() => setShowProfileDialog(true)}
                  className="text-xs sm:text-sm px-2 sm:px-3"
                >
                  <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  <span className="hidden xs:inline">Create</span>
                </Button>
              </div>
            )}

            {/* Privacy Badge */}
            <Badge variant="secondary" className="hidden sm:flex text-xs bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
              🔒 Privacy
            </Badge>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden border-t bg-white/90 backdrop-blur-sm">
          <nav className="container mx-auto px-4 py-3 flex gap-4 overflow-x-auto scrollbar-hide">
            <a href="/detect" className="text-sm text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap flex flex-col items-center gap-1 min-w-0">
              <span className="text-lg">🧠</span>
              <span>Detect</span>
            </a>
            <a href="/chat" className="text-sm text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap flex flex-col items-center gap-1 min-w-0">
              <span className="text-lg">💬</span>
              <span>Chat</span>
            </a>
            <a href="/journal" className="text-sm text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap flex flex-col items-center gap-1 min-w-0">
              <span className="text-lg">📝</span>
              <span>Journal</span>
            </a>
            <a href="/stories" className="text-sm text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap flex flex-col items-center gap-1 min-w-0">
              <span className="text-lg">📖</span>
              <span>Stories</span>
            </a>
            <a href="/ai-voice" className="text-sm text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap flex flex-col items-center gap-1 min-w-0">
              <span className="text-lg">🤖</span>
              <span>AI Voice</span>
            </a>
            <a href="/profile" className="text-sm text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap flex flex-col items-center gap-1 min-w-0">
              <span className="text-lg">👤</span>
              <span>Profile</span>
            </a>
          </nav>
        </div>
      </header>

      {/* Profile Management Dialog */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Profile Management</DialogTitle>
          </DialogHeader>
          <ProfileManager onProfileChange={handleProfileChange} />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Header;