import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  FiCheckSquare,
  FiClock,
  FiTrendingUp,
  FiTarget,
  FiAlertCircle,
} from 'react-icons/fi';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/api';

import { TaskStatus, TaskPriority } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export const UserDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: api.getTasks,
  });

  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: api.getProjects,
    refetchInterval: 5000, // Real-time updates for project progress
    refetchIntervalInBackground: true,
  });

  const isLoading = tasksLoading || projectsLoading;

  // Filter tasks assigned to current user
  const myTasks = tasks.filter(task => {
    return task.assignedToUserId && task.assignedToUserId === user?.id;
  });

  // Calculate user-specific statistics
  const stats = {
    totalTasks: myTasks.length,
    completedTasks: myTasks.filter(task => task.status === TaskStatus.Done).length,
    pendingTasks: myTasks.filter(task => task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled).length,
    inProgressTasks: myTasks.filter(task => task.status === TaskStatus.InProgress).length,
    overdueTasks: myTasks.filter(task =>
      task.status !== TaskStatus.Done &&
      task.status !== TaskStatus.Cancelled &&
      new Date(task.dueDate) < new Date()
    ).length,
  };

  // Recent tasks assigned to user (last 5)
  const recentTasks = myTasks
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Upcoming deadlines for user (next 5 tasks due)
  const upcomingDeadlines = myTasks
    .filter(task => task.status !== TaskStatus.Done && task.status !== TaskStatus.Cancelled)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  // Task status distribution for user
  const taskStatusData = [
    { name: 'To Do', value: myTasks.filter(t => t.status === TaskStatus.Todo).length },
    { name: 'In Progress', value: myTasks.filter(t => t.status === TaskStatus.InProgress).length },
    { name: 'In Review', value: myTasks.filter(t => t.status === TaskStatus.InReview).length },
    { name: 'Done', value: myTasks.filter(t => t.status === TaskStatus.Done).length },
  ].filter(item => item.value > 0);

  // Task priority distribution for user
  const taskPriorityData = [
    { name: 'Low', value: myTasks.filter(t => t.priority === TaskPriority.Low).length },
    { name: 'Medium', value: myTasks.filter(t => t.priority === TaskPriority.Medium).length },
    { name: 'High', value: myTasks.filter(t => t.priority === TaskPriority.High).length },
    { name: 'Critical', value: myTasks.filter(t => t.priority === TaskPriority.Critical).length },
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

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Here's what's on your plate today
          </p>
        </div>

      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/tasks')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20">
              <FiCheckSquare className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">My Tasks</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/tasks?status=done')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 dark:bg-green-900/20">
              <FiTrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.completedTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/tasks?status=inprogress')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 dark:bg-yellow-900/20">
              <FiClock className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">In Progress</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.inProgressTasks}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/tasks?status=todo')}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 dark:bg-purple-900/20">
              <FiTarget className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.pendingTasks}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* My Projects Progress */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            My Projects Progress
          </h3>
          <Badge variant="info" size="sm">
            Real-time
          </Badge>
        </div>

        {(() => {
          // Filter projects where user has assigned tasks
          const myProjects = projects.filter(project =>
            myTasks.some(task => task.projectId === project.id)
          );

          return myProjects.length > 0 ? (
            <div className="space-y-4">
              {myProjects.slice(0, 3).map((project: any) => {
                const projectTasks = myTasks.filter(task => task.projectId === project.id);
                const completedProjectTasks = projectTasks.filter(task => task.status === TaskStatus.Done).length;
                const myProgress = projectTasks.length > 0 ? (completedProjectTasks / projectTasks.length) * 100 : 0;

                return (
                  <div key={project.id} className="border-b border-gray-200 dark:border-gray-700 last:border-b-0 pb-4 last:pb-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {project.name}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          My tasks: {projectTasks.length} • Completed: {completedProjectTasks}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                          {Math.round(myProgress)}%
                        </span>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Project: {Math.round(project.progress)}%
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {/* My Progress */}
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            myProgress >= 100
                              ? 'bg-green-500'
                              : myProgress >= 75
                              ? 'bg-blue-500'
                              : myProgress >= 50
                              ? 'bg-yellow-500'
                              : 'bg-primary-600'
                          }`}
                          style={{ width: `${Math.min(myProgress, 100)}%` }}
                        ></div>
                      </div>
                      {/* Overall Project Progress */}
                      <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-1">
                        <div
                          className="bg-gray-400 dark:bg-gray-500 h-1 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(project.progress, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {myProjects.length > 3 && (
                <div className="text-center pt-2">
                  <button
                    onClick={() => navigate('/projects')}
                    className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 text-sm font-medium"
                  >
                    View all {myProjects.length} projects →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <FiTarget className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No projects assigned to you yet.</p>
            </div>
          );
        })()}
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Status Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            My Tasks by Status
          </h3>
          {taskStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={taskStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {taskStatusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              No tasks assigned to you yet
            </div>
          )}
        </Card>

        {/* Task Priority Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            My Tasks by Priority
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={taskPriorityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Recent Activity and Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Tasks */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            My Recent Tasks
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
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No tasks assigned to you yet</p>
            )}
          </div>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            My Upcoming Deadlines
          </h3>
          <div className="space-y-4">
            {upcomingDeadlines.length > 0 ? (
              upcomingDeadlines.map((task) => (
                <div key={task.id} className={`flex items-center justify-between p-3 rounded-lg ${
                  isOverdue(task.dueDate) 
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' 
                    : 'bg-gray-50 dark:bg-gray-800'
                }`}>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">{task.title}</h4>
                    <p className={`text-sm ${
                      isOverdue(task.dueDate) 
                        ? 'text-red-600 dark:text-red-400' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                      {isOverdue(task.dueDate) && ' (Overdue)'}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getPriorityBadge(task.priority)}
                    {isOverdue(task.dueDate) && <FiAlertCircle className="w-4 h-4 text-red-500" />}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No upcoming deadlines</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
