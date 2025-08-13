import { databaseService, type DbMoodEntry, type DbDailyMoodSummary } from './databaseService';
import { detectEmotion } from './emotionService';

export interface MoodEntry {
  id: string;
  userName: string;
  emotion: string;
  confidence: number;
  messageText?: string;
  source: 'chat' | 'detector' | 'manual';
  createdAt: string;
}

export interface DailyMoodSummary {
  userName: string;
  date: string;
  dominantEmotion: string;
  emotionCounts: Record<string, number>;
  totalEntries: number;
  averageConfidence: number;
  moodScore: number; // -1 (very negative) to 1 (very positive)
  moodLabel: string; // Human-readable mood description
}

export interface WeeklyMoodTrend {
  days: DailyMoodSummary[];
  overallTrend: 'improving' | 'declining' | 'stable';
  averageMoodScore: number;
  mostFrequentEmotion: string;
}

export interface EmotionInsights {
  topEmotions: Array<{ emotion: string; count: number; percentage: number }>;
  emotionDiversity: number; // 0-1 scale, higher = more diverse emotions
  positivityRatio: number; // positive emotions / total emotions
  consistencyScore: number; // how consistent emotions are day-to-day
}

class MoodAnalyticsService {
  // Convert database types to frontend types
  private dbMoodEntryToMoodEntry(dbEntry: DbMoodEntry): MoodEntry {
    return {
      id: dbEntry.id,
      userName: dbEntry.user_name,
      emotion: dbEntry.emotion,
      confidence: dbEntry.confidence,
      messageText: dbEntry.message_text || undefined,
      source: dbEntry.source as 'chat' | 'detector' | 'manual',
      createdAt: dbEntry.created_at
    };
  }

  private dbDailySummaryToDailySummary(dbSummary: DbDailyMoodSummary): DailyMoodSummary {
    const moodLabel = this.getMoodLabel(dbSummary.mood_score);
    
    return {
      userName: dbSummary.user_name,
      date: dbSummary.date,
      dominantEmotion: dbSummary.dominant_emotion,
      emotionCounts: dbSummary.emotion_counts,
      totalEntries: dbSummary.total_entries,
      averageConfidence: dbSummary.average_confidence,
      moodScore: dbSummary.mood_score,
      moodLabel
    };
  }

  private getMoodLabel(score: number): string {
    if (score >= 0.6) return 'Very Positive';
    if (score >= 0.3) return 'Positive';
    if (score >= 0.1) return 'Slightly Positive';
    if (score >= -0.1) return 'Neutral';
    if (score >= -0.3) return 'Slightly Negative';
    if (score >= -0.6) return 'Negative';
    return 'Very Negative';
  }

  // Track emotion from text input
  async trackEmotionFromText(userName: string, text: string, source: 'chat' | 'detector' = 'detector'): Promise<MoodEntry> {
    try {
      // Detect emotion using our emotion service
      const emotionResult = await detectEmotion(text);
      
      // Only track if confidence is above threshold
      if (emotionResult.confidence < 0.5) {
        throw new Error('Emotion confidence too low to track');
      }

      const moodEntry = {
        id: Math.random().toString(36).slice(2),
        user_name: userName,
        emotion: emotionResult.emotion,
        confidence: emotionResult.confidence,
        message_text: text,
        source
      };

      const dbEntry = await databaseService.createMoodEntry(moodEntry);
      return this.dbMoodEntryToMoodEntry(dbEntry);
    } catch (error) {
      console.error('Error tracking emotion from text:', error);
      throw error;
    }
  }

  // Manually track emotion (for user-selected emotions)
  async trackManualEmotion(userName: string, emotion: string, text?: string): Promise<MoodEntry> {
    try {
      const moodEntry = {
        id: Math.random().toString(36).slice(2),
        user_name: userName,
        emotion,
        confidence: 1.0, // Manual entries have 100% confidence
        message_text: text,
        source: 'manual' as const
      };

      const dbEntry = await databaseService.createMoodEntry(moodEntry);
      return this.dbMoodEntryToMoodEntry(dbEntry);
    } catch (error) {
      console.error('Error tracking manual emotion:', error);
      throw error;
    }
  }

  // Get recent mood entries
  async getMoodEntries(userName: string, days: number = 7): Promise<MoodEntry[]> {
    try {
      const dbEntries = await databaseService.getMoodEntries(userName, days);
      return dbEntries.map(entry => this.dbMoodEntryToMoodEntry(entry));
    } catch (error) {
      console.error('Error fetching mood entries:', error);
      throw error;
    }
  }

  // Get or generate daily mood summary
  async getDailyMoodSummary(userName: string, date?: string): Promise<DailyMoodSummary | null> {
    try {
      const targetDate = date || new Date().toISOString().split('T')[0];
      
      // Try to get existing summary
      let dbSummary = await databaseService.getDailyMoodSummary(userName, targetDate);
      
      // If no summary exists, try to generate one
      if (!dbSummary) {
        try {
          dbSummary = await databaseService.generateDailyMoodSummary(userName, targetDate);
        } catch (error) {
          // No mood entries for this date
          return null;
        }
      }

      return this.dbDailySummaryToDailySummary(dbSummary);
    } catch (error) {
      console.error('Error getting daily mood summary:', error);
      throw error;
    }
  }

  // Get weekly mood trend
  async getWeeklyMoodTrend(userName: string): Promise<WeeklyMoodTrend> {
    try {
      const dbSummaries = await databaseService.getWeeklyMoodTrend(userName);
      const days = dbSummaries.map(summary => this.dbDailySummaryToDailySummary(summary));
      
      // Calculate overall trend
      const moodScores = days.map(day => day.moodScore);
      const averageMoodScore = moodScores.reduce((sum, score) => sum + score, 0) / moodScores.length;
      
      let overallTrend: 'improving' | 'declining' | 'stable' = 'stable';
      if (moodScores.length >= 2) {
        const firstHalf = moodScores.slice(0, Math.ceil(moodScores.length / 2));
        const secondHalf = moodScores.slice(Math.floor(moodScores.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, score) => sum + score, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, score) => sum + score, 0) / secondHalf.length;
        
        if (secondAvg > firstAvg + 0.1) overallTrend = 'improving';
        else if (secondAvg < firstAvg - 0.1) overallTrend = 'declining';
      }

      // Find most frequent emotion
      const allEmotionCounts: Record<string, number> = {};
      days.forEach(day => {
        Object.keys(day.emotionCounts).forEach(emotion => {
          allEmotionCounts[emotion] = (allEmotionCounts[emotion] || 0) + day.emotionCounts[emotion];
        });
      });
      
      const mostFrequentEmotion = Object.keys(allEmotionCounts).reduce((a, b) => 
        allEmotionCounts[a] > allEmotionCounts[b] ? a : b, 'neutral'
      );

      return {
        days,
        overallTrend,
        averageMoodScore,
        mostFrequentEmotion
      };
    } catch (error) {
      console.error('Error getting weekly mood trend:', error);
      throw error;
    }
  }

  // Get emotion insights and analytics
  async getEmotionInsights(userName: string, days: number = 30): Promise<EmotionInsights> {
    try {
      const emotionStats = await databaseService.getEmotionStats(userName, days);
      const totalCount = Object.values(emotionStats).reduce((sum, count) => sum + count, 0);
      
      if (totalCount === 0) {
        return {
          topEmotions: [],
          emotionDiversity: 0,
          positivityRatio: 0,
          consistencyScore: 0
        };
      }

      // Calculate top emotions with percentages
      const topEmotions = Object.keys(emotionStats)
        .map(emotion => ({
          emotion,
          count: emotionStats[emotion],
          percentage: (emotionStats[emotion] / totalCount) * 100
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Calculate emotion diversity (Shannon diversity index)
      const emotionDiversity = this.calculateShannonDiversity(emotionStats);

      // Calculate positivity ratio
      const positiveEmotions = ['happy', 'excited', 'grateful', 'love', 'calm'];
      const positiveCount = positiveEmotions.reduce((sum, emotion) => 
        sum + (emotionStats[emotion] || 0), 0
      );
      const positivityRatio = positiveCount / totalCount;

      // Calculate consistency score (placeholder - would need daily data)
      const consistencyScore = 0.5; // TODO: Implement based on day-to-day variation

      return {
        topEmotions,
        emotionDiversity,
        positivityRatio,
        consistencyScore
      };
    } catch (error) {
      console.error('Error getting emotion insights:', error);
      throw error;
    }
  }

  // Calculate Shannon diversity index for emotions
  private calculateShannonDiversity(emotionCounts: Record<string, number>): number {
    const total = Object.values(emotionCounts).reduce((sum, count) => sum + count, 0);
    if (total === 0) return 0;

    let diversity = 0;
    Object.values(emotionCounts).forEach(count => {
      if (count > 0) {
        const proportion = count / total;
        diversity -= proportion * Math.log2(proportion);
      }
    });

    // Normalize to 0-1 scale (max diversity for 10 emotions is ~3.32)
    return Math.min(1, diversity / 3.32);
  }

  // Get mood recommendations based on recent patterns
  async getMoodRecommendations(userName: string): Promise<string[]> {
    try {
      const weeklyTrend = await this.getWeeklyMoodTrend(userName);
      const insights = await this.getEmotionInsights(userName, 7);
      
      const recommendations: string[] = [];

      // Trend-based recommendations
      if (weeklyTrend.overallTrend === 'declining') {
        recommendations.push("Your mood has been declining lately. Consider talking to someone you trust or engaging in activities you enjoy.");
      } else if (weeklyTrend.overallTrend === 'improving') {
        recommendations.push("Great job! Your mood has been improving. Keep up the positive habits you've been practicing.");
      }

      // Positivity-based recommendations
      if (insights.positivityRatio < 0.3) {
        recommendations.push("Try incorporating more positive activities into your day, like gratitude journaling or spending time in nature.");
      }

      // Diversity-based recommendations
      if (insights.emotionDiversity < 0.3) {
        recommendations.push("Consider exploring new activities or experiences to broaden your emotional range.");
      }

      // Dominant emotion recommendations
      if (weeklyTrend.mostFrequentEmotion === 'sad') {
        recommendations.push("You've been feeling sad frequently. Remember that it's okay to feel this way, and consider reaching out for support.");
      } else if (weeklyTrend.mostFrequentEmotion === 'angry') {
        recommendations.push("You've experienced anger often lately. Try stress-reduction techniques like deep breathing or physical exercise.");
      }

      return recommendations.length > 0 ? recommendations : [
        "Keep tracking your emotions to build better self-awareness and emotional intelligence."
      ];
    } catch (error) {
      console.error('Error getting mood recommendations:', error);
      return ["Continue using MoodWeave to track and understand your emotions better."];
    }
  }
}

export const moodAnalyticsService = new MoodAnalyticsService();