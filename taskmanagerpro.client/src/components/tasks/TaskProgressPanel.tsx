import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiTrendingUp, FiPlus, FiEye, FiEyeOff } from 'react-icons/fi';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { TaskProgressModal } from './TaskProgressModal';
import { TaskProgressHistory } from './TaskProgressHistory';
import { api } from '../../api/api';
import { Task, UserRole, TaskStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface TaskProgressPanelProps {
  task: Task;
}

export const TaskProgressPanel: React.FC<TaskProgressPanelProps> = ({ task }) => {
  const { user } = useAuth();
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);

  const { data: progressHistory = [] } = useQuery({
    queryKey: ['task-progress', task.id],
    queryFn: () => api.getTaskProgress(task.id),
    refetchInterval: 5000, // Refetch every 5 seconds for real-time updates
  });

  const canUpdateProgress = user?.role === UserRole.User && task.assignedToUserId === user.id;
  const canViewProgress = user?.role === UserRole.Admin || canUpdateProgress;
  const hasProgress = progressHistory.length > 0;
  const unreadCount = progressHistory.filter(p => !p.isReadByAdmin).length;

  // Debug logging (development only)
  if (process.env.NODE_ENV === 'development') {
    console.log('TaskProgressPanel Debug:', {
      userId: user?.id,
      userRole: user?.role,
      taskAssignedTo: task.assignedToUserId,
      canUpdateProgress,
      canViewProgress,
      taskStatus: task.status
    });
  }

  if (!canViewProgress) {
    return null;
  }

  return (
    <Card className="p-4 mt-4 border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <FiTrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Task Progress
          </h3>
          {user?.role === UserRole.Admin && unreadCount > 0 && (
            <Badge variant="info" className="ml-2">
              {unreadCount} new
            </Badge>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {canUpdateProgress && task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsProgressModalOpen(true)}
              leftIcon={<FiPlus />}
            >
              Add Update
            </Button>
          )}
          
          {hasProgress && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsHistoryVisible(!isHistoryVisible)}
              leftIcon={isHistoryVisible ? <FiEyeOff /> : <FiEye />}
            >
              {isHistoryVisible ? 'Hide' : 'Show'} History
            </Button>
          )}
        </div>
      </div>

      {!hasProgress ? (
        <div className="text-center py-8 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          <FiTrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No Progress Updates Yet
          </h4>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {canUpdateProgress 
              ? 'Start tracking your progress by adding your first update.'
              : 'Progress updates will appear here when team members share their work status.'
            }
          </p>
          {canUpdateProgress && (
            <Button
              variant="primary"
              onClick={() => setIsProgressModalOpen(true)}
              leftIcon={<FiPlus />}
            >
              Add First Update
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Progress Summary */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Latest Progress
              </span>
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {progressHistory[0]?.progressPercentage || 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${progressHistory[0]?.progressPercentage || 0}%` }}
              ></div>
            </div>
            {progressHistory[0] && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Last updated by {progressHistory[0].user.firstName} {progressHistory[0].user.lastName}
              </p>
            )}
          </div>

          {/* Progress History */}
          {isHistoryVisible && (
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <TaskProgressHistory taskId={task.id} />
            </div>
          )}
        </>
      )}

      {/* Progress Modal */}
      <TaskProgressModal
        isOpen={isProgressModalOpen}
        onClose={() => setIsProgressModalOpen(false)}
        task={task}
      />
    </Card>
  );
};
