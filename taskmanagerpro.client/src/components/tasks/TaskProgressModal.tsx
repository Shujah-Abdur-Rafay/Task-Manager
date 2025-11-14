import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { FiSend, FiTrendingUp } from 'react-icons/fi';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { api } from '../../api/api';
import { Task, TaskStatus, CreateTaskProgressData } from '../../types';

interface TaskProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
}

const progressSchema = z.object({
  progressNote: z.string().min(1, 'Progress note is required').max(1000, 'Note too long'),
  progressPercentage: z.number().min(0, 'Percentage must be at least 0').max(100, 'Percentage cannot exceed 100'),
});

type ProgressFormData = z.infer<typeof progressSchema>;

export const TaskProgressModal: React.FC<TaskProgressModalProps> = ({
  isOpen,
  onClose,
  task,
}) => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus | undefined>(task.status);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<ProgressFormData>({
    resolver: zodResolver(progressSchema),
    defaultValues: {
      progressPercentage: 0,
    },
  });

  const progressPercentage = watch('progressPercentage');

  const createProgressMutation = useMutation({
    mutationFn: (data: CreateTaskProgressData) => api.createTaskProgress(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task-progress', task.id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] }); // Update project progress
      toast.success('Progress update sent to admin successfully!');
      onClose();
      reset();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update progress');
    },
  });

  const onSubmit = (data: ProgressFormData) => {
    createProgressMutation.mutate({
      taskId: task.id,
      progressNote: data.progressNote,
      progressPercentage: data.progressPercentage,
      // Users can no longer change task status - only admin can approve completion
    });
  };

  const handleClose = () => {
    reset();
    setSelectedStatus(task.status);
    onClose();
  };

  const getStatusColor = (status: TaskStatus) => {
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

  const getStatusLabel = (status: TaskStatus) => {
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
        return 'Unknown';
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Update Task Progress"
      footer={
        <div className="flex space-x-3">
          <Button variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="progress-form"
            leftIcon={<FiSend />}
            loading={createProgressMutation.isPending}
          >
            Send Update
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Task Info */}
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {task.title}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            {task.description}
          </p>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">Current Status:</span>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
              {getStatusLabel(task.status)}
            </span>
          </div>
        </div>

        <form id="progress-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Progress Percentage */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Progress Percentage
            </label>
            <div className="flex items-center space-x-3">
              <input
                {...register('progressPercentage', { valueAsNumber: true })}
                type="range"
                min="0"
                max="100"
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
              />
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100 min-w-[3rem]">
                {progressPercentage}%
              </span>
            </div>
            {errors.progressPercentage && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.progressPercentage.message}
              </p>
            )}
          </div>

          {/* Progress Note */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Progress Note *
            </label>
            <textarea
              {...register('progressNote')}
              rows={4}
              className="input-field resize-none"
              placeholder="Describe what you've accomplished, any challenges faced, or next steps..."
            />
            {errors.progressNote && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.progressNote.message}
              </p>
            )}
          </div>

          {/* Note: Users can no longer change task status - only admin can approve completion */}
        </form>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <div className="flex items-start">
            <FiTrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-2" />
            <div>
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Progress Update
              </p>
              <p className="text-sm text-blue-600 dark:text-blue-300 mt-1">
                Your progress update will be sent to the admin for review. When you reach 100% completion, the admin will approve and complete the task.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
