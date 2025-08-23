import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { 
  appwriteJournalService, 
  type JournalEntry, 
  type JournalStats 
} from '../services/appwriteJournalService';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Heart, 
  TrendingUp, 
  Calendar,
  Globe,
  Lock,
  Edit,
  Trash2,
  Save,
  X
} from 'lucide-react';

const AppwriteJournal: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [stats, setStats] = useState<JournalStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmotion, setSelectedEmotion] = useState<string>('');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    emotion: '',
    mood: 5,
    tags: '',
    isPrivate: true,
    userName: `User${Math.floor(Math.random() * 1000)}`
  });

  const emotions = [
    'happy', 'sad', 'excited', 'calm', 'anxious', 'grateful', 
    'angry', 'peaceful', 'confused', 'hopeful', 'lonely', 'content'
  ];

  useEffect(() => {
    loadEntries();
    loadStats();
  }, []);

  const loadEntries = async () => {
    setIsLoading(true);
    try {
      const fetchedEntries = await appwriteJournalService.getEntries();
      setEntries(fetchedEntries);
    } catch (error) {
      console.error('Failed to load entries:', error);
      toast({
        title: "Failed to load journal entries",
        description: "Please try again later",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const journalStats = await appwriteJournalService.getJournalStats();
      setStats(journalStats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.content.trim()) {
      toast({
        title: "Missing information",
        description: "Please fill in both title and content",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const entryData = {
        ...formData,
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean)
      };

      if (editingEntry) {
        // Update existing entry
        await appwriteJournalService.updateEntry(editingEntry.$id!, entryData);
        toast({
          title: "Entry updated!",
          description: "Your journal entry has been updated successfully"
        });
      } else {
        // Create new entry
        await appwriteJournalService.createEntry(entryData);
        toast({
          title: "Entry saved!",
          description: "Your journal entry has been saved to Appwrite"
        });
      }

      // Reset form and reload
      setFormData({
        title: '',
        content: '',
        emotion: '',
        mood: 5,
        tags: '',
        isPrivate: true,
        userName: formData.userName
      });
      setShowCreateForm(false);
      setEditingEntry(null);
      await loadEntries();
      await loadStats();

    } catch (error) {
      console.error('Failed to save entry:', error);
      toast({
        title: "Failed to save entry",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setFormData({
      title: entry.title,
      content: entry.content,
      emotion: entry.emotion || '',
      mood: entry.mood,
      tags: entry.tags.join(', '),
      isPrivate: entry.isPrivate,
      userName: entry.userName
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;

    setIsLoading(true);
    try {
      await appwriteJournalService.deleteEntry(entryId);
      toast({
        title: "Entry deleted",
        description: "Journal entry has been removed"
      });
      await loadEntries();
      await loadStats();
    } catch (error) {
      console.error('Failed to delete entry:', error);
      toast({
        title: "Failed to delete entry",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      loadEntries();
      return;
    }

    setIsLoading(true);
    try {
      const results = await appwriteJournalService.searchEntries(searchTerm);
      setEntries(results);
    } catch (error) {
      console.error('Search failed:', error);
      toast({
        title: "Search failed",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filterByEmotion = async (emotion: string) => {
    if (emotion === selectedEmotion) {
      setSelectedEmotion('');
      loadEntries();
      return;
    }

    setSelectedEmotion(emotion);
    setIsLoading(true);
    try {
      const results = await appwriteJournalService.getEntriesByEmotion(emotion);
      setEntries(results);
    } catch (error) {
      console.error('Filter failed:', error);
      toast({
        title: "Filter failed",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 flex-wrap">
            <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500" />
            <span>Appwrite Journal</span>
            <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs sm:text-sm">
              📱 Cloud Storage
            </Badge>
          </h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">
            Your thoughts and emotions, securely stored in Appwrite cloud database
          </p>
        </div>
        <Button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          New Entry
        </Button>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalEntries}</p>
                  <p className="text-sm text-gray-600">Total Entries</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.averageMood}/10</p>
                  <p className="text-sm text-gray-600">Average Mood</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.entriesThisWeek}</p>
                  <p className="text-sm text-gray-600">This Week</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.entriesThisMonth}</p>
                  <p className="text-sm text-gray-600">This Month</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex gap-2">
          <Input
            placeholder="Search entries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
          />
          <Button onClick={handleSearch} variant="outline">
            <Search className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {emotions.map(emotion => (
            <Button
              key={emotion}
              variant={selectedEmotion === emotion ? "default" : "outline"}
              size="sm"
              onClick={() => filterByEmotion(emotion)}
              className="capitalize"
            >
              {emotion}
            </Button>
          ))}
        </div>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{editingEntry ? 'Edit Entry' : 'New Journal Entry'}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingEntry(null);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="What's on your mind?"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Emotion</label>
                  <select
                    value={formData.emotion}
                    onChange={(e) => setFormData(prev => ({ ...prev, emotion: e.target.value }))}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="">Select emotion...</option>
                    {emotions.map(emotion => (
                      <option key={emotion} value={emotion} className="capitalize">
                        {emotion}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Content</label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Write your thoughts here..."
                  rows={6}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Mood (1-10)</label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.mood}
                    onChange={(e) => setFormData(prev => ({ ...prev, mood: parseInt(e.target.value) }))}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Tags (comma separated)</label>
                  <Input
                    value={formData.tags}
                    onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="personal, work, family"
                  />
                </div>
                
                <div className="flex items-center space-x-2 pt-6">
                  <input
                    type="checkbox"
                    id="isPrivate"
                    checked={formData.isPrivate}
                    onChange={(e) => setFormData(prev => ({ ...prev, isPrivate: e.target.checked }))}
                  />
                  <label htmlFor="isPrivate" className="text-sm font-medium flex items-center gap-1">
                    {formData.isPrivate ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                    {formData.isPrivate ? 'Private' : 'Public'}
                  </label>
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={isLoading} className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {editingEntry ? 'Update Entry' : 'Save Entry'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingEntry(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Entries List */}
      <div className="space-y-4">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span className="ml-2">Loading entries...</span>
          </div>
        )}

        {!isLoading && entries.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No entries yet</h3>
              <p className="text-gray-500 mb-4">Start writing your first journal entry!</p>
              <Button onClick={() => setShowCreateForm(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Entry
              </Button>
            </CardContent>
          </Card>
        )}

        {entries.map((entry) => (
          <Card key={entry.$id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{entry.title}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {entry.isPrivate ? <Lock className="w-3 h-3 mr-1" /> : <Globe className="w-3 h-3 mr-1" />}
                      {entry.isPrivate ? 'Private' : 'Public'}
                    </Badge>
                    {entry.emotion && (
                      <Badge variant="secondary" className="text-xs capitalize">
                        {entry.emotion}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      Mood: {entry.mood}/10
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(entry)}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(entry.$id!)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 mb-3">{entry.content}</p>
              
              {entry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {entry.tags.map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>By {entry.userName}</span>
                <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

    </div>
  );
};

export default AppwriteJournal;