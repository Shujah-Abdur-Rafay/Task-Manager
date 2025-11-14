import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiClock, FiUser, FiTrendingUp, FiMessageSquare } from 'react-icons/fi';
import { api } from '../../api/api';
import { TaskProgress, TaskStatus } from '../../types';
import { formatDistanceToNow } from 'date-fns';

interface TaskProgressHistoryProps {
  taskId: number;
}

export const TaskProgressHistory: React.FC<TaskProgressHistoryProps> = ({ taskId }) => {
  const { data: progressHistory = [], isLoading } = useQuery({
    queryKey: ['task-progress', taskId],
    queryFn: () => api.getTaskProgress(taskId),
    refetchInterval: 5000, // Refetch every 5 seconds for real-time updates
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
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 dark:bg-gray-700 rounded-lg p-4">
              <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (progressHistory.length === 0) {
    return (
      <div className="text-center py-8">
        <FiTrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No Progress Updates Yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Progress updates will appear here when team members share their work status.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
        Progress History
      </h3>
      
      <div className="space-y-3">
        {progressHistory.map((progress: TaskProgress) => (
          <div
            key={progress.id}
            className={`bg-white dark:bg-gray-800 border rounded-lg p-4 transition-all duration-200 ${
              !progress.isReadByAdmin 
                ? 'border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/10' 
                : 'border-gray-200 dark:border-gray-700'
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-2">
                  <FiUser className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {progress.user.firstName} {progress.user.lastName}
                  </span>
                </div>
                {!progress.isReadByAdmin && (
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 text-xs font-medium rounded-full">
                    New
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                <FiClock className="w-4 h-4" />
                <span>{formatDistanceToNow(new Date(progress.createdAt), { addSuffix: true })}</span>
              </div>
            </div>

            {/* Progress Percentage */}
            <div className="mb-3">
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
              <div className="mb-3">
                <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">
                  Status updated to:
                </span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(progress.newStatus)}`}>
                  {getStatusLabel(progress.newStatus)}
                </span>
              </div>
            )}

            {/* Progress Note */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
              <div className="flex items-start space-x-2">
                <FiMessageSquare className="w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  {progress.progressNote}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
