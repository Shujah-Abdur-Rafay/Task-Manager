import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import {
  FiPlus,
  FiUsers,
  FiMail,
  FiEdit,
  FiTrash2,
  FiToggleLeft,
  FiToggleRight,
  FiCalendar,
  FiClock,
  FiEye,
  FiEyeOff,
  FiKey
} from 'react-icons/fi';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { authApi } from '../services/authApi';
import type { User } from '../types/auth';
import { UserRole } from '../types/auth';
import { useAuth } from '../context/AuthContext';

const userSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  email: z.string().email('Please enter a valid email address'),
  role: z.nativeEnum(UserRole),
});

const editUserSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  email: z.string().email('Please enter a valid email address'),
  role: z.nativeEnum(UserRole),
  changePassword: z.boolean().default(false),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
  if (data.changePassword) {
    return data.newPassword && data.newPassword.length >= 6;
  }
  return true;
}, {
  message: "Password must be at least 6 characters",
  path: ["newPassword"],
}).refine((data) => {
  if (data.changePassword) {
    return data.newPassword === data.confirmPassword;
  }
  return true;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type UserFormData = z.infer<typeof userSchema>;
type EditUserFormData = z.infer<typeof editUserSchema>;

export const Users: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changePassword, setChangePassword] = useState(false);
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: authApi.getAllUsers,
  });

  const createUserMutation = useMutation({
    mutationFn: (data: UserFormData) => {
      return authApi.createUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        role: data.role,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User created successfully with temporary password "temp123"!');
      setIsCreateModalOpen(false);
      reset();
    },
    onError: (error: any) => {
      console.error('Failed to create user:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data || error.message || 'Failed to create user';
      toast.error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EditUserFormData }) => {
      // First update user basic info
      await authApi.updateUser(id, {
        id: id, // Include the ID as required by the backend
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        role: data.role,
        isActive: selectedUser?.isActive ?? true, // Include isActive from current user
        createdAt: selectedUser?.createdAt ?? new Date().toISOString(), // Include createdAt
        lastLoginAt: selectedUser?.lastLoginAt, // Include lastLoginAt
      });

      // If password change is requested, update password separately
      if (data.changePassword && data.newPassword) {
        await authApi.resetUserPassword(id, data.newPassword);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User updated successfully!');
      setIsEditModalOpen(false);
      setSelectedUser(null);
      setChangePassword(false);
      resetEdit();
    },
    onError: (error: any) => {
      console.error('Failed to update user:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data || error.message || 'Failed to update user';
      toast.error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: number) => authApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User deleted successfully!');
    },
    onError: (error: any) => {
      console.error('Failed to delete user:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data || error.message || 'Failed to delete user';
      toast.error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    },
  });

  const toggleUserStatusMutation = useMutation({
    mutationFn: (id: number) => authApi.toggleUserStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User status updated successfully!');
    },
    onError: (error: any) => {
      console.error('Failed to update user status:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data || error.message || 'Failed to update user status';
      toast.error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    },
  });

  // Removed resetPasswordMutation - password reset is now handled in the edit modal

  // Form for creating new users
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
  });

  // Form for editing existing users
  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    formState: { errors: errorsEdit },
    reset: resetEdit,
    setValue: setValueEdit,
    watch: watchEdit,
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      changePassword: false,
    },
  });

  const onSubmit = (data: UserFormData) => {
    // For new users, use the createUser API with temporary password
    createUserMutation.mutate(data);
  };

  const onEditSubmit = (data: EditUserFormData) => {
    if (selectedUser) {
      updateUserMutation.mutate({ id: selectedUser.id, data });
    }
  };

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    // Reset the form completely first
    resetEdit();
    // Then set the user values
    setValueEdit('firstName', user.firstName);
    setValueEdit('lastName', user.lastName);
    setValueEdit('email', user.email);
    setValueEdit('role', user.role);
    setValueEdit('changePassword', false);
    setValueEdit('newPassword', '');
    setValueEdit('confirmPassword', '');
    setChangePassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setIsEditModalOpen(true);
  };

  const handleDelete = (user: User) => {
    if (user.id === currentUser?.id) {
      toast.error('You cannot delete your own account');
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${user.firstName} ${user.lastName}"?`)) {
      deleteUserMutation.mutate(user.id);
    }
  };

  const handleToggleStatus = (user: User) => {
    if (user.id === currentUser?.id) {
      toast.error('You cannot deactivate your own account');
      return;
    }
    toggleUserStatusMutation.mutate(user.id);
  };

  // Removed handleResetPassword - password reset is now handled in the edit modal

  const getRoleBadge = (role: UserRole) => {
    const variants = {
      [UserRole.User]: 'default',
      [UserRole.Admin]: 'danger',
    } as const;

    const labels = {
      [UserRole.User]: 'User',
      [UserRole.Admin]: 'Admin',
    };

    return (
      <Badge variant={variants[role]}>
        {labels[role]}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="spinner w-8 h-8 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Users</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage team members and their permissions
          </p>
        </div>
        <Button
          leftIcon={<FiPlus />}
          onClick={() => setIsCreateModalOpen(true)}
        >
          Add User
        </Button>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.length === 0 ? (
          <Card className="col-span-full text-center p-8 border-2 border-dashed border-gray-300 dark:border-gray-600">
            <FiUsers className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              No Users Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Start by adding team members to collaborate on projects
            </p>
            <Button
              variant="primary"
              onClick={() => setIsCreateModalOpen(true)}
            >
              Add First User
            </Button>
          </Card>
        ) : (
          users.map((user) => (
            <Card key={user.id} className="hover:shadow-soft-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {user.firstName} {user.lastName}
                    </h3>
                    {!user.isActive && (
                      <Badge variant="warning" size="sm">Inactive</Badge>
                    )}
                  </div>
                  {getRoleBadge(user.role)}
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(user)}
                    className="p-2"
                    title="Edit User"
                  >
                    <FiEdit className="w-4 h-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleStatus(user)}
                    className="p-2"
                    disabled={user.id === currentUser?.id}
                    title={user.isActive ? "Deactivate User" : "Activate User"}
                  >
                    {user.isActive ? (
                      <FiToggleRight className="w-4 h-4 text-green-600" />
                    ) : (
                      <FiToggleLeft className="w-4 h-4 text-gray-400" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(user)}
                    className="p-2 text-red-600 hover:text-red-700"
                    disabled={user.id === currentUser?.id}
                    title="Delete User"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                  <FiMail className="w-4 h-4 mr-2" />
                  {user.email}
                </div>

                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                  <FiCalendar className="w-4 h-4 mr-2" />
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </div>

                {user.lastLoginAt && (
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <FiClock className="w-4 h-4 mr-2" />
                    Last login {new Date(user.lastLoginAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Create User Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          reset();
        }}
        title="Add New User"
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
              form="user-form"
              isLoading={createUserMutation.isPending}
            >
              Add User
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              {...register('firstName')}
              label="First Name"
              placeholder="Enter first name"
              error={errors.firstName?.message}
            />
            <Input
              {...register('lastName')}
              label="Last Name"
              placeholder="Enter last name"
              error={errors.lastName?.message}
            />
          </div>

          <Input
            {...register('email')}
            type="email"
            label="Email Address"
            placeholder="Enter email address"
            error={errors.email?.message}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Role
            </label>
            <select
              {...register('role', { valueAsNumber: true })}
              className="input-field"
            >
              <option value={UserRole.User}>User</option>
              <option value={UserRole.Admin}>Admin</option>
            </select>
            {errors.role && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errors.role.message}
              </p>
            )}
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Note:</strong> A temporary password "temp123" will be assigned.
              The user should change it upon first login.
            </p>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedUser(null);
          setChangePassword(false);
          resetEdit();
        }}
        title="Edit User"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setIsEditModalOpen(false);
                setSelectedUser(null);
                setChangePassword(false);
                resetEdit();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-user-form"
              isLoading={updateUserMutation.isPending}
            >
              Update User
            </Button>
          </>
        }
      >
        <form
          id="edit-user-form"
          key={selectedUser?.id}
          onSubmit={handleSubmitEdit(onEditSubmit)}
          className="space-y-4"
          autoComplete="off"
        >
          <div className="grid grid-cols-2 gap-4">
            <Input
              {...registerEdit('firstName')}
              label="First Name"
              placeholder="Enter first name"
              error={errorsEdit.firstName?.message}
            />
            <Input
              {...registerEdit('lastName')}
              label="Last Name"
              placeholder="Enter last name"
              error={errorsEdit.lastName?.message}
            />
          </div>

          <Input
            {...registerEdit('email')}
            type="email"
            label="Email Address"
            placeholder="Enter email address"
            error={errorsEdit.email?.message}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Role
            </label>
            <select
              {...registerEdit('role', { valueAsNumber: true })}
              className="input-field"
            >
              <option value={UserRole.User}>User</option>
              <option value={UserRole.Admin}>Admin</option>
            </select>
            {errorsEdit.role && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                {errorsEdit.role.message}
              </p>
            )}
          </div>

          {/* Current Password Status */}
          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FiKey className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Current Password
                </span>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Last changed: {selectedUser?.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleDateString() : 'Never'}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Password is set and secure
            </p>
          </div>

          {/* Password Change Section */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <div className="flex items-center justify-between mb-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  {...registerEdit('changePassword')}
                  onChange={(e) => {
                    setChangePassword(e.target.checked);
                    setValueEdit('changePassword', e.target.checked);
                    if (!e.target.checked) {
                      setValueEdit('newPassword', '');
                      setValueEdit('confirmPassword', '');
                    }
                  }}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Change Password
                </span>
              </label>
            </div>

            {(changePassword || watchEdit('changePassword')) && (
              <div className="space-y-4">
                <div className="relative">
                  <Input
                    {...registerEdit('newPassword')}
                    type={showNewPassword ? 'text' : 'password'}
                    label="New Password"
                    placeholder="Enter new password"
                    error={errorsEdit.newPassword?.message}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="relative">
                  <Input
                    {...registerEdit('confirmPassword')}
                    type={showConfirmPassword ? 'text' : 'password'}
                    label="Confirm New Password"
                    placeholder="Confirm new password"
                    error={errorsEdit.confirmPassword?.message}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    <strong>Note:</strong> The user will need to use the new password for their next login.
                  </p>
                </div>
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};
