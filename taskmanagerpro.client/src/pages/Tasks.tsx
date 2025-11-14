import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import {
  FiPlus,
  FiCheckSquare,

  FiUser,
  FiEdit,
  FiTrash2,
  FiCalendar,
  FiFlag,
  FiFolder,
  FiCheck,
  FiTrendingUp,
  FiEye
} from 'react-icons/fi';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { api } from '../api/api';
import { authApi } from '../services/authApi';
import { Task, TaskStatus, TaskPriority, UserRole } from '../types';
import { useAuth } from '../context/AuthContext';
import { TaskProgressModal } from '../components/tasks/TaskProgressModal';
import { TaskProgressHistory } from '../components/tasks/TaskProgressHistory';
import { TaskProgressPanel } from '../components/tasks/TaskProgressPanel';
import { SimpleProgressUpdate } from '../components/tasks/SimpleProgressUpdate';

// Create a function to generate the schema with project validation
const createTaskSchema = (projects: any[]) => z.object({
  title: z.string().min(1, 'Task title is required').max(100, 'Title too long'),
  description: z.string().min(1, 'Description is required').max(500, 'Description too long'),
  dueDate: z.string().min(1, 'Due date is required'),
  priority: z.nativeEnum(TaskPriority),
  projectId: z.number({ required_error: 'Project must be selected first' }).min(1, 'Project must be selected first'),
  assignedToUserId: z.number().optional().nullable(),
}).superRefine((data, ctx) => {
  // Validate due date against project timeline
  if (data.projectId && data.dueDate) {
    const project = projects.find(p => p.id === data.projectId);
    if (project) {
      // Parse dates consistently - use date strings for comparison to avoid timezone issues
      const taskDateStr = data.dueDate; // Already in YYYY-MM-DD format
      const projectStartStr = project.startDate.split('T')[0]; // Extract date part
      const projectEndStr = project.endDate.split('T')[0]; // Extract date part
      const todayStr = new Date().toISOString().split('T')[0]; // Today in YYYY-MM-DD format

      // Helper function to format date string to readable format
      const formatDate = (dateStr: string) => {
        const [year, month, day] = dateStr.split('-');
        return `${day}/${month}/${year}`;
      };

      // Check if project has ended (today is after project end date)
      const projectHasEnded = todayStr > projectEndStr;

      if (projectHasEnded) {
        // For ended projects, allow tasks to be created with due dates within the original project timeline
        if (taskDateStr < projectStartStr || taskDateStr > projectEndStr) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['dueDate'],
            message: `Due date must be within the project timeline: ${formatDate(projectStartStr)} to ${formatDate(projectEndStr)} (Project has ended)`
          });
        }
      } else {
        // For active projects, allow tasks to be created for the entire project timeline
        // This allows admins to create tasks that may have been planned earlier in the project
        if (taskDateStr < projectStartStr) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['dueDate'],
            message: `Due date cannot be before project start date: ${formatDate(projectStartStr)}`
          });
        }
        if (taskDateStr > projectEndStr) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['dueDate'],
            message: `Due date cannot be after project end date: ${formatDate(projectEndStr)}`
          });
        }

        // Note: Removed past date restriction for active projects to allow flexible task creation
        // Admins should be able to create tasks with any due date within the project timeline
      }
    }
  }
});

// Default schema for when projects aren't loaded yet
const taskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(100, 'Title too long'),
  description: z.string().min(1, 'Description is required').max(500, 'Description too long'),
  dueDate: z.string().min(1, 'Due date is required'),
  priority: z.nativeEnum(TaskPriority),
  projectId: z.number({ required_error: 'Project must be selected first' }).min(1, 'Project must be selected first'),
  assignedToUserId: z.number().optional().nullable(),
});

type TaskFormData = z.infer<typeof taskSchema>;



export const Tasks: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [isProgressHistoryOpen, setIsProgressHistoryOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Handle URL parameters for filtering
  useEffect(() => {
    const statusParam = searchParams.get('status');
    const filterParam = searchParams.get('filter');

    if (statusParam) {
      switch (statusParam) {
        case 'todo':
          setStatusFilter(TaskStatus.Todo);
          break;
        case 'inprogress':
          setStatusFilter(TaskStatus.InProgress);
          break;
        case 'done':
          setStatusFilter(TaskStatus.Done);
          break;
        default:
          setStatusFilter('all');
      }
    } else if (filterParam === 'overdue') {
      setStatusFilter('all'); // We'll handle overdue in the filtering logic
    }
  }, [searchParams]);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: api.getTasks,
    refetchInterval: 3000, // Refetch every 3 seconds for real-time updates
    refetchIntervalInBackground: true,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: api.getProjects,
    refetchInterval: 10000, // Refetch every 10 seconds
    refetchIntervalInBackground: true,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users-for-assignment'],
    queryFn: authApi.getUsersForAssignment,
    refetchInterval: 15000, // Refetch every 15 seconds
    refetchIntervalInBackground: true,
  });

  // Get selected project for date constraints
  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // Helper function to format date string to readable format without timezone issues
  const formatDateForDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  // Calculate date constraints based on selected project
  const getDateConstraints = () => {
    // For edit mode, use the task's project
    const project = selectedProject || (selectedTask ? projects.find(p => p.id === selectedTask.projectId) : null);



    if (!project) {
      return {
        min: new Date().toISOString().split('T')[0], // Today
        max: undefined,
        minDisplay: '',
        maxDisplay: ''
      };
    }

    // Extract date parts to avoid timezone issues
    const projectStartStr = project.startDate.split('T')[0]; // YYYY-MM-DD format
    const projectEndStr = project.endDate.split('T')[0]; // YYYY-MM-DD format
    const todayStr = new Date().toISOString().split('T')[0]; // Today in YYYY-MM-DD format

    // Check if project has ended
    const projectHasEnded = todayStr > projectEndStr;

    let minDate, maxDate, minDisplay, maxDisplay;

    if (projectHasEnded) {
      // For ended projects, allow full project timeline
      minDate = projectStartStr;
      maxDate = projectEndStr;
      minDisplay = formatDateForDisplay(projectStartStr);
      maxDisplay = formatDateForDisplay(projectEndStr) + ' (Project ended)';
    } else {
      // For active projects, allow tasks to be created with due dates from project start
      // This allows creating tasks for the entire project timeline, even if we're in the middle of the project
      minDate = projectStartStr;
      maxDate = projectEndStr;
      minDisplay = formatDateForDisplay(projectStartStr);
      maxDisplay = formatDateForDisplay(projectEndStr);
    }



    return {
      min: minDate,
      max: maxDate,
      minDisplay: minDisplay,
      maxDisplay: maxDisplay
    };
  };

  const createTaskMutation = useMutation({
    mutationFn: (data: TaskFormData) => {
      const payload = {
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: new Date(data.dueDate).toISOString(),
        projectId: data.projectId,
        assignedToUserId: data.assignedToUserId || null,
      };
      console.log('Creating task with payload:', payload);
      return api.createTask(payload);
    },
    onSuccess: (result) => {
      console.log('Task created successfully:', result);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task created and assigned successfully!');
      setIsCreateModalOpen(false);
      reset();
    },
    onError: (error: any) => {
      console.error('Failed to create task:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data || error.message || 'Failed to create task';
      toast.error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: TaskFormData & { status: TaskStatus } }) => {
      const payload = {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        dueDate: new Date(data.dueDate).toISOString(),
        projectId: data.projectId,
        assignedToUserId: data.assignedToUserId || null,
      };
      return api.updateTask(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] }); // Update project progress
      toast.success('Task updated successfully!');
      setIsEditModalOpen(false);
      setSelectedTask(null);
      reset();
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data || error.message || 'Failed to update task';
      toast.error(errorMessage);
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: number) => api.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task deleted successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete task');
    },
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) =>
      api.updateTaskStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task status updated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update task status');
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<TaskFormData>({
    resolver: zodResolver(projects.length > 0 ? createTaskSchema(projects) : taskSchema),
    defaultValues: {
      title: '',
      description: '',
      dueDate: '',
      priority: TaskPriority.Medium,
      projectId: undefined,
      assignedToUserId: undefined,
    },
  });

  // Watch for project selection changes
  const watchedProjectId = watch('projectId');

  // Update selected project ID when form value changes
  React.useEffect(() => {
    setSelectedProjectId(watchedProjectId || null);
    // Reset due date when project changes to ensure it's within project bounds
    if (watchedProjectId) {
      setValue('dueDate', '');
    }
  }, [watchedProjectId, setValue]);

  // Watch for due date changes and validate against project constraints
  const watchedDueDate = watch('dueDate');
  React.useEffect(() => {
    if (watchedDueDate && selectedProject) {
      const constraints = getDateConstraints();
      if (constraints.min && constraints.max) {
        // Check if the current date is outside the allowed range
        if (watchedDueDate < constraints.min || watchedDueDate > constraints.max) {

          setValue('dueDate', '');
          toast.warning('Due date must be within the project timeline. Please select a valid date.');
        }
      }
    }
  }, [watchedDueDate, selectedProject, setValue]);

  const onSubmit = (data: TaskFormData) => {
    console.log('Form submitted with data:', data);
    console.log('Form errors:', errors);

    // Check if there are any validation errors
    if (Object.keys(errors).length > 0) {
      console.log('Form has validation errors, not submitting');
      // Show the first error message
      const firstError = Object.values(errors)[0];
      if (firstError?.message) {
        toast.error(firstError.message);
      }
      return;
    }

    // Validate required fields manually
    if (!data.projectId) {
      toast.error('Please select a project first');
      return;
    }

    if (!data.dueDate) {
      toast.error('Please select a due date');
      return;
    }

    if (selectedTask) {
      updateTaskMutation.mutate({
        id: selectedTask.id,
        data: { ...data, status: selectedTask.status },
      });
    } else {
      createTaskMutation.mutate(data);
    }
  };

  const handleEdit = (task: Task) => {
    setSelectedTask(task);
    setSelectedProjectId(task.projectId);
    setValue('title', task.title);
    setValue('description', task.description);
    setValue('dueDate', task.dueDate.split('T')[0]);
    setValue('priority', task.priority);
    setValue('projectId', task.projectId);
    setValue('assignedToUserId', task.assignedToUser?.id);
    setIsEditModalOpen(true);
  };

  const handleDelete = (task: Task) => {
    if (window.confirm(`Are you sure you want to delete "${task.title}"?`)) {
      deleteTaskMutation.mutate(task.id);
    }
  };

  const handleStatusChange = (task: Task, newStatus: TaskStatus) => {
    updateTaskStatusMutation.mutate({ id: task.id, status: newStatus });
  };

  const handleProgressUpdate = (task: Task) => {
    setSelectedTask(task);
    setIsProgressModalOpen(true);
  };

  const handleViewProgress = (task: Task) => {
    setSelectedTask(task);
    setIsProgressHistoryOpen(true);
  };

  const getStatusBadge = (status: TaskStatus) => {
    const variants = {
      [TaskStatus.Todo]: 'default',
      [TaskStatus.InProgress]: 'info',
      [TaskStatus.InReview]: 'warning',
      [TaskStatus.Done]: 'success',
      [TaskStatus.Cancelled]: 'danger',
    } as const;

    const labels = {
      [TaskStatus.Todo]: 'To Do',
      [TaskStatus.InProgress]: 'In Progress',
      [TaskStatus.InReview]: 'In Review',
      [TaskStatus.Done]: 'Done',
      [TaskStatus.Cancelled]: 'Cancelled',
    };

    return (
      <Badge variant={variants[status]}>
        {labels[status]}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    const variants = {
      [TaskPriority.Low]: 'default',
      [TaskPriority.Medium]: 'info',
      [TaskPriority.High]: 'warning',
      [TaskPriority.Critical]: 'danger',
    } as const;

    const labels = {
      [TaskPriority.Low]: 'Low',
      [TaskPriority.Medium]: 'Medium',
      [TaskPriority.High]: 'High',
      [TaskPriority.Critical]: 'Critical',
    };

    return (
      <Badge variant={variants[priority]} size="sm">
        <FiFlag className="w-3 h-3 mr-1" />
        {labels[priority]}
      </Badge>
    );
  };

  // First filter by user role
  const userTasks = tasks.filter((task: Task) => {
    // For regular users, only show their assigned tasks
    if (user?.role === UserRole.User) {
      return task.assignedToUserId === user.id;
    }
    return true; // Admin sees all tasks
  });

  // Calculate counts for all user tasks
  const taskCounts = {
    all: userTasks.length,
    todo: userTasks.filter(t => t.status === TaskStatus.Todo).length,
    inProgress: userTasks.filter(t => t.status === TaskStatus.InProgress).length,
    completed: userTasks.filter(t => t.status === TaskStatus.Done).length,
  };

  // Then apply status filter
  const filteredTasks = userTasks.filter((task: Task) => {
    const filterParam = searchParams.get('filter');

    // Handle overdue filter
    if (filterParam === 'overdue') {
      return task.status !== TaskStatus.Done &&
             task.status !== TaskStatus.Cancelled &&
             new Date(task.dueDate) < new Date();
    }

    // Handle status filter
    if (statusFilter === 'all') return true;
    return task.status === statusFilter;
  });

  // Debug logging for user assignments (can be removed in production)
  if (process.env.NODE_ENV === 'development') {
    console.log('Current user:', user);
    console.log('User tasks:', userTasks.map(t => ({
      id: t.id,
      title: t.title,
      assignedToUserId: t.assignedToUserId,
      assignedToUser: t.assignedToUser,
      status: t.status
    })));
    console.log('Filtered tasks:', filteredTasks.length);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="spinner w-8 h-8 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Tasks</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage and track all your tasks across projects
          </p>
        </div>
        {user?.role === UserRole.Admin && (
          <Button
            leftIcon={<FiPlus />}
            onClick={() => {
              setSelectedTask(null);
              setSelectedProjectId(null);
              reset({
                title: '',
                description: '',
                dueDate: '',
                priority: TaskPriority.Medium,
                projectId: undefined,
                assignedToUserId: undefined,
              });
              setIsCreateModalOpen(true);
            }}
          >
            New Task
          </Button>
        )}
      </div>

      {/* User Progress Info Banner */}
      {user?.role === UserRole.User && userTasks.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
          <div className="flex items-center space-x-2 mb-2">
            <FiTrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200">
              Progress Tracking Available
            </h3>
          </div>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            You have {userTasks.length} task{userTasks.length > 1 ? 's' : ''} assigned to you.
            Use the "Update Progress" section on each task to keep your admin informed about your work.
          </p>
        </div>
      )}

      {/* Task Filters */}
      <div className="flex flex-wrap gap-3">
        <Button
          variant={statusFilter === 'all' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setStatusFilter('all')}
        >
          All Tasks ({taskCounts.all})
        </Button>
        <Button
          variant={statusFilter === TaskStatus.Todo ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setStatusFilter(TaskStatus.Todo)}
        >
          To Do ({taskCounts.todo})
        </Button>
        <Button
          variant={statusFilter === TaskStatus.InProgress ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setStatusFilter(TaskStatus.InProgress)}
        >
          In Progress ({taskCounts.inProgress})
        </Button>
        <Button
          variant={statusFilter === TaskStatus.Done ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setStatusFilter(TaskStatus.Done)}
        >
          Completed ({taskCounts.completed})
        </Button>
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {filteredTasks.length === 0 ? (
          <Card className="text-center p-8 border-2 border-dashed border-gray-300 dark:border-gray-600">
            <FiCheckSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              {statusFilter === 'all' ? 'No Tasks Yet' : `No ${statusFilter === TaskStatus.Todo ? 'To Do' : statusFilter === TaskStatus.InProgress ? 'In Progress' : 'Completed'} Tasks`}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {user?.role === UserRole.User
                ? (statusFilter === 'all'
                    ? 'No tasks have been assigned to you yet. Contact your admin to get tasks assigned.'
                    : 'No tasks match the current filter')
                : (statusFilter === 'all'
                    ? 'Create your first task to get started with project management'
                    : 'No tasks match the current filter')
              }
            </p>
            {statusFilter === 'all' && user?.role === UserRole.Admin && (
              <Button
                variant="primary"
                onClick={() => {
                  setSelectedTask(null);
                  setSelectedProjectId(null);
                  reset({
                    title: '',
                    description: '',
                    dueDate: '',
                    priority: TaskPriority.Medium,
                    projectId: undefined,
                    assignedToUserId: undefined,
                  });
                  setIsCreateModalOpen(true);
                }}
              >
                Create Task
              </Button>
            )}
          </Card>
        ) : (
          filteredTasks.map((task: Task) => (
            <Card key={task.id} className="hover:shadow-soft-lg transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                        {task.title}
                      </h3>
                      <div className="flex items-center space-x-2 mb-2">
                        {getStatusBadge(task.status)}
                        {getPriorityBadge(task.priority)}
                        {/* Progress indicator */}
                        <div className="flex items-center space-x-1">
                          <span className="text-xs text-gray-500 dark:text-gray-400">Progress:</span>
                          <span className={`text-xs font-medium px-2 py-1 rounded ${
                            task.latestProgressPercentage >= 100
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                              : task.latestProgressPercentage >= 50
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                          }`}>
                            {task.latestProgressPercentage}%
                          </span>
                          {task.isReadyForApproval && (
                            <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 px-2 py-1 rounded font-medium">
                              Ready for Approval
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      {/* User actions */}
                      {user?.role === UserRole.User && task.assignedToUserId === user.id && (
                        <>
                          {task.status === TaskStatus.Todo && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleStatusChange(task, TaskStatus.InProgress)}
                              className="text-xs"
                            >
                              Start Task
                            </Button>
                          )}
                          {/* Users can only update progress, not complete tasks */}
                          {task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleProgressUpdate(task)}
                              className="p-2 text-blue-600 hover:text-blue-700"
                              title="Update Progress"
                            >
                              <FiTrendingUp className="w-4 h-4" />
                            </Button>
                          )}
                        </>
                      )}

                      {/* Admin actions */}
                      {user?.role === UserRole.Admin && (
                        <>
                          {task.status !== TaskStatus.Done && (
                            <>
                              {task.isReadyForApproval ? (
                                <Button
                                  variant="success"
                                  size="sm"
                                  onClick={() => handleStatusChange(task, TaskStatus.Done)}
                                  className="text-xs px-3 py-1"
                                  title="Approve and complete task (100% progress reached)"
                                >
                                  Approve & Complete
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleStatusChange(task, TaskStatus.Done)}
                                  className="p-2 text-green-600 hover:text-green-700"
                                  title="Mark as completed"
                                >
                                  <FiCheck className="w-4 h-4" />
                                </Button>
                              )}
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewProgress(task)}
                            className="p-2 text-purple-600 hover:text-purple-700"
                            title="View Progress History"
                          >
                            <FiEye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(task)}
                            className="p-2"
                          >
                            <FiEdit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(task)}
                            className="p-2 text-red-600 hover:text-red-700"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                    {task.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                    {task.project && (
                      <div className="flex items-center">
                        <FiFolder className="w-4 h-4 mr-1" />
                        {task.project.name}
                      </div>
                    )}

                    <div className="flex items-center">
                      <FiCalendar className="w-4 h-4 mr-1" />
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                    </div>

                    {task.assignedToUser && (
                      <div className="flex items-center">
                        <FiUser className="w-4 h-4 mr-1" />
                        {task.assignedToUser.firstName} {task.assignedToUser.lastName}
                      </div>
                    )}

                    {task.completedAt && (
                      <div className="flex items-center text-green-600 dark:text-green-400">
                        <FiCheckSquare className="w-4 h-4 mr-1" />
                        Completed: {new Date(task.completedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Task Progress - Simple Update for Users */}
              {user?.role === UserRole.User && task.assignedToUserId === user.id &&
               task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled && (
                <SimpleProgressUpdate task={task} />
              )}

              {/* Task Progress Panel - Full Panel for Admins */}
              {user?.role === UserRole.Admin && (
                <TaskProgressPanel task={task} />
              )}
            </Card>
          ))
        )}
      </div>

      {/* Create Task Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setSelectedProjectId(null);
          reset({
            title: '',
            description: '',
            dueDate: '',
            priority: TaskPriority.Medium,
            projectId: undefined,
            assignedToUserId: undefined,
          });
        }}
        title="Create New Task"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setIsCreateModalOpen(false);
                setSelectedProjectId(null);
                reset({
                  title: '',
                  description: '',
                  dueDate: '',
                  priority: TaskPriority.Medium,
                  projectId: undefined,
                  assignedToUserId: undefined,
                });
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="task-form"
              isLoading={createTaskMutation.isPending}
            >
              Create Task
            </Button>
          </>
        }
      >
        <form id="task-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            {...register('title')}
            label="Task Title"
            placeholder="Enter task title"
            error={errors.title?.message}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              {...register('description')}
              className="input-field min-h-[100px] resize-none"
              placeholder="Enter task description"
            />
            {errors.description && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Project Selection - Must be selected first */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Project *
            </label>
            <select
              {...register('projectId', {
                valueAsNumber: true,
                setValueAs: (value) => value === "" ? undefined : Number(value)
              })}
              className="input-field"
            >
              <option value="">Select a project first</option>
              {projects
                .filter((project: any) => {
                  // Only exclude completed projects (status 3 = Completed)
                  return project.status !== 3;
                })
                .map((project: any) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()})
                </option>
              ))}
            </select>
            {errors.projectId && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.projectId.message}
              </p>
            )}
            {!selectedProject && (
              <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                Please select a project to enable due date selection
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Due Date *
              </label>
              <input
                {...register('dueDate')}
                type="date"
                className="input-field"
                disabled={!selectedProject}
                min={getDateConstraints().min}
                max={getDateConstraints().max}
                key={`date-input-${selectedProjectId}`} // Force re-render when project changes
              />
              {errors.dueDate && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {errors.dueDate.message}
                </p>
              )}
              {selectedProject && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Must be between {getDateConstraints().minDisplay} and {getDateConstraints().maxDisplay}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Priority
              </label>
              <select
                {...register('priority', { valueAsNumber: true })}
                className="input-field"
              >
                <option value={TaskPriority.Low}>Low</option>
                <option value={TaskPriority.Medium}>Medium</option>
                <option value={TaskPriority.High}>High</option>
                <option value={TaskPriority.Critical}>Critical</option>
              </select>
              {errors.priority && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {errors.priority.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Assign To (Optional)
            </label>
            <select
              {...register('assignedToUserId', {
                setValueAs: (value) => value === "" ? undefined : Number(value)
              })}
              className="input-field"
            >
              <option value="">Select a user</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName} ({user.email})
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* Edit Task Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTask(null);
          setSelectedProjectId(null);
          reset();
        }}
        title="Edit Task"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Task Title
            </label>
            <input
              {...register('title')}
              type="text"
              className="input-field"
              placeholder="Enter task title"
            />
            {errors.title && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              {...register('description')}
              rows={3}
              className="input-field"
              placeholder="Enter task description"
            />
            {errors.description && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Project Selection - Disabled in edit mode */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Project *
            </label>
            <select
              {...register('projectId', { valueAsNumber: true })}
              className="input-field"
              disabled={true}
            >
              <option value="">Select a project</option>
              {projects
                .filter((project: any) => {
                  // Only exclude completed projects (status 3 = Completed)
                  return project.status !== 3;
                })
                .map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()})
                </option>
              ))}
            </select>
            {errors.projectId && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.projectId.message}
              </p>
            )}
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Project cannot be changed after task creation
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Due Date *
              </label>
              <input
                {...register('dueDate')}
                type="date"
                className="input-field"
                min={getDateConstraints().min}
                max={getDateConstraints().max}
                key={`edit-date-input-${selectedProjectId || selectedTask?.projectId}`} // Force re-render when project changes
              />
              {errors.dueDate && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {errors.dueDate.message}
                </p>
              )}
              {(selectedProject || selectedTask) && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Must be between {getDateConstraints().minDisplay} and {getDateConstraints().maxDisplay}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Priority
              </label>
              <select
                {...register('priority', { valueAsNumber: true })}
                className="input-field"
              >
                <option value={TaskPriority.Low}>Low</option>
                <option value={TaskPriority.Medium}>Medium</option>
                <option value={TaskPriority.High}>High</option>
                <option value={TaskPriority.Critical}>Critical</option>
              </select>
              {errors.priority && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {errors.priority.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Assign To (Optional)
            </label>
            <select
              {...register('assignedToUserId', { valueAsNumber: true })}
              className="input-field"
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName} ({user.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedTask(null);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={updateTaskMutation.isPending}
            >
              Update Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* Task Progress Modal */}
      {selectedTask && (
        <TaskProgressModal
          isOpen={isProgressModalOpen}
          onClose={() => {
            setIsProgressModalOpen(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
        />
      )}

      {/* Task Progress History Modal */}
      {selectedTask && (
        <Modal
          isOpen={isProgressHistoryOpen}
          onClose={() => {
            setIsProgressHistoryOpen(false);
            setSelectedTask(null);
          }}
          title={`Progress History - ${selectedTask.title}`}
          size="lg"
        >
          <TaskProgressHistory taskId={selectedTask.id} />
        </Modal>
      )}
    </div>
  );
};
