import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  FiFolderPlus,
  FiCheckSquare,
  FiUsers,
  FiClock,
  FiAlertCircle,
  FiRefreshCw,
} from 'react-icons/fi';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ProgressNotifications } from '../admin/ProgressNotifications';
import { TimelineValidator } from '../admin/TimelineValidator';

import { api } from '../../api/api';
import { authApi } from '../../services/authApi';

import { TaskStatus, TaskPriority, ProjectStatus } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());



  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: api.getProjects,
    refetchInterval: 5000, // Real-time updates for project progress
    refetchIntervalInBackground: true,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: api.getTasks,
    refetchInterval: 5000, // Real-time updates
    refetchIntervalInBackground: true,
  });

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: authApi.getAllUsers,
    refetchInterval: 10000, // Real-time updates (less frequent for users)
    refetchIntervalInBackground: true,
  });

  const isLoading = projectsLoading || tasksLoading || usersLoading;

  // Update timestamp when data changes
  useEffect(() => {
    if (!isLoading) {
      setLastUpdated(new Date());
    }
  }, [projects, tasks, users, isLoading]);

  // Mutation to refresh all project statuses
  const refreshProjectStatusMutation = useMutation({
    mutationFn: api.refreshAllProjectStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setLastUpdated(new Date());
    },
  });

  // Calculate simple statistics
  const stats = {
    totalProjects: projects.length,
    totalTasks: tasks.length,
    completedTasks: tasks.filter(task => task.status === TaskStatus.Done).length,
    pendingTasks: tasks.filter(task => task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled).length,
    totalUsers: users.length,
    activeUsers: users.filter(user => user.isActive).length,
  };

  // Recent tasks (last 5)
  const recentTasks = tasks
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Upcoming deadlines (next 5 tasks due)
  const upcomingDeadlines = tasks
    .filter(task => task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  // Project status distribution with better labels
  const getProjectStatusName = (status: ProjectStatus) => {
    switch (status) {
      case ProjectStatus.Planning: return 'Planning';
      case ProjectStatus.InProgress: return 'Active';
      case ProjectStatus.OnHold: return 'On Hold';
      case ProjectStatus.Completed: return 'Completed';
      case ProjectStatus.Cancelled: return 'Cancelled';
      default: return 'Unknown';
    }
  };

  // Calculate project status data reactively
  const projectStatusCounts = {
    planning: projects.filter(p => p.status === ProjectStatus.Planning).length,
    active: projects.filter(p => p.status === ProjectStatus.InProgress).length,
    onHold: projects.filter(p => p.status === ProjectStatus.OnHold).length,
    completed: projects.filter(p => p.status === ProjectStatus.Completed).length,
    cancelled: projects.filter(p => p.status === ProjectStatus.Cancelled).length,
  };

  const projectStatusData = [
    { name: 'Planning', value: projectStatusCounts.planning },
    { name: 'Active', value: projectStatusCounts.active },
    { name: 'On Hold', value: projectStatusCounts.onHold },
    { name: 'Completed', value: projectStatusCounts.completed },
    { name: 'Cancelled', value: projectStatusCounts.cancelled },
  ].filter(item => item.value > 0); // Only show statuses with projects

  // Task priority distribution
  const taskPriorityData = [
    { name: 'Low', value: tasks.filter(t => t.priority === TaskPriority.Low).length },
    { name: 'Medium', value: tasks.filter(t => t.priority === TaskPriority.Medium).length },
    { name: 'High', value: tasks.filter(t => t.priority === TaskPriority.High).length },
    { name: 'Critical', value: tasks.filter(t => t.priority === TaskPriority.Critical).length },
  ];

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
        {labels[priority]}
      </Badge>
    );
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
      <Badge variant={variants[status]} size="sm">
        {labels[status]}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="spinner w-8 h-8 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              Admin Dashboard
            </h1>
            {(projectsLoading || tasksLoading) && (
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-blue-600 dark:text-blue-400">Updating...</span>
              </div>
            )}
          </div>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Complete overview of your organization • Updates every 5 seconds
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshProjectStatusMutation.mutate()}
            isLoading={refreshProjectStatusMutation.isPending}
            className="flex items-center space-x-2"
          >
            <FiRefreshCw className="w-4 h-4" />
            <span>Refresh Status</span>
          </Button>
        </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/projects')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20">
              <FiFolderPlus className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Projects</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalProjects}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/tasks')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 dark:bg-green-900/20">
              <FiCheckSquare className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Tasks</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/tasks')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 dark:bg-yellow-900/20">
              <FiClock className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.completedTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/users')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-indigo-100 dark:bg-indigo-900/20">
              <FiUsers className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Users</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.activeUsers}/{stats.totalUsers}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Project Progress Overview */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Project Progress Overview
          </h3>
          <Badge variant="info" size="sm">
            Real-time
          </Badge>
        </div>

        {projects.length > 0 ? (
          <div className="space-y-4">
            {projects.slice(0, 5).map((project: any) => (
              <div key={project.id} className="border-b border-gray-200 dark:border-gray-700 last:border-b-0 pb-4 last:pb-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">
                      {project.name}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {project.tasksCount} tasks • {project.completedTasks} completed
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {Math.round(project.progress)}%
                    </span>
                    {project.progress >= 100 && (
                      <div className="text-green-600 dark:text-green-400 text-xs">
                        ✓ Complete
                      </div>
                    )}
                  </div>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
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
              </div>
            ))}

            {projects.length > 5 && (
              <div className="text-center pt-2">
                <button
                  onClick={() => navigate('/projects')}
                  className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium"
                >
                  View all {projects.length} projects →
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <FiFolderPlus className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No projects yet. Create your first project to start tracking progress.</p>
          </div>
        )}
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Projects by Status
          </h3>
          {projectStatusData.length > 0 ? (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={projectStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {projectStatusData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} project${value !== 1 ? 's' : ''}`, name]} />
                </PieChart>
              </ResponsiveContainer>

              {/* Status Legend */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                {projectStatusData.map((item, index) => (
                  <div key={item.name} className="flex items-center space-x-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <span className="text-gray-700 dark:text-gray-300">
                      {item.name}: {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              No projects to display
            </div>
          )}
        </Card>

        {/* Task Priority Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Tasks by Priority
          </h3>
          {taskPriorityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={taskPriorityData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis
                  dataKey="name"
                  className="text-gray-600 dark:text-gray-400"
                />
                <YAxis className="text-gray-600 dark:text-gray-400" />
                <Tooltip
                  formatter={(value, name) => [`${value} task${value !== 1 ? 's' : ''}`, 'Count']}
                  labelFormatter={(label) => `Priority: ${label}`}
                />
                <Bar
                  dataKey="value"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              No tasks to display
            </div>
          )}
        </Card>
      </div>

      {/* Recent Activity and Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Tasks */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Recent Tasks
          </h3>
          <div className="space-y-4">
            {recentTasks.length > 0 ? (
              recentTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">{task.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{task.project?.name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getPriorityBadge(task.priority)}
                    {getStatusBadge(task.status)}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No recent tasks</p>
            )}
          </div>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Upcoming Deadlines
          </h3>
          <div className="space-y-4">
            {upcomingDeadlines.length > 0 ? (
              upcomingDeadlines.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">{task.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getPriorityBadge(task.priority)}
                    <FiAlertCircle className="w-4 h-4 text-orange-500" />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No upcoming deadlines</p>
            )}
          </div>
        </Card>

        {/* Progress Notifications */}
        <ProgressNotifications />

        {/* Timeline Validator */}
        <TimelineValidator />
      </div>
    </div>
  );
};
