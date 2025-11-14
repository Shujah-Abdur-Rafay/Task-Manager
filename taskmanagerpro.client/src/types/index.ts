export interface Project {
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

export enum ProjectStatus {
  Planning = 0,
  InProgress = 1,
  OnHold = 2,
  Completed = 3,
  Cancelled = 4
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  createdAt: string;
  completedAt?: string;
  projectId: number;
  project?: {
    id: number;
    name: string;
  };
  assignedToUserId?: number | null;
  assignedToUser?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  isCompleted: boolean; // Computed property
  latestProgressPercentage: number; // Latest progress percentage
  isReadyForApproval: boolean; // True when progress is 100% but task not completed
}

export enum TaskStatus {
  Todo = 0,
  InProgress = 1,
  InReview = 2,
  Done = 3,
  Cancelled = 4
}

export enum TaskPriority {
  Low = 0,
  Medium = 1,
  High = 2,
  Critical = 3
}

// Re-export auth types
export type { User, LoginCredentials, RegisterCredentials, AuthResponse, ChangePasswordData } from './auth';
export { UserRole } from './auth';



// Dashboard Statistics
export interface DashboardStats {
  totalProjects: number;
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  completedTasks: number;
  cancelledTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  totalUsers: number;
  activeUsers: number;
  projectsByStatus: ProjectStatusCount[];
  tasksByPriority: TaskPriorityCount[];
  tasksByStatus: TaskStatusCount[];
  tasksPerUser: UserTaskStats[];
  recentTasks: Task[];
  upcomingDeadlines: Task[];
}

export interface UserDashboardStats {
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  completedTasks: number;
  cancelledTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  tasksByStatus: TaskStatusCount[];
  tasksByPriority: TaskPriorityCount[];
  recentTasks: RecentTask[];
}

export interface TaskStatusCount {
  status: string;
  count: number;
}

export interface UserTaskStats {
  userId: number;
  userName: string;
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  inReviewTasks: number;
  completedTasks: number;
  cancelledTasks: number;
  pendingTasks: number;
  overdueTasks: number;
}

export interface RecentTask {
  id: number;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  projectName: string;
}

export interface ProjectStatusCount {
  status: ProjectStatus;
  count: number;
}

export interface TaskPriorityCount {
  priority: TaskPriority;
  count: number;
}

// Form Types
export interface CreateProjectData {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
}

export interface UpdateProjectData extends CreateProjectData {
  id: number;
  status: ProjectStatus;
}

export interface CreateTaskData {
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  projectId: number;
  assignedToUserId?: number;
}

export interface UpdateTaskData extends CreateTaskData {
  id: number;
  status: TaskStatus;
}

// Task Progress Types
export interface TaskProgress {
  id: number;
  taskId: number;
  progressNote: string;
  progressPercentage: number;
  newStatus?: TaskStatus;
  createdAt: string;
  isReadByAdmin: boolean;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface CreateTaskProgressData {
  taskId: number;
  progressNote: string;
  progressPercentage: number;
  newStatus?: TaskStatus;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Filter and Sort Types
export interface ProjectFilters {
  status?: ProjectStatus;
  search?: string;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  projectId?: number;
  assignedToUserId?: number;
  search?: string;
}

export interface SortOptions {
  field: string;
  direction: 'asc' | 'desc';
}
