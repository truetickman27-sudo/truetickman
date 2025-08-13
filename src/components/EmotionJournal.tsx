import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { 
  BookOpen, 
  Plus, 
  Search, 
  Database, 
  WifiOff, 
  Edit, 
  Trash2, 
  Share, 
  Lock,
  Sparkles,
  Calendar,
  Tag
} from "lucide-react";
import { hybridJournalService, type HybridJournalEntry } from "@/services/hybridJournalService";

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

const EmotionJournal = () => {
  const [entries, setEntries] = useState<HybridJournalEntry[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [editingEntry, setEditingEntry] = useState<HybridJournalEntry | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const userName = useMemo(() => {
    // Get or create a consistent username for this browser
    let storedUserName = localStorage.getItem('moodweave-username');
    if (!storedUserName) {
      storedUserName = `User${Math.floor(Math.random() * 1000)}`;
      localStorage.setItem('moodweave-username', storedUserName);
    }
    return storedUserName;
  }, []);

  useEffect(() => {
    loadJournalEntries();
  }, []);

  const loadJournalEntries = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Loading journal entries for user:', userName);
      
      // Initialize hybrid journal service
      const dbAvailable = await hybridJournalService.initializeApi();
      setDbConnected(dbAvailable);
      console.log('📡 Database available:', dbAvailable);
      
      // Load journal entries
      const journalEntries = await hybridJournalService.getJournalEntries(userName);
      console.log('📝 Loaded', journalEntries.length, 'journal entries');
      setEntries(journalEntries);
      
      console.log('✅ Journal entries loaded successfully');
    } catch (error) {
      console.error('❌ Failed to load journal entries:', error);
      toast({
        title: "Failed to load journal",
        description: "Please try refreshing the page"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveEntry = async () => {
    if (!title.trim() || !content.trim()) {
      toast({
        title: "Missing information",
        description: "Please enter both title and content"
      });
      return;
    }

    setIsSaving(true);
    
    try {
      const tagArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      console.log('💾 Saving entry for user:', userName);
      console.log('📝 Title:', title.trim());
      console.log('🏷️ Tags:', tagArray);
      
      let savedEntry: HybridJournalEntry;
      
      if (editingEntry) {
        // Update existing entry
        console.log('✏️ Updating existing entry:', editingEntry.id);
        savedEntry = await hybridJournalService.updateJournalEntry(
          editingEntry.id,
          title.trim(),
          content.trim(),
          tagArray,
          true // isPrivate
        );
        
        // Update in local state
        setEntries(prev => prev.map(entry => 
          entry.id === editingEntry.id ? savedEntry : entry
        ));
        
        toast({
          title: "Entry updated!",
          description: `Updated "${savedEntry.title}" ${dbConnected ? '(Database)' : '(Local)'}`
        });
      } else {
        // Create new entry
        console.log('➕ Creating new entry...');
        savedEntry = await hybridJournalService.createJournalEntry(
          userName,
          title.trim(),
          content.trim(),
          tagArray,
          true // isPrivate
        );
        
        console.log('✅ Entry created with ID:', savedEntry.id);
        
        // Add to local state
        setEntries(prev => [savedEntry, ...prev]);
        
        toast({
          title: "Entry saved!",
          description: `Created "${savedEntry.title}" ${dbConnected ? '(Database)' : '(Local)'}`
        });
      }

      // Clear form
      setTitle("");
      setContent("");
      setTags("");
      setEditingEntry(null);
      setShowCreateForm(false);
      
    } catch (error) {
      console.error('Failed to save journal entry:', error);
      toast({
        title: "Failed to save entry",
        description: "Please try again"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const deleteEntry = async (id: string) => {
    try {
      await hybridJournalService.deleteJournalEntry(id);
      
      // Remove from local state
      setEntries(prev => prev.filter(entry => entry.id !== id));
      
      toast({
        title: "Entry deleted",
        description: `Entry removed ${dbConnected ? '(Database)' : '(Local)'}`
      });
    } catch (error) {
      console.error('Failed to delete journal entry:', error);
      toast({
        title: "Failed to delete entry",
        description: "Please try again"
      });
    }
  };

  const editEntry = (entry: HybridJournalEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setTags(entry.tags?.join(', ') || '');
    setShowCreateForm(true);
  };

  const shareEntry = (entry: HybridJournalEntry) => {
    // Dispatch event for social feed
    window.dispatchEvent(new CustomEvent("emoti:add-story", { 
      detail: { 
        emotion: entry.emotion || 'neutral', 
        text: `${entry.title}: ${entry.content}` 
      } 
    }));
    
    toast({
      title: "Entry shared!",
      description: "Your journal entry has been added to the social feed"
    });
  };

  const searchEntries = async () => {
    if (!searchQuery.trim()) {
      loadJournalEntries();
      return;
    }

    try {
      const searchResults = await hybridJournalService.searchJournalEntries(
        userName,
        searchQuery.trim()
      );
      setEntries(searchResults);
    } catch (error) {
      console.error('Failed to search journal entries:', error);
      toast({
        title: "Search failed",
        description: "Please try again"
      });
    }
  };

  const filteredEntries = entries.filter(entry =>
    !searchQuery || 
    entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section id="journal" className="container mx-auto py-16 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            <BookOpen className="w-6 h-6" />
            Emotion Journal
            <Badge variant={dbConnected ? "default" : "secondary"} className="text-xs">
              {dbConnected ? (
                <>
                  <Database className="w-3 h-3 mr-1" />
                  Database Connected
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 mr-1" />
                  Offline Mode
                </>
              )}
            </Badge>
          </h2>
          <p className="text-muted-foreground text-sm">
            {dbConnected 
              ? 'Your journal entries are saved to the database with emotion detection.'
              : 'Your journal entries are saved locally with emotion detection.'
            }
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchEntries()}
              className="pl-10 w-64"
            />
          </div>
          <Button onClick={() => setShowCreateForm(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New Entry
          </Button>
        </div>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {editingEntry ? 'Edit Journal Entry' : 'New Journal Entry'}
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingEntry(null);
                  setTitle("");
                  setContent("");
                  setTags("");
                }}
              >
                ×
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                placeholder="What's on your mind today?"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Content</label>
              <Textarea
                placeholder="Write about your feelings, thoughts, and experiences..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={6}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Tags (Optional)</label>
              <Input
                placeholder="work, family, health (comma separated)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={saveEntry} disabled={isSaving} className="flex-1">
                {isSaving ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </div>
                ) : (
                  <>
                    <BookOpen className="w-4 h-4 mr-2" />
                    {editingEntry ? 'Update Entry' : 'Save Entry'}
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingEntry(null);
                  setTitle("");
                  setContent("");
                  setTags("");
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {isLoading && (
        <Card className="glass-card">
          <CardContent className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Loading journal entries...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Journal Entries */}
      {!isLoading && (
        <div className="grid sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredEntries.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <BookOpen className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No journal entries yet</h3>
                <p className="text-muted-foreground mb-4">
                  Start writing about your emotions and experiences
                </p>
                <Button onClick={() => setShowCreateForm(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Entry
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredEntries.map((entry) => (
              <Card key={entry.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2 line-clamp-2">
                        {entry.title}
                      </CardTitle>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        {new Date(entry.createdAt).toLocaleDateString()}
                        {entry.emotion && (
                          <>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <span>{emotionEmojis[entry.emotion] || '😐'}</span>
                              <span className="capitalize">{entry.emotion}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => editEntry(entry)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => shareEntry(entry)}
                        className="h-8 w-8 p-0"
                      >
                        <Share className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteEntry(entry.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-4 mb-4">
                    {entry.content}
                  </p>
                  
                  {/* Tags */}
                  {entry.tags && entry.tags.length > 0 && (
                    <div className="flex items-center gap-2 mb-3">
                      <Tag className="w-4 h-4 text-muted-foreground" />
                      <div className="flex flex-wrap gap-1">
                        {entry.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Emotion Analysis */}
                  {entry.emotion && entry.confidence && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Sparkles className="w-3 h-3" />
                      <span>
                        Emotion detected: {entry.emotion} ({Math.round(entry.confidence * 100)}% confidence)
                      </span>
                    </div>
                  )}

                  {/* Privacy Indicator */}
                  <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                    <Lock className="w-3 h-3" />
                    <span>Private entry</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </section>
  );
};

export default EmotionJournal;
