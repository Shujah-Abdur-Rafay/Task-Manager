import axios from 'axios';
import type { Project, Task, User, TaskProgress, CreateTaskProgressData } from '../types';

// Legacy type definitions for backward compatibility
interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    departmentId?: number;
    createdAt: string;
    isActive: boolean;
}

interface Department {
    id: number;
    name: string;
    description: string;
    createdAt: string;
}

interface Attachment {
    id: number;
    fileName: string;
    filePath: string;
    fileSize: number;
    taskId: number;
    uploadedAt: string;
}

const API_BASE_URL = '/api';

// Create axios instance with interceptors
const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add token
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle errors
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const api = {
    // Projects API
    async getProjects(): Promise<Project[]> {
        const response = await apiClient.get('/projects');
        return response.data;
    },

    async createProject(project: Partial<Project>): Promise<Project> {
        const response = await apiClient.post('/projects', project);
        return response.data;
    },

    async updateProject(id: number, project: Partial<Project>): Promise<Project> {
        const response = await apiClient.put(`/projects/${id}`, project);
        return response.data;
    },

    async deleteProject(id: number): Promise<void> {
        await apiClient.delete(`/projects/${id}`);
    },

    async refreshProjectStatus(id: number): Promise<void> {
        await apiClient.post(`/projects/${id}/refresh-status`);
    },

    async refreshAllProjectStatus(): Promise<void> {
        await apiClient.post('/projects/refresh-all-status');
    },

    // Tasks API
    async getTasks(): Promise<Task[]> {
        const response = await apiClient.get('/tasks');
        return response.data;
    },

    async createTask(task: Partial<Task>): Promise<Task> {
        const response = await apiClient.post('/tasks', task);
        return response.data;
    },

    async updateTask(id: number, task: Partial<Task>): Promise<Task> {
        const response = await apiClient.put(`/tasks/${id}`, task);
        return response.data;
    },

    async deleteTask(id: number): Promise<void> {
        await apiClient.delete(`/tasks/${id}`);
    },

    async updateTaskStatus(id: number, status: number): Promise<void> {
        await apiClient.put(`/tasks/${id}/status`, { status });
    },

    // Task Progress API
    async getTaskProgress(taskId: number): Promise<TaskProgress[]> {
        const response = await apiClient.get(`/taskprogress/task/${taskId}`);
        return response.data;
    },

    async createTaskProgress(progressData: CreateTaskProgressData): Promise<TaskProgress> {
        const response = await apiClient.post('/taskprogress', progressData);
        return response.data;
    },

    async getUnreadProgress(): Promise<(TaskProgress & { taskTitle: string })[]> {
        const response = await apiClient.get('/taskprogress/unread');
        return response.data;
    },

    async markProgressAsRead(progressId: number): Promise<void> {
        await apiClient.put(`/taskprogress/${progressId}/mark-read`);
    },

    async markAllProgressAsRead(): Promise<void> {
        await apiClient.put('/taskprogress/mark-all-read');
    },

    // Timeline validation API
    async validateTaskTimeline(): Promise<any> {
        const response = await apiClient.get('/tasks/validate-timeline');
        return response.data;
    },

    async fixTaskTimeline(): Promise<any> {
        const response = await apiClient.post('/tasks/fix-timeline');
        return response.data;
    },

    // Employees API (Legacy support)
    async getEmployees(): Promise<Employee[]> {
        const response = await apiClient.get('/employees');
        return response.data;
    },

    async createEmployee(employee: Partial<Employee>): Promise<Employee> {
        const response = await apiClient.post('/employees', employee);
        return response.data;
    },

    async updateEmployee(id: number, employee: Partial<Employee>): Promise<Employee> {
        const response = await apiClient.put(`/employees/${id}`, employee);
        return response.data;
    },

    async deleteEmployee(id: number): Promise<void> {
        await apiClient.delete(`/employees/${id}`);
    },

    // Departments API
    async getDepartments(): Promise<Department[]> {
        const response = await apiClient.get('/departments');
        return response.data;
    },

    async createDepartment(department: Partial<Department>): Promise<Department> {
        const response = await apiClient.post('/departments', department);
        return response.data;
    },

    async updateDepartment(id: number, department: Partial<Department>): Promise<Department> {
        const response = await apiClient.put(`/departments/${id}`, department);
        return response.data;
    },

    async deleteDepartment(id: number): Promise<void> {
        await apiClient.delete(`/departments/${id}`);
    },

    // Comments API
    async getComments(): Promise<Comment[]> {
        const response = await apiClient.get('/comments');
        return response.data;
    },

    async createComment(comment: Partial<Comment>): Promise<Comment> {
        const response = await apiClient.post('/comments', comment);
        return response.data;
    },

    async updateComment(id: number, comment: Partial<Comment>): Promise<Comment> {
        const response = await apiClient.put(`/comments/${id}`, comment);
        return response.data;
    },

    async deleteComment(id: number): Promise<void> {
        await apiClient.delete(`/comments/${id}`);
    },

    // Attachments API
    async getAttachments(): Promise<Attachment[]> {
        const response = await apiClient.get('/attachments');
        return response.data;
    },

    async createAttachment(attachment: Partial<Attachment>): Promise<Attachment> {
        const response = await apiClient.post('/attachments', attachment);
        return response.data;
    },

    async deleteAttachment(id: number): Promise<void> {
        await apiClient.delete(`/attachments/${id}`);
    },

    // Users API
    async getUsers(): Promise<User[]> {
        const response = await apiClient.get('/users');
        return response.data;
    },

    async createUser(userData: Partial<User>): Promise<User> {
        const response = await apiClient.post('/users', userData);
        return response.data;
    },

    async updateUser(id: number, userData: Partial<User>): Promise<User> {
        const response = await apiClient.put(`/users/${id}`, userData);
        return response.data;
    },

    async resetPassword(id: number, newPassword: string): Promise<void> {
        await apiClient.post(`/users/${id}/reset-password`, { newPassword });
    },

    async deleteUser(id: number): Promise<void> {
        await apiClient.delete(`/users/${id}`);
    },

    // Statistics API
    async getProjectStatistics(): Promise<any> {
        const response = await apiClient.get('/projects/statistics');
        return response.data;
    },

    async getTaskStatistics(): Promise<any> {
        const response = await apiClient.get('/tasks/statistics');
        return response.data;
    },

    // Dashboard Statistics API
    async getAdminDashboardStats(): Promise<any> {
        const response = await apiClient.get('/dashboard/admin-stats');
        return response.data;
    },

    async getUserDashboardStats(): Promise<any> {
        const response = await apiClient.get('/dashboard/user-stats');
        return response.data;
    },
};

// Legacy exports for backward compatibility
export const getProjects = api.getProjects;
export const getTasks = api.getTasks;
export const getEmployees = api.getEmployees;
export const getDepartments = api.getDepartments;

// Legacy function names
export const fetchProjects = api.getProjects;
export const fetchTasks = api.getTasks;
export const fetchEmployees = api.getEmployees;
export const fetchDepartments = api.getDepartments;
