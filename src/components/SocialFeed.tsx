import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Heart, MessageCircle, Database, WifiOff, Trash2 } from "lucide-react";
import { hybridStoriesService, type HybridStory } from "@/services/hybridStoriesService";

type Emotion = "happy" | "sad" | "angry" | "fear" | "surprise" | "love" | "calm" | "neutral";

const EMOTIONS: Emotion[] = ["happy", "sad", "angry", "fear", "surprise", "love", "calm", "neutral"];

const SocialFeed = () => {
  const [emotion, setEmotion] = useState<Emotion>("neutral");
  const [text, setText] = useState("");
  const [stories, setStories] = useState<HybridStory[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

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
    loadStories();
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ emotion: Emotion; text: string }>;
      addStory(ce.detail.emotion, ce.detail.text);
    };
    window.addEventListener("emoti:add-story", handler as EventListener);
    return () => window.removeEventListener("emoti:add-story", handler as EventListener);
  }, []);

  const loadStories = async () => {
    try {
      setIsLoading(true);
      
      // Initialize hybrid stories service
      const dbAvailable = await hybridStoriesService.initializeApi();
      setDbConnected(dbAvailable);
      
      // Load stories
      const storiesData = await hybridStoriesService.getStories();
      setStories(storiesData);
      
      // Load user's liked stories
      const likedStoriesData = await hybridStoriesService.getUserLikedStories(userName);
      setLikedIds(likedStoriesData);
      
    } catch (error) {
      console.error('Failed to load stories:', error);
      toast({
        title: "Failed to load stories",
        description: "Please try refreshing the page"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addStory = async (emo: Emotion, t: string) => {
    const trimmedText = t.trim();
    if (!trimmedText) {
      return; // Don't create empty stories
    }
    
    setIsPosting(true);
    
    try {
      const newStory = await hybridStoriesService.createStory(userName, emo, trimmedText);
      setStories(prev => [newStory, ...prev]);
      setText("");
      
      toast({
        title: "Story posted!",
        description: `Your ${emo} story has been shared ${dbConnected ? '(Database)' : '(Local)'}`
      });
    } catch (error) {
      console.error('Failed to create story:', error);
      toast({
        title: "Failed to post story",
        description: "Please try again"
      });
    } finally {
      setIsPosting(false);
    }
  };

  const spotlight = useMemo(() => [...stories].sort((a, b) => b.likes - a.likes).slice(0, 3), [stories]);

  const like = async (id: string) => {
    if (likedIds.includes(id)) return;
    
    try {
      const updatedStory = await hybridStoriesService.likeStory(id, userName);
      setStories(prev => prev.map(s => (s.id === id ? updatedStory : s)));
      setLikedIds(prev => [...prev, id]);
      
      toast({
        title: "Story liked!",
        description: `You liked this ${updatedStory.emotion} story`
      });
    } catch (error) {
      console.error('Failed to like story:', error);
      toast({
        title: "Failed to like story",
        description: "Please try again"
      });
    }
  };

  const comment = async (id: string, input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;
    
    try {
      const newComment = await hybridStoriesService.addComment(id, userName, trimmed);
      setStories(prev => prev.map(s => 
        s.id === id 
          ? { ...s, comments: [...s.comments, newComment] }
          : s
      ));
      
      toast({
        title: "Comment added!",
        description: "Your comment has been posted"
      });
    } catch (error) {
      console.error('Failed to add comment:', error);
      toast({
        title: "Failed to add comment",
        description: "Please try again"
      });
    }
  };

  const deleteStory = async (id: string) => {
    try {
      await hybridStoriesService.deleteStory(id, userName);
      setStories(prev => prev.filter(s => s.id !== id));
      
      toast({
        title: "Story deleted!",
        description: "Your story has been removed"
      });
    } catch (error) {
      console.error('Failed to delete story:', error);
      toast({
        title: "Failed to delete story",
        description: error instanceof Error ? error.message : "Please try again"
      });
    }
  };

  return (
    <section id="stories" className="container mx-auto py-16 space-y-8">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-semibold font-display">Mood Spotlight</h2>
            <p className="text-muted-foreground text-sm">Highly liked stories rise to the top.</p>
          </div>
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
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Loading stories...</span>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {spotlight.map((s) => (
            <Card key={s.id} className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="capitalize">{s.emotion}</Badge>
                    <span className="text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleString()}</span>
                  </div>
                  {s.userName === userName && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteStory(s.id)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p>{s.text}</p>
              </CardContent>
              <CardFooter className="flex items-center gap-4">
                <Button
                  variant="secondary"
                  onClick={() => like(s.id)}
                  className={likedIds.includes(s.id) ? "text-destructive" : undefined}
                >
                  <Heart className="mr-2" fill={likedIds.includes(s.id) ? "currentColor" : "none"} />
                  {s.likes}
                </Button>
                <div className="text-sm text-muted-foreground">{s.comments.length} comments</div>
              </CardFooter>
            </Card>
          ))}
          {spotlight.length === 0 && (
            <div className="rounded-md border p-6 text-sm text-muted-foreground">No stories yet. Be the first!</div>
          )}
          </div>
        )}
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Share your emotion story</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid sm:grid-cols-[200px_1fr] gap-3">
            <Select value={emotion} onValueChange={(v) => setEmotion(v as Emotion)}>
              <SelectTrigger><SelectValue placeholder="Emotion" /></SelectTrigger>
              <SelectContent>
                {EMOTIONS.map((e) => (
                  <SelectItem key={e} value={e} className="capitalize">{e}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea placeholder="Tell your story..." value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <Button 
            variant="hero" 
            onClick={() => addStory(emotion, text)}
            disabled={!text.trim() || isPosting}
          >
            {isPosting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Posting...
              </div>
            ) : (
              'Post'
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stories.map((s) => (
          <Card key={s.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="capitalize">{s.emotion}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleString()}</span>
                </div>
                {s.userName === userName && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteStory(s.id)}
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>{s.text}</p>
            </CardContent>
            <CardFooter className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => like(s.id)}
                className={likedIds.includes(s.id) ? "text-destructive" : undefined}
              >
                <Heart className="mr-1 h-4 w-4" fill={likedIds.includes(s.id) ? "currentColor" : "none"} />
                Like {s.likes}
              </Button>
              <StoryCommentBox onSubmit={(t) => comment(s.id, t)} />
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );
};

const StoryCommentBox = ({ onSubmit }: { onSubmit: (text: string) => void }) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  return (
    <div className="flex items-center gap-2">
      {open ? (
        <>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} className="h-10 min-h-10" />
          <Button size="sm" onClick={() => { onSubmit(text); setText(""); setOpen(false); }}>
            <MessageCircle className="mr-1 h-4 w-4" /> Send
          </Button>
        </>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
          <MessageCircle className="mr-1 h-4 w-4" /> Comment
        </Button>
      )}
    </div>
  );
};

export default SocialFeed;
