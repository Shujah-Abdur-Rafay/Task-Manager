import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiBell, FiCheck, FiCheckCircle, FiTrendingUp, FiUser, FiClock } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { formatDistanceToNow } from 'date-fns';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { api } from '../../api/api';
import { TaskProgress, TaskStatus } from '../../types';

export const ProgressNotifications: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: unreadProgress = [], isLoading } = useQuery({
    queryKey: ['unread-progress'],
    queryFn: api.getUnreadProgress,
    refetchInterval: 10000, // Refetch every 10 seconds
  });

  const markAsReadMutation = useMutation({
    mutationFn: (progressId: number) => api.markProgressAsRead(progressId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unread-progress'] });
      queryClient.invalidateQueries({ queryKey: ['task-progress'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => api.markAllProgressAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unread-progress'] });
      queryClient.invalidateQueries({ queryKey: ['task-progress'] });
      toast.success('All progress updates marked as read');
    },
  });

  const getStatusColor = (status: TaskStatus | null | undefined) => {
    if (status === null || status === undefined) {
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }

    switch (status) {
      case TaskStatus.Todo:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      case TaskStatus.InProgress:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case TaskStatus.InReview:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case TaskStatus.Done:
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case TaskStatus.Cancelled:
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getStatusLabel = (status: TaskStatus | null | undefined) => {
    if (status === null || status === undefined) {
      return 'No Status Change';
    }

    switch (status) {
      case TaskStatus.Todo:
        return 'To Do';
      case TaskStatus.InProgress:
        return 'In Progress';
      case TaskStatus.InReview:
        return 'In Review';
      case TaskStatus.Done:
        return 'Done';
      case TaskStatus.Cancelled:
        return 'Cancelled';
      default:
        console.warn('Unknown task status:', status);
        return 'Unknown Status';
    }
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <FiBell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Progress Updates
          </h3>
          {unreadProgress.length > 0 && (
            <Badge variant="info" className="ml-2">
              {unreadProgress.length} new
            </Badge>
          )}
        </div>
        {unreadProgress.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => markAllAsReadMutation.mutate()}
            loading={markAllAsReadMutation.isPending}
            leftIcon={<FiCheckCircle />}
          >
            Mark All Read
          </Button>
        )}
      </div>

      {unreadProgress.length === 0 ? (
        <div className="text-center py-8">
          <FiTrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            All Caught Up!
          </h4>
          <p className="text-gray-600 dark:text-gray-400">
            No new progress updates from your team.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {unreadProgress.map((progress: TaskProgress & { taskTitle: string }) => (
            <div
              key={progress.id}
              className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <FiUser className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {progress.user.firstName} {progress.user.lastName}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      updated
                    </span>
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      {progress.taskTitle}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                    <FiClock className="w-4 h-4" />
                    <span>{formatDistanceToNow(new Date(progress.createdAt), { addSuffix: true })}</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => markAsReadMutation.mutate(progress.id)}
                  loading={markAsReadMutation.isPending}
                  className="p-2 text-green-600 hover:text-green-700"
                  title="Mark as read"
                >
                  <FiCheck className="w-4 h-4" />
                </Button>
              </div>

              {/* Progress Details */}
              <div className="space-y-3">
                {/* Progress Percentage */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Progress
                    </span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {progress.progressPercentage}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progress.progressPercentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Status Update */}
                {progress.newStatus !== undefined && progress.newStatus !== null && (
                  <div>
                    <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">
                      Status updated to:
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(progress.newStatus)}`}>
                      {getStatusLabel(progress.newStatus)}
                    </span>
                  </div>
                )}

                {/* Progress Note */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    {progress.progressNote}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
