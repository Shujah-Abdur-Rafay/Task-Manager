import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { FiAlertTriangle, FiTool, FiCheck, FiRefreshCw } from 'react-icons/fi';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { api } from '../../api/api';

export const TimelineValidator: React.FC = () => {
  const [showDetails, setShowDetails] = useState(false);

  const { data: validationResult, isLoading, refetch } = useQuery({
    queryKey: ['validate-timeline'],
    queryFn: () => api.validateTaskTimeline(),
    enabled: false, // Don't auto-fetch, only when requested
  });

  const fixTimelineMutation = useMutation({
    mutationFn: () => api.fixTaskTimeline(),
    onSuccess: (result) => {
      toast.success(`Fixed ${result.fixedTasksCount} tasks successfully!`);
      refetch(); // Refresh validation results
    },
    onError: (error: any) => {
      toast.error(error.response?.data || 'Failed to fix timeline issues');
    },
  });

  const handleValidate = () => {
    refetch();
    setShowDetails(true);
  };

  const handleFix = () => {
    if (window.confirm('This will automatically adjust task due dates to fit within project timelines. Continue?')) {
      fixTimelineMutation.mutate();
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <FiAlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Project Timeline Validator
          </h3>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleValidate}
            loading={isLoading}
            leftIcon={<FiRefreshCw />}
          >
            Check Timeline
          </Button>
          {validationResult && validationResult.invalidTasksCount > 0 && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleFix}
              loading={fixTimelineMutation.isPending}
              leftIcon={<FiTool />}
            >
              Fix Issues
            </Button>
          )}
        </div>
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Check for tasks that have due dates outside their project timeline and fix them automatically.
      </p>

      {validationResult && showDetails && (
        <div className="space-y-4">
          {validationResult.invalidTasksCount === 0 ? (
            <div className="flex items-center space-x-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <FiCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
              <span className="text-green-800 dark:text-green-200 font-medium">
                All tasks are within their project timelines! ✅
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center space-x-2 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                <FiAlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                <span className="text-orange-800 dark:text-orange-200 font-medium">
                  Found {validationResult.invalidTasksCount} task(s) with timeline issues
                </span>
              </div>

              <div className="space-y-2">
                {validationResult.invalidTasks.map((task: any) => (
                  <div
                    key={task.taskId}
                    className="p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {task.taskTitle}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Project: {task.projectName}
                        </p>
                        <div className="mt-2 text-xs space-y-1">
                          <div className="flex items-center space-x-4">
                            <span className="text-gray-500 dark:text-gray-400">
                              Task Due: {new Date(task.taskDueDate).toLocaleDateString()}
                            </span>
                            <span className="text-gray-500 dark:text-gray-400">
                              Project: {new Date(task.projectStartDate).toLocaleDateString()} - {new Date(task.projectEndDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        task.issue === 'Before project start' 
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                          : 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
                      }`}>
                        {task.issue}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Auto-Fix will:</strong>
                </p>
                <ul className="text-sm text-blue-700 dark:text-blue-300 mt-1 ml-4 list-disc">
                  <li>Move tasks due before project start to project start date</li>
                  <li>Move tasks due after project end to project end date</li>
                  <li>Preserve all other task data</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
