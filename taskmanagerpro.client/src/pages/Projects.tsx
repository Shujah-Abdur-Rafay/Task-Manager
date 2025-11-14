import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import {
  FiPlus,
  FiFolderPlus,
  FiEdit,
  FiTrash2,
  FiCalendar,
  FiBarChart,
  FiClock,
  FiCheckCircle
} from 'react-icons/fi';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { api } from '../api/api';
import { ProjectStatus, UserRole } from '../types';
import { useAuth } from '../context/AuthContext';

const projectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100, 'Name too long'),
  description: z.string().min(1, 'Description is required').max(500, 'Description too long'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
});

type ProjectFormData = z.infer<typeof projectSchema>;

interface Project {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
  createdAt: string;
  tasksCount: number;
  completedTasks: number;
  progress: number;
}

export const Projects: React.FC = () => {
  const { user } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<ProjectStatus>(ProjectStatus.Planning);
  const queryClient = useQueryClient();

  const { data: allProjects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: api.getProjects,
    refetchInterval: 5000, // Real-time updates
    refetchIntervalInBackground: true,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: api.getTasks,
    refetchInterval: 5000, // Real-time updates
    refetchIntervalInBackground: true,
  });

  const isLoading = projectsLoading || tasksLoading;

  // Filter projects based on user role
  const projects = user?.role === UserRole.Admin
    ? allProjects
    : allProjects.filter(project =>
        tasks.some(task =>
          task.projectId === project.id &&
          task.assignedToUserId === user?.id
        )
      );



  const createProjectMutation = useMutation({
    mutationFn: (data: ProjectFormData) => {
      const payload = {
        name: data.name,
        description: data.description,
        startDate: new Date(data.startDate).toISOString(),
        endDate: new Date(data.endDate).toISOString(),
      };
      return api.createProject(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project created successfully!');
      setIsCreateModalOpen(false);
      reset();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create project');
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProjectFormData & { status: ProjectStatus } }) => {
      const payload = {
        name: data.name,
        description: data.description,
        startDate: new Date(data.startDate).toISOString(),
        endDate: new Date(data.endDate).toISOString(),
        status: data.status,
      };
      return api.updateProject(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] }); // Update dashboard stats
      toast.success('Project updated successfully!');
      setIsEditModalOpen(false);
      setSelectedProject(null);
      setSelectedStatus(ProjectStatus.Planning);
      reset();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update project');
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (id: number) => api.deleteProject(id),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] }); // Also refresh tasks

      // Show detailed success message if available
      if (response?.message) {
        toast.success(response.message);
      } else {
        toast.success('Project deleted successfully!');
      }
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete project');
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
  });

  const onSubmit = (data: ProjectFormData) => {
    if (selectedProject) {
      updateProjectMutation.mutate({
        id: selectedProject.id,
        data: { ...data, status: selectedStatus },
      });
    } else {
      createProjectMutation.mutate(data);
    }
  };

  const handleEdit = (project: Project) => {
    setSelectedProject(project);
    setSelectedStatus(project.status);
    setValue('name', project.name);
    setValue('description', project.description);
    setValue('startDate', project.startDate.split('T')[0]);
    setValue('endDate', project.endDate.split('T')[0]);
    setIsEditModalOpen(true);
  };

  const handleDelete = (project: Project) => {
    const taskCount = project.tasksCount || 0;
    const confirmMessage = taskCount > 0
      ? `Are you sure you want to delete "${project.name}"?\n\nThis will permanently delete:\n• The project\n• ${taskCount} task(s)\n• All progress updates\n• All related data\n\nThis action cannot be undone.`
      : `Are you sure you want to delete "${project.name}"?\n\nThis action cannot be undone.`;

    if (window.confirm(confirmMessage)) {
      deleteProjectMutation.mutate(project.id);
    }
  };

  const handleStatusChange = (project: Project, newStatus: ProjectStatus) => {
    updateProjectMutation.mutate({
      id: project.id,
      data: {
        name: project.name,
        description: project.description,
        startDate: project.startDate.split('T')[0],
        endDate: project.endDate.split('T')[0],
        status: newStatus,
      },
    });
  };

  const getStatusBadge = (status: ProjectStatus) => {
    const variants = {
      [ProjectStatus.Planning]: 'default',
      [ProjectStatus.InProgress]: 'info',
      [ProjectStatus.OnHold]: 'warning',
      [ProjectStatus.Completed]: 'success',
      [ProjectStatus.Cancelled]: 'danger',
    } as const;

    const labels = {
      [ProjectStatus.Planning]: 'Planning',
      [ProjectStatus.InProgress]: 'In Progress',
      [ProjectStatus.OnHold]: 'On Hold',
      [ProjectStatus.Completed]: 'Completed',
      [ProjectStatus.Cancelled]: 'Cancelled',
    };

    return (
      <Badge variant={variants[status]}>
        {labels[status]}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="spinner w-8 h-8 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {user?.role === UserRole.Admin ? 'Projects' : 'My Projects'}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            {user?.role === UserRole.Admin
              ? 'Manage your projects and track their progress'
              : 'View projects where you have assigned tasks'
            }
          </p>
        </div>
        {user?.role === UserRole.Admin && (
          <Button
            leftIcon={<FiPlus />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            New Project
          </Button>
        )}
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.length === 0 ? (
          <Card className="col-span-full text-center p-8 border-2 border-dashed border-gray-300 dark:border-gray-600">
            <FiFolderPlus className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              {user?.role === UserRole.Admin ? 'No Projects Yet' : 'No Projects Assigned'}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {user?.role === UserRole.Admin
                ? 'Get started by creating your first project to organize your tasks'
                : 'You don\'t have any tasks assigned in projects yet'
              }
            </p>
            {user?.role === UserRole.Admin && (
              <Button
                variant="primary"
                onClick={() => setIsCreateModalOpen(true)}
              >
                Create Project
              </Button>
            )}
          </Card>
        ) : (
          projects.map((project: Project) => (
            <Card key={project.id} className="hover:shadow-soft-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    {project.name}
                  </h3>
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(project.status)}
                    {user?.role === UserRole.Admin && (
                      <select
                        value={project.status}
                        onChange={(e) => handleStatusChange(project, Number(e.target.value) as ProjectStatus)}
                        className="text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value={ProjectStatus.Planning}>Planning</option>
                        <option value={ProjectStatus.InProgress}>Active</option>
                        <option value={ProjectStatus.OnHold}>On Hold</option>
                        <option value={ProjectStatus.Completed}>Completed</option>
                        <option value={ProjectStatus.Cancelled}>Cancelled</option>
                      </select>
                    )}
                  </div>
                </div>
                {user?.role === UserRole.Admin && (
                  <div className="flex space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(project)}
                      className="p-2"
                    >
                      <FiEdit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(project)}
                      className="p-2 text-red-600 hover:text-red-700"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>

              <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">
                {project.description}
              </p>

              <div className="space-y-3">
                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600 dark:text-gray-400">Overall Progress</span>
                    <span className="text-gray-900 dark:text-gray-100 font-medium">
                      {Math.round(project.progress)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all duration-500 ${
                        project.progress >= 100
                          ? 'bg-green-500'
                          : project.progress >= 75
                          ? 'bg-blue-500'
                          : project.progress >= 50
                          ? 'bg-yellow-500'
                          : 'bg-primary-600'
                      }`}
                      style={{ width: `${Math.min(project.progress, 100)}%` }}
                    ></div>
                  </div>
                  {project.progress >= 100 && (
                    <div className="flex items-center text-green-600 dark:text-green-400 text-xs mt-1">
                      <FiCheckCircle className="w-3 h-3 mr-1" />
                      Project Complete!
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="flex justify-between text-sm">
                  <div className="flex items-center text-gray-600 dark:text-gray-400">
                    <FiBarChart className="w-4 h-4 mr-1" />
                    {project.tasksCount} tasks
                  </div>
                  <div className="flex items-center text-green-600 dark:text-green-400">
                    <FiCheckCircle className="w-4 h-4 mr-1" />
                    {project.completedTasks} done
                  </div>
                </div>

                {/* Dates */}
                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                  <div className="flex items-center">
                    <FiCalendar className="w-4 h-4 mr-1" />
                    {new Date(project.startDate).toLocaleDateString()}
                  </div>
                  <div className="flex items-center">
                    <FiClock className="w-4 h-4 mr-1" />
                    {new Date(project.endDate).toLocaleDateString()}
                  </div>
                </div>

                {/* Manager */}

              </div>
            </Card>
          ))
        )}
      </div>

      {/* Create Project Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          reset();
        }}
        title="Create New Project"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setIsCreateModalOpen(false);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="project-form"
              isLoading={createProjectMutation.isPending}
            >
              Create Project
            </Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            {...register('name')}
            label="Project Name"
            placeholder="Enter project name"
            error={errors.name?.message}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              {...register('description')}
              className="input-field min-h-[100px] resize-none"
              placeholder="Enter project description"
            />
            {errors.description && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              {...register('startDate')}
              type="date"
              label="Start Date"
              error={errors.startDate?.message}
            />
            <Input
              {...register('endDate')}
              type="date"
              label="End Date"
              error={errors.endDate?.message}
            />
          </div>


        </form>
      </Modal>

      {/* Edit Project Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedProject(null);
          setSelectedStatus(ProjectStatus.Planning);
          reset();
        }}
        title="Edit Project"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedProject(null);
                setSelectedStatus(ProjectStatus.Planning);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-project-form"
              isLoading={updateProjectMutation.isPending}
            >
              Update Project
            </Button>
          </>
        }
      >
        <form id="edit-project-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            {...register('name')}
            label="Project Name"
            placeholder="Enter project name"
            error={errors.name?.message}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              {...register('description')}
              className="input-field min-h-[100px] resize-none"
              placeholder="Enter project description"
            />
            {errors.description && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              {...register('startDate')}
              type="date"
              label="Start Date"
              error={errors.startDate?.message}
            />
            <Input
              {...register('endDate')}
              type="date"
              label="End Date"
              error={errors.endDate?.message}
            />
          </div>

          {/* Project Status Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Project Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(Number(e.target.value) as ProjectStatus)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            >
              <option value={ProjectStatus.Planning}>Planning</option>
              <option value={ProjectStatus.InProgress}>In Progress</option>
              <option value={ProjectStatus.OnHold}>On Hold</option>
              <option value={ProjectStatus.Completed}>Completed</option>
              <option value={ProjectStatus.Cancelled}>Cancelled</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
};
