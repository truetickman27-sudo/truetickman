import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Calendar, 
  BarChart3, 
  Heart, 
  Brain,
  Sparkles,
  Target,
  RefreshCw
} from "lucide-react";
import { 
  moodAnalyticsService, 
  type DailyMoodSummary, 
  type WeeklyMoodTrend, 
  type EmotionInsights 
} from "@/services/moodAnalyticsService";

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

const emotionColors: Record<string, string> = {
  happy: "from-yellow-400 to-amber-500",
  sad: "from-blue-400 to-cyan-500",
  angry: "from-rose-500 to-red-600",
  fear: "from-purple-500 to-indigo-600",
  surprise: "from-fuchsia-500 to-pink-500",
  love: "from-pink-500 to-rose-500",
  calm: "from-teal-400 to-emerald-500",
  excited: "from-orange-400 to-red-500",
  grateful: "from-green-400 to-emerald-500",
  confused: "from-purple-400 to-indigo-500",
  neutral: "from-slate-400 to-slate-600",
};

interface DailyMoodAnalysisProps {
  userName: string;
}

const DailyMoodAnalysis = ({ userName }: DailyMoodAnalysisProps) => {
  const [dailySummary, setDailySummary] = useState<DailyMoodSummary | null>(null);
  const [weeklyTrend, setWeeklyTrend] = useState<WeeklyMoodTrend | null>(null);
  const [insights, setInsights] = useState<EmotionInsights | null>(null);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const anonName = useMemo(() => userName.trim() || `User${Math.floor(Math.random() * 1000)}`, [userName]);

  useEffect(() => {
    loadMoodAnalytics();
  }, [anonName, selectedDate]);

  const loadMoodAnalytics = async () => {
    try {
      setIsLoading(true);
      
      // Initialize database first
      const { initializeDatabase } = await import('@/utils/initDatabase');
      const dbInitialized = await initializeDatabase();
      
      if (!dbInitialized) {
        console.warn('Database not available - showing demo mode');
        setDailySummary(null);
        setWeeklyTrend(null);
        setInsights(null);
        setRecommendations(['Database not available. Try the emotion detector to start tracking your mood!']);
        return;
      }
      
      // Load all analytics data
      const [summary, trend, emotionInsights, recs] = await Promise.all([
        moodAnalyticsService.getDailyMoodSummary(anonName, selectedDate),
        moodAnalyticsService.getWeeklyMoodTrend(anonName),
        moodAnalyticsService.getEmotionInsights(anonName, 30),
        moodAnalyticsService.getMoodRecommendations(anonName)
      ]);

      setDailySummary(summary);
      setWeeklyTrend(trend);
      setInsights(emotionInsights);
      setRecommendations(recs);
    } catch (error) {
      console.error('Failed to load mood analytics:', error);
      setDailySummary(null);
      setWeeklyTrend(null);
      setInsights(null);
      setRecommendations(['Unable to load analytics. The emotion detector still works offline!']);
    } finally {
      setIsLoading(false);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'declining': return <TrendingDown className="w-4 h-4 text-red-500" />;
      default: return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getMoodScoreColor = (score: number) => {
    if (score >= 0.3) return 'text-green-500';
    if (score >= -0.3) return 'text-yellow-500';
    return 'text-red-500';
  };

  if (isLoading) {
    return (
      <Card className="glass-card">
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Loading mood analytics...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <section className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold flex items-center gap-2">
            <Brain className="w-6 h-6" />
            Daily Mood Analysis
          </h2>
          <p className="text-muted-foreground text-sm">
            Track your emotional patterns and get personalized insights
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 border rounded-md"
            max={new Date().toISOString().split('T')[0]}
          />
          <Button onClick={loadMoodAnalytics} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Daily Summary */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Daily Summary - {new Date(selectedDate).toLocaleDateString()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dailySummary ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-3xl mb-2">
                  {emotionEmojis[dailySummary.dominantEmotion] || '😐'}
                </div>
                <div className="font-medium capitalize">{dailySummary.dominantEmotion}</div>
                <div className="text-sm text-muted-foreground">Dominant Emotion</div>
              </div>
              
              <div className="text-center">
                <div className={`text-2xl font-bold mb-2 ${getMoodScoreColor(dailySummary.moodScore)}`}>
                  {dailySummary.moodScore > 0 ? '+' : ''}{dailySummary.moodScore.toFixed(2)}
                </div>
                <div className="font-medium">{dailySummary.moodLabel}</div>
                <div className="text-sm text-muted-foreground">Mood Score</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold mb-2">{dailySummary.totalEntries}</div>
                <div className="font-medium">Entries</div>
                <div className="text-sm text-muted-foreground">Emotions Tracked</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold mb-2">
                  {Math.round(dailySummary.averageConfidence * 100)}%
                </div>
                <div className="font-medium">Confidence</div>
                <div className="text-sm text-muted-foreground">Detection Accuracy</div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No mood data available for this date.</p>
              <p className="text-sm">Start chatting or using the emotion detector to track your mood!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weekly Trend */}
      {weeklyTrend && weeklyTrend.days.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Weekly Mood Trend
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  {getTrendIcon(weeklyTrend.overallTrend)}
                  <span className="font-medium capitalize">{weeklyTrend.overallTrend}</span>
                </div>
                <div className="text-sm text-muted-foreground">Overall Trend</div>
              </div>
              
              <div className="text-center">
                <div className={`text-lg font-bold mb-2 ${getMoodScoreColor(weeklyTrend.averageMoodScore)}`}>
                  {weeklyTrend.averageMoodScore > 0 ? '+' : ''}{weeklyTrend.averageMoodScore.toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">Average Mood Score</div>
              </div>
              
              <div className="text-center">
                <div className="text-lg mb-2">
                  {emotionEmojis[weeklyTrend.mostFrequentEmotion] || '😐'}
                  <span className="ml-2 font-medium capitalize">{weeklyTrend.mostFrequentEmotion}</span>
                </div>
                <div className="text-sm text-muted-foreground">Most Frequent</div>
              </div>
            </div>

            {/* Daily mood chart */}
            <div className="space-y-2">
              <h4 className="font-medium">Daily Mood Scores</h4>
              <div className="grid grid-cols-7 gap-2">
                {weeklyTrend.days.slice(0, 7).reverse().map((day, index) => (
                  <div key={day.date} className="text-center">
                    <div className="text-xs text-muted-foreground mb-1">
                      {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                    </div>
                    <div className={`h-16 rounded-md bg-gradient-to-t ${emotionColors[day.dominantEmotion] || emotionColors.neutral} opacity-80 flex items-end justify-center pb-1`}>
                      <span className="text-white text-xs font-semibold">
                        {day.moodScore > 0 ? '+' : ''}{day.moodScore.toFixed(1)}
                      </span>
                    </div>
                    <div className="text-xs mt-1">
                      {emotionEmojis[day.dominantEmotion] || '😐'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Emotion Insights */}
      {insights && insights.topEmotions.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Emotion Insights (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Top Emotions */}
            <div>
              <h4 className="font-medium mb-3">Top Emotions</h4>
              <div className="space-y-2">
                {insights.topEmotions.map((emotion, index) => (
                  <div key={emotion.emotion} className="flex items-center gap-3">
                    <div className="text-lg">{emotionEmojis[emotion.emotion] || '😐'}</div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="capitalize font-medium">{emotion.emotion}</span>
                        <span className="text-sm text-muted-foreground">
                          {emotion.count} times ({emotion.percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <Progress value={emotion.percentage} className="h-2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Metrics */}
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold mb-2 text-green-500">
                  {Math.round(insights.positivityRatio * 100)}%
                </div>
                <div className="font-medium">Positivity Ratio</div>
                <div className="text-sm text-muted-foreground">Positive emotions</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold mb-2 text-blue-500">
                  {Math.round(insights.emotionDiversity * 100)}%
                </div>
                <div className="font-medium">Emotion Diversity</div>
                <div className="text-sm text-muted-foreground">Range of emotions</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold mb-2 text-purple-500">
                  {Math.round(insights.consistencyScore * 100)}%
                </div>
                <div className="font-medium">Consistency</div>
                <div className="text-sm text-muted-foreground">Day-to-day stability</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Personalized Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
                  <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-semibold mt-0.5">
                    {index + 1}
                  </div>
                  <p className="text-sm flex-1">{rec}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
};

export default DailyMoodAnalysis;