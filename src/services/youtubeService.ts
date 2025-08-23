export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  duration?: string;
  viewCount?: string;
}

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Mood-based search queries for better video matching
const getMoodSearchQueries = (emotion: string): string[] => {
  const moodQueries: Record<string, string[]> = {
    happy: [
      'uplifting music happy songs',
      'feel good motivational videos',
      'positive vibes happy moments',
      'cheerful upbeat music'
    ],
    sad: [
      'comforting music sad songs',
      'healing emotional support',
      'peaceful calming videos',
      'therapeutic relaxing music'
    ],
    angry: [
      'calming meditation music',
      'anger management techniques',
      'peaceful nature sounds',
      'stress relief relaxation'
    ],
    anxious: [
      'anxiety relief meditation',
      'calming breathing exercises',
      'peaceful nature videos',
      'stress reduction techniques'
    ],
    excited: [
      'energetic upbeat music',
      'motivational pump up videos',
      'high energy dance music',
      'celebration party songs'
    ],
    calm: [
      'peaceful meditation music',
      'nature sounds relaxation',
      'ambient calming videos',
      'zen mindfulness music'
    ],
    love: [
      'romantic love songs',
      'beautiful love stories',
      'heartwarming moments',
      'romantic acoustic music'
    ],
    grateful: [
      'gratitude meditation',
      'thankful inspirational videos',
      'appreciation mindfulness',
      'positive affirmations'
    ],
    confused: [
      'clarity meditation music',
      'mindfulness for confusion',
      'peaceful thinking music',
      'mental clarity videos'
    ],
    proud: [
      'achievement celebration music',
      'success motivational videos',
      'accomplishment songs',
      'victory celebration music'
    ],
    // Default fallback
    neutral: [
      'relaxing background music',
      'peaceful instrumental music',
      'calm ambient sounds',
      'gentle meditation music'
    ]
  };

  return moodQueries[emotion.toLowerCase()] || moodQueries.neutral;
};

export const getEmotionVideos = async (emotion: string): Promise<YouTubeVideo[]> => {
  if (!YOUTUBE_API_KEY) {
    console.warn('YouTube API key not found');
    return [];
  }

  try {
    console.log(`🎥 Fetching YouTube videos for emotion: ${emotion}`);
    
    const searchQueries = getMoodSearchQueries(emotion);
    const randomQuery = searchQueries[Math.floor(Math.random() * searchQueries.length)];
    
    const searchParams = new URLSearchParams({
      part: 'snippet',
      q: randomQuery,
      type: 'video',
      maxResults: '6',
      order: 'relevance',
      videoDuration: 'medium', // 4-20 minutes
      videoDefinition: 'high',
      key: YOUTUBE_API_KEY,
      safeSearch: 'strict'
    });

    const searchResponse = await fetch(`${YOUTUBE_API_BASE}/search?${searchParams}`);
    
    if (!searchResponse.ok) {
      throw new Error(`YouTube API error: ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    
    if (!searchData.items || searchData.items.length === 0) {
      console.log('No videos found for query:', randomQuery);
      return [];
    }

    // Get video IDs for additional details
    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');
    
    // Fetch additional video details
    const detailsParams = new URLSearchParams({
      part: 'contentDetails,statistics',
      id: videoIds,
      key: YOUTUBE_API_KEY
    });

    const detailsResponse = await fetch(`${YOUTUBE_API_BASE}/videos?${detailsParams}`);
    const detailsData = detailsResponse.ok ? await detailsResponse.json() : null;

    const videos: YouTubeVideo[] = searchData.items.map((item: any, index: number) => {
      const details = detailsData?.items?.[index];
      
      return {
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default.url,
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        duration: details?.contentDetails?.duration,
        viewCount: details?.statistics?.viewCount
      };
    });

    console.log(`✅ Found ${videos.length} videos for emotion: ${emotion}`);
    return videos;

  } catch (error) {
    console.error('Error fetching YouTube videos:', error);
    return [];
  }
};

// Helper function to format duration from ISO 8601 to readable format
export const formatDuration = (duration?: string): string => {
  if (!duration) return '';
  
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
  if (!match) return '';
  
  const hours = match[1] ? parseInt(match[1]) : 0;
  const minutes = match[2] ? parseInt(match[2]) : 0;
  const seconds = match[3] ? parseInt(match[3]) : 0;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  } else {
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
};

// Helper function to format view count
export const formatViewCount = (viewCount?: string): string => {
  if (!viewCount) return '';
  
  const count = parseInt(viewCount);
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M views`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K views`;
  } else {
    return `${count} views`;
  }
};