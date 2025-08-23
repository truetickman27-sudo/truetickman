import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { 
  appwriteStoriesService, 
  type Story, 
  type StoryStats 
} from '../services/appwriteStoriesService';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Heart, 
  Eye, 
  TrendingUp, 
  Globe,
  Edit,
  Trash2,
  Save,
  X,
  Star,
  Clock
} from 'lucide-react';

const AppwriteStories: React.FC = () => {
  const [stories, setStories] = useState<Story[]>([]);
  const [stats, setStats] = useState<StoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [viewMode, setViewMode] = useState<'published' | 'trending' | 'recent' | 'my'>('published');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    summary: '',
    emotion: '',
    genre: '',
    tags: '',
    isPublished: false,
    userName: `Author${Math.floor(Math.random() * 1000)}`
  });

  const emotions = [
    'happy', 'sad', 'excited', 'mysterious', 'romantic', 'adventurous', 
    'scary', 'peaceful', 'dramatic', 'hopeful', 'nostalgic', 'inspiring'
  ];

  const genres = [
    'fiction', 'romance', 'mystery', 'adventure', 'fantasy', 'sci-fi',
    'horror', 'drama', 'comedy', 'thriller', 'biography', 'poetry'
  ];

  useEffect(() => {
    loadStories();
    loadStats();
  }, [viewMode]);

  const loadStories = async () => {
    setIsLoading(true);
    try {
      let fetchedStories: Story[] = [];
      
      switch (viewMode) {
        case 'published':
          fetchedStories = await appwriteStoriesService.getPublishedStories();
          break;
        case 'trending':
          fetchedStories = await appwriteStoriesService.getTrendingStories();
          break;
        case 'recent':
          fetchedStories = await appwriteStoriesService.getRecentStories();
          break;
        case 'my':
          fetchedStories = await appwriteStoriesService.getUserStories();
          break;
      }
      
      setStories(fetchedStories);
    } catch (error) {
      console.error('Failed to load stories:', error);
      toast({
        title: "Failed to load stories",
        description: "Please try again later",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const storyStats = await appwriteStoriesService.getStoryStats();
      setStats(storyStats);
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
      const storyData = {
        ...formData,
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean)
      };

      if (editingStory) {
        // Update existing story
        await appwriteStoriesService.updateStory(editingStory.$id!, storyData);
        toast({
          title: "Story updated!",
          description: "Your story has been updated successfully"
        });
      } else {
        // Create new story
        await appwriteStoriesService.createStory(storyData);
        toast({
          title: "Story saved!",
          description: "Your story has been saved to Appwrite"
        });
      }

      // Reset form and reload
      setFormData({
        title: '',
        content: '',
        summary: '',
        emotion: '',
        genre: '',
        tags: '',
        isPublished: false,
        userName: formData.userName
      });
      setShowCreateForm(false);
      setEditingStory(null);
      await loadStories();
      await loadStats();

    } catch (error) {
      console.error('Failed to save story:', error);
      toast({
        title: "Failed to save story",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (story: Story) => {
    setEditingStory(story);
    setFormData({
      title: story.title,
      content: story.content,
      summary: story.summary,
      emotion: story.emotion,
      genre: story.genre,
      tags: story.tags.join(', '),
      isPublished: story.isPublished,
      userName: story.userName
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (storyId: string) => {
    if (!confirm('Are you sure you want to delete this story?')) return;

    setIsLoading(true);
    try {
      await appwriteStoriesService.deleteStory(storyId);
      toast({
        title: "Story deleted",
        description: "Story has been removed"
      });
      await loadStories();
      await loadStats();
    } catch (error) {
      console.error('Failed to delete story:', error);
      toast({
        title: "Failed to delete story",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLike = async (storyId: string) => {
    try {
      await appwriteStoriesService.likeStory(storyId);
      toast({
        title: "Story liked!",
        description: "Thanks for showing your appreciation"
      });
      await loadStories();
    } catch (error) {
      console.error('Failed to like story:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      loadStories();
      return;
    }

    setIsLoading(true);
    try {
      const results = await appwriteStoriesService.searchStories(searchTerm);
      setStories(results);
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

  const filterByGenre = async (genre: string) => {
    if (genre === selectedGenre) {
      setSelectedGenre('');
      loadStories();
      return;
    }

    setSelectedGenre(genre);
    setIsLoading(true);
    try {
      const results = await appwriteStoriesService.getStoriesByGenre(genre);
      setStories(results);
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
            <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-purple-500" />
            <span>Appwrite Stories</span>
            <Badge variant="secondary" className="bg-purple-100 text-purple-700 text-xs sm:text-sm">
              📱 Cloud Library
            </Badge>
          </h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">
            Share your creative stories with the world, powered by Appwrite
          </p>
        </div>
        <Button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          Write Story
        </Button>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalStories}</p>
                  <p className="text-sm text-gray-600">Total Stories</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.publishedStories}</p>
                  <p className="text-sm text-gray-600">Published</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalViews}</p>
                  <p className="text-sm text-gray-600">Total Views</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalLikes}</p>
                  <p className="text-sm text-gray-600">Total Likes</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* View Mode Tabs */}
      <div className="flex gap-2 border-b">
        {[
          { key: 'published', label: 'Published', icon: Globe },
          { key: 'trending', label: 'Trending', icon: TrendingUp },
          { key: 'recent', label: 'Recent', icon: Clock },
          { key: 'my', label: 'My Stories', icon: Star }
        ].map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={viewMode === key ? "default" : "ghost"}
            onClick={() => setViewMode(key as any)}
            className="flex items-center gap-2"
          >
            <Icon className="w-4 h-4" />
            {label}
          </Button>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex gap-2">
          <Input
            placeholder="Search stories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
          />
          <Button onClick={handleSearch} variant="outline">
            <Search className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {genres.map(genre => (
            <Button
              key={genre}
              variant={selectedGenre === genre ? "default" : "outline"}
              size="sm"
              onClick={() => filterByGenre(genre)}
              className="capitalize"
            >
              {genre}
            </Button>
          ))}
        </div>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{editingStory ? 'Edit Story' : 'Write New Story'}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingStory(null);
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
                    placeholder="Enter story title..."
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Genre</label>
                  <select
                    value={formData.genre}
                    onChange={(e) => setFormData(prev => ({ ...prev, genre: e.target.value }))}
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select genre...</option>
                    {genres.map(genre => (
                      <option key={genre} value={genre} className="capitalize">
                        {genre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Summary</label>
                <Textarea
                  value={formData.summary}
                  onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                  placeholder="Brief summary of your story..."
                  rows={2}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Story Content</label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Write your story here..."
                  rows={10}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Emotion</label>
                  <select
                    value={formData.emotion}
                    onChange={(e) => setFormData(prev => ({ ...prev, emotion: e.target.value }))}
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select emotion...</option>
                    {emotions.map(emotion => (
                      <option key={emotion} value={emotion} className="capitalize">
                        {emotion}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Tags (comma separated)</label>
                  <Input
                    value={formData.tags}
                    onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="love, adventure, mystery"
                  />
                </div>
                
                <div className="flex items-center space-x-2 pt-6">
                  <input
                    type="checkbox"
                    id="isPublished"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData(prev => ({ ...prev, isPublished: e.target.checked }))}
                  />
                  <label htmlFor="isPublished" className="text-sm font-medium flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    Publish publicly
                  </label>
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={isLoading} className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {editingStory ? 'Update Story' : 'Save Story'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingStory(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Stories List */}
      <div className="space-y-4">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span className="ml-2">Loading stories...</span>
          </div>
        )}

        {!isLoading && stories.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No stories found</h3>
              <p className="text-gray-500 mb-4">
                {viewMode === 'my' ? 'Start writing your first story!' : 'No stories match your current filter.'}
              </p>
              <Button onClick={() => setShowCreateForm(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Write Story
              </Button>
            </CardContent>
          </Card>
        )}

        {stories.map((story) => (
          <Card key={story.$id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-xl mb-2">{story.title}</CardTitle>
                  <p className="text-gray-600 mb-3">{story.summary}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="capitalize">
                      {story.genre}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {story.emotion}
                    </Badge>
                    {story.isPublished && (
                      <Badge variant="secondary" className="bg-green-100 text-green-700">
                        <Globe className="w-3 h-3 mr-1" />
                        Published
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(story)}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(story.$id!)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 mb-4 line-clamp-3">{story.content}</p>
              
              {story.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-4">
                  {story.tags.map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span>By {story.userName}</span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {story.views || 0}
                  </span>
                  <span>{new Date(story.createdAt).toLocaleDateString()}</span>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleLike(story.$id!)}
                  className="flex items-center gap-1"
                >
                  <Heart className="w-3 h-3" />
                  {story.likes || 0}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

    </div>
  );
};

export default AppwriteStories;