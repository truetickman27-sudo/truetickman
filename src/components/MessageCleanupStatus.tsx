import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { messageCleanupService } from '../services/messageCleanupService';
import { Trash2, Clock, BarChart3, RefreshCw } from 'lucide-react';

const MessageCleanupStatus: React.FC = () => {
  const [status, setStatus] = useState<{ isRunning: boolean; nextCleanup?: string }>({ isRunning: false });
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refreshStatus = () => {
    setStatus(messageCleanupService.getStatus());
  };

  const loadStats = async () => {
    setIsLoading(true);
    try {
      const messageStats = await messageCleanupService.getMessageStats();
      setStats(messageStats);
    } catch (error) {
      console.error('Failed to load message stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runManualCleanup = async () => {
    setIsLoading(true);
    try {
      await messageCleanupService.manualCleanup();
      await loadStats(); // Refresh stats after cleanup
    } catch (error) {
      console.error('Manual cleanup failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runTestCleanup = async () => {
    setIsLoading(true);
    try {
      await messageCleanupService.testCleanup();
      await loadStats(); // Refresh stats after cleanup
    } catch (error) {
      console.error('Test cleanup failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const customCleanup = async (hours: number) => {
    setIsLoading(true);
    try {
      await messageCleanupService.cleanupOlderThan(hours);
      await loadStats(); // Refresh stats after cleanup
    } catch (error) {
      console.error('Custom cleanup failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshStatus();
    loadStats();
    
    // Refresh status every 30 seconds
    const interval = setInterval(() => {
      refreshStatus();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trash2 className="w-5 h-5" />
          Message Cleanup Service
          {status.isRunning ? (
            <Badge variant="secondary" className="bg-green-100 text-green-700">
              <Clock className="w-3 h-3 mr-1" />
              Active
            </Badge>
          ) : (
            <Badge variant="secondary" className="bg-gray-100 text-gray-700">
              Inactive
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* Status Info */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">🧹 Automatic Cleanup</h3>
          <p className="text-blue-700 text-sm">
            Messages are automatically deleted after <strong>1 hour</strong> to keep the chat fresh and manage storage costs.
          </p>
          <p className="text-blue-600 text-xs mt-1">
            Cleanup runs every 10 minutes • {status.isRunning ? 'Currently active' : 'Currently inactive'}
          </p>
        </div>

        {/* Message Statistics */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-4 h-4 text-gray-600" />
                <h4 className="font-semibold text-gray-800">Message Stats</h4>
              </div>
              <div className="space-y-1 text-sm">
                <p><span className="font-medium">Total Messages:</span> {stats.totalMessages}</p>
                <p><span className="font-medium">Active Rooms:</span> {Object.keys(stats.messagesByRoom).length}</p>
                {stats.oldestMessage && (
                  <p><span className="font-medium">Oldest Message:</span> {stats.oldestMessage.age}</p>
                )}
                {stats.newestMessage && (
                  <p><span className="font-medium">Newest Message:</span> {stats.newestMessage.age}</p>
                )}
              </div>
            </div>

            <div className="bg-purple-50 p-4 rounded-lg">
              <h4 className="font-semibold text-purple-800 mb-2">Messages by Room</h4>
              <div className="space-y-1 text-sm max-h-32 overflow-y-auto">
                {Object.entries(stats.messagesByRoom).map(([roomId, count]) => (
                  <div key={roomId} className="flex justify-between">
                    <span className="text-purple-700 truncate">{roomId}</span>
                    <span className="text-purple-600 font-medium">{count as number}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Manual Controls */}
        <div className="space-y-3">
          <h4 className="font-semibold text-gray-800">Manual Cleanup Controls</h4>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <Button
              onClick={runManualCleanup}
              disabled={isLoading}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Trash2 className="w-3 h-3" />
              Clean 1h+
            </Button>

            <Button
              onClick={runTestCleanup}
              disabled={isLoading}
              variant="outline"
              size="sm"
              className="bg-yellow-50 hover:bg-yellow-100"
            >
              Test (5m+)
            </Button>
            
            <Button
              onClick={() => customCleanup(24)}
              disabled={isLoading}
              variant="outline"
              size="sm"
            >
              Clean 24h+
            </Button>
            
            <Button
              onClick={() => customCleanup(168)}
              disabled={isLoading}
              variant="outline"
              size="sm"
            >
              Clean 1w+
            </Button>
            
            <Button
              onClick={loadStats}
              disabled={isLoading}
              variant="ghost"
              size="sm"
              className="flex items-center gap-2"
            >
              <RefreshCw className="w-3 h-3" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Info */}
        <div className="bg-yellow-50 p-3 rounded-lg text-sm">
          <p className="text-yellow-800">
            <strong>Privacy & Storage:</strong> Messages older than 1 hour are automatically deleted to protect user privacy and reduce storage costs. This keeps conversations fresh and relevant.
          </p>
        </div>

      </CardContent>
    </Card>
  );
};

export default MessageCleanupStatus;