import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { FiSend, FiTrendingUp } from 'react-icons/fi';
import { Button } from '../ui/Button';
import { api } from '../../api/api';
import { Task, TaskStatus, CreateTaskProgressData } from '../../types';

interface SimpleProgressUpdateProps {
  task: Task;
}

const progressSchema = z.object({
  progressNote: z.string().min(1, 'Progress note is required').max(1000, 'Note too long'),
  progressPercentage: z.number().min(0).max(100),
  challenges: z.string().max(500, 'Challenges note too long').optional(),
  nextSteps: z.string().max(500, 'Next steps note too long').optional(),
});

type ProgressFormData = z.infer<typeof progressSchema>;

export const SimpleProgressUpdate: React.FC<SimpleProgressUpdateProps> = ({ task }) => {
  const queryClient = useQueryClient();
  const [isExpanded, setIsExpanded] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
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
      reset();
      setIsExpanded(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update progress');
    },
  });

  const onSubmit = (data: ProgressFormData) => {
    // Combine all feedback into a comprehensive progress note
    let fullProgressNote = data.progressNote;

    if (data.challenges && data.challenges.trim()) {
      fullProgressNote += `\n\n🚧 Challenges: ${data.challenges.trim()}`;
    }

    if (data.nextSteps && data.nextSteps.trim()) {
      fullProgressNote += `\n\n📋 Next Steps: ${data.nextSteps.trim()}`;
    }

    createProgressMutation.mutate({
      taskId: task.id,
      progressNote: fullProgressNote,
      progressPercentage: data.progressPercentage,
    });
  };

  if (!isExpanded) {
    return (
      <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FiTrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
              Update Progress
            </span>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsExpanded(true)}
          >
            Add Update
          </Button>
        </div>
        <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
          Keep your admin informed about your progress on this task
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <FiTrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
            Update Progress for: {task.title}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setIsExpanded(false);
            reset();
          }}
        >
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        {/* Progress Percentage */}
        <div>
          <label className="block text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">
            Progress Percentage: {progressPercentage}%
          </label>
          <input
            {...register('progressPercentage', { valueAsNumber: true })}
            type="range"
            min="0"
            max="100"
            className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer dark:bg-blue-700"
          />
          {errors.progressPercentage && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              {errors.progressPercentage.message}
            </p>
          )}
        </div>

        {/* Progress Note */}
        <div>
          <label className="block text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">
            What have you accomplished? *
          </label>
          <textarea
            {...register('progressNote')}
            rows={3}
            className="w-full px-3 py-2 text-sm border border-blue-300 dark:border-blue-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-blue-900/30 text-gray-900 dark:text-gray-100 resize-none"
            placeholder="Describe what you've completed and your current progress..."
          />
          {errors.progressNote && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              {errors.progressNote.message}
            </p>
          )}
        </div>

        {/* Challenges (Optional) */}
        <div>
          <label className="block text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">
            Any challenges or blockers? (Optional)
          </label>
          <textarea
            {...register('challenges')}
            rows={2}
            className="w-full px-3 py-2 text-sm border border-blue-300 dark:border-blue-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-blue-900/30 text-gray-900 dark:text-gray-100 resize-none"
            placeholder="Describe any challenges you're facing or help you need..."
          />
          {errors.challenges && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              {errors.challenges.message}
            </p>
          )}
        </div>

        {/* Next Steps (Optional) */}
        <div>
          <label className="block text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">
            What's next? (Optional)
          </label>
          <textarea
            {...register('nextSteps')}
            rows={2}
            className="w-full px-3 py-2 text-sm border border-blue-300 dark:border-blue-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-blue-900/30 text-gray-900 dark:text-gray-100 resize-none"
            placeholder="What are your next steps or plans for this task..."
          />
          {errors.nextSteps && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              {errors.nextSteps.message}
            </p>
          )}
        </div>

        <div className="flex justify-end space-x-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsExpanded(false);
              reset();
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            leftIcon={<FiSend />}
            loading={createProgressMutation.isPending}
          >
            Send Update
          </Button>
        </div>
      </form>
    </div>
  );
};
