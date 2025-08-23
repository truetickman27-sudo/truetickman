import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { serverlessCleanupService } from '../services/serverlessCleanupService';
import { Trash2, Clock, Users, Crown, RefreshCw, Zap } from 'lucide-react';

const ServerlessCleanupStatus: React.FC = () => {
  const [status, setStatus] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refreshStatus = async () => {
    setIsLoading(true);
    try {
      const currentStatus = await serverlessCleanupService.getStatus();
      setStatus(currentStatus);
    } catch (error) {
      console.error('Failed to get cleanup status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerManualCleanup = async () => {
    setIsLoading(true);
    try {
      await serverlessCleanupService.manualCleanup();
      await refreshStatus(); // Refresh after cleanup
    } catch (error) {
      console.error('Manual cleanup failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshStatus();
    
    // Refresh status every 30 seconds
    const interval = setInterval(refreshStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!status) {
    return (
      <Card className="w-full max-w-2xl">
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Loading cleanup status...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-500" />
          Serverless Auto-Cleanup
          {status.isActive ? (
            <Badge variant="secondary" className="bg-green-100 text-green-700">
              <Clock className="w-3 h-3 mr-1" />
              Active
            </Badge>
          ) : (
            <Badge variant="secondary" className="bg-gray-100 text-gray-700">
              Inactive
            </Badge>
          )}
          {status.isLeader && (
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
              <Crown className="w-3 h-3 mr-1" />
              Leader
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* How It Works */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">⚡ Serverless Cleanup</h3>
          <p className="text-blue-700 text-sm mb-2">
            Messages are automatically deleted after <strong>1 hour</strong> using a distributed system that works without Cloud Functions.
          </p>
          <div className="text-blue-600 text-xs space-y-1">
            <p>• Multiple users coordinate cleanup automatically</p>
            <p>• One user becomes the "leader" and runs cleanup every hour</p>
            <p>• If the leader disconnects, another user takes over</p>
            <p>• Works on Firebase's free plan!</p>
          </div>
        </div>

        {/* Status Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-gray-600" />
              <h4 className="font-semibold text-gray-800">Network Status</h4>
            </div>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Active Workers:</span> {status.activeWorkers}</p>
              <p><span className="font-medium">Your Role:</span> {status.isLeader ? 'Leader 👑' : 'Worker'}</p>
              <p><span className="font-medium">Session ID:</span> {status.sessionId.slice(-8)}...</p>
            </div>
          </div>

          <div className="bg-purple-50 p-4 rounded-lg">
            <h4 className="font-semibold text-purple-800 mb-2">Last Cleanup</h4>
            {status.lastCleanup ? (
              <div className="space-y-1 text-sm">
                <p><span className="font-medium">Completed:</span> {new Date(status.lastCleanup.completedAt || status.lastCleanup.startedAt).toLocaleString()}</p>
                <p><span className="font-medium">Messages Deleted:</span> {status.lastCleanup.totalDeleted || 0}</p>
                <p><span className="font-medium">Rooms Processed:</span> {status.lastCleanup.roomsProcessed || 0}</p>
              </div>
            ) : (
              <p className="text-purple-600 text-sm">No cleanup runs yet</p>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-3">
          <h4 className="font-semibold text-gray-800">Controls</h4>
          
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={triggerManualCleanup}
              disabled={isLoading || !status.isLeader}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Trash2 className="w-3 h-3" />
              {status.isLeader ? 'Manual Cleanup' : 'Leader Only'}
            </Button>
            
            <Button
              onClick={refreshStatus}
              disabled={isLoading}
              variant="ghost"
              size="sm"
              className="flex items-center gap-2"
            >
              <RefreshCw className="w-3 h-3" />
              Refresh Status
            </Button>
          </div>

          {!status.isLeader && (
            <div className="bg-yellow-50 p-3 rounded-lg text-sm">
              <p className="text-yellow-800">
                <strong>You are a worker.</strong> Another user is currently the cleanup leader. 
                If they disconnect, you might automatically become the leader.
              </p>
            </div>
          )}

          {status.isLeader && (
            <div className="bg-green-50 p-3 rounded-lg text-sm">
              <p className="text-green-800">
                <strong>You are the cleanup leader! 👑</strong> You're responsible for running 
                automatic cleanup every hour. The system will continue working as long as you 
                keep this page open.
              </p>
            </div>
          )}
        </div>

        {/* Benefits */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg">
          <h4 className="font-semibold text-gray-800 mb-2">✨ Serverless Benefits</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700">
            <div>• No Cloud Functions needed</div>
            <div>• Works on Firebase free plan</div>
            <div>• Automatic leader election</div>
            <div>• Fault-tolerant design</div>
            <div>• Real-time coordination</div>
            <div>• Zero server costs</div>
          </div>
        </div>

      </CardContent>
    </Card>
  );
};

export default ServerlessCleanupStatus;