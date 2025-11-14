import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import {
  FiHome,
  FiFolderPlus,
  FiCheckSquare,
  FiUsers,
  FiSettings,
  FiLogOut,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/auth';
import { toast } from 'react-toastify';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredRole?: UserRole;
}

const navigation: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: FiHome },
  { name: 'Projects', href: '/projects', icon: FiFolderPlus },
  { name: 'Tasks', href: '/tasks', icon: FiCheckSquare },
  { name: 'Settings', href: '/settings', icon: FiSettings },
  { name: 'Users', href: '/users', icon: FiUsers, requiredRole: UserRole.Admin },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleNavClick = (item: NavItem, e: React.MouseEvent) => {
    // Check if user is trying to access admin-only features without permission
    if (item.requiredRole === UserRole.Admin && user?.role !== UserRole.Admin) {
      e.preventDefault();
      toast.error('Admin access required to view this page');
      return;
    }
    onClose();
  };
  
  const filteredNavigation = navigation.filter(item => {
    if (!item.requiredRole) return true;
    if (!user) return false;

    // Debug logging
    console.log('Filtering navigation item:', item.name, 'requiredRole:', item.requiredRole, 'userRole:', user.role, 'UserRole.Admin:', UserRole.Admin, 'UserRole.User:', UserRole.User);

    // Only show admin items to admin users
    if (item.requiredRole === UserRole.Admin) {
      return user.role === UserRole.Admin;
    }

    return true;
  });
  
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <div
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0',
          {
            'translate-x-0': isOpen,
            '-translate-x-full': !isOpen,
          }
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-4 border-b border-gray-200 dark:border-dark-700">
            <h1 className="text-xl font-bold text-gradient">TaskManagerPro</h1>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;

              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={(e) => handleNavClick(item, e)}
                  className={clsx(
                    'sidebar-item',
                    {
                      'active': isActive,
                    }
                  )}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
          
          {/* User info and logout */}
          <div className="p-4 border-t border-gray-200 dark:border-dark-700">
            {user && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {UserRole[user.role]}
                </p>
              </div>
            )}
            
            <button
              onClick={logout}
              className="sidebar-item w-full text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <FiLogOut className="w-5 h-5 mr-3" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
