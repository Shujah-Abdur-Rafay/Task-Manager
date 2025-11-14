import axios from 'axios';
import type { AuthResponse, LoginCredentials, RegisterCredentials, User, ChangePasswordData } from '../types/auth';

const API_BASE_URL = '/api';

// Create axios instance with interceptors
const authAxios = axios.create({
  baseURL: API_BASE_URL,
});

// Request interceptor to add token
authAxios.interceptors.request.use(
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
authAxios.interceptors.response.use(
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

export const authApi = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await authAxios.post('/auth/login', credentials);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Login failed');
    }
  },

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      const response = await authAxios.post('/auth/register', credentials);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Registration failed');
    }
  },

  async getCurrentUser(): Promise<User> {
    try {
      const response = await authAxios.get('/auth/me');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to get user info');
    }
  },

  async changePassword(data: ChangePasswordData): Promise<void> {
    try {
      await authAxios.post('/auth/change-password', data);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to change password');
    }
  },

  async getAllUsers(): Promise<User[]> {
    try {
      const response = await authAxios.get('/users');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to get users');
    }
  },

  async getUsersForAssignment(): Promise<User[]> {
    try {
      const response = await authAxios.get('/users/for-assignment');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to get users for assignment');
    }
  },

  async updateUser(id: number, userData: Partial<User>): Promise<User> {
    try {
      const response = await authAxios.put(`/users/${id}`, userData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to update user');
    }
  },

  async deleteUser(id: number): Promise<void> {
    try {
      await authAxios.delete(`/users/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to delete user');
    }
  },

  async toggleUserStatus(id: number): Promise<{ isActive: boolean }> {
    try {
      const response = await authAxios.post(`/users/${id}/toggle-status`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to toggle user status');
    }
  },

  async createUser(userData: { firstName: string; lastName: string; email: string; role: number }): Promise<User> {
    try {
      const response = await authAxios.post('/users', {
        ...userData,
        password: 'temp123' // Temporary password
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to create user');
    }
  },

  async resetUserPassword(userId: number, newPassword: string): Promise<void> {
    try {
      await authAxios.post(`/users/${userId}/reset-password`, { newPassword });
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to reset password');
    }
  },

  async updateProfile(profileData: { firstName: string; lastName: string; email: string }): Promise<User> {
    try {
      const response = await authAxios.put('/auth/profile', profileData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || error.response?.data || 'Failed to update profile');
    }
  },
};
